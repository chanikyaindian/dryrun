import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { loadPyodide } from 'pyodide';
import { createServer } from 'vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { parseTrace } from '../js/engine/trace-boundary.js';
import { isHeap, kind } from '../js/views/structures.js';

test('custom detection uses captured Python values, not collection size or incidental names', async () => {
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
    const { createReplay } = await vite.ssrLoadModule('/src/createReplay.ts');
    const { automaticFacts } = await vite.ssrLoadModule('/src/autoVisuals.ts');
    function record(code) {
      const json = execFileSync(process.env.PYTHON || 'python', ['-B', '-X', 'utf8', '-c',
        "import sys; sys.path.insert(0, 'py'); from tracer import run_trace; print(run_trace(sys.stdin.read()))"],
      { input: code, encoding: 'utf8' });
      const steps = parseTrace(json);
      assert.ok(steps.at(-1).done, steps.at(-1).error);
      const { watch } = createReplay(1, { key: 'my-code', code }, steps);
      return { ...watch, steps, end: steps.at(-1) };
    }
    const { collectionView } = await vite.ssrLoadModule('/js/views/basic.js');
    const { frameVariables } = await vite.ssrLoadModule('/src/Inspector.tsx');
    const trace = record('tags = {4, 2}\npair = (8, 3, 8)\ntags.add(7)\ntags.remove(2)');
    const [before, added, removed] = trace.steps.slice(-3);
    const tags = removed.F.at(-1).v.tags.r;
    const pair = removed.F.at(-1).v.pair.r;
    const view = collectionView(added.H, added.H[tags], before.H[tags], before.H);
    assert.deepEqual(view.members.filter(item => item.added).map(item => item.label), ['7']);
    assert.deepEqual(collectionView(removed.H, removed.H[tags], added.H[tags], added.H).removed, ['2']);
    assert.deepEqual(collectionView(removed.H, removed.H[pair]).members.map(item => item.label), ['8', '3', '8']);
    assert.deepEqual(frameVariables(removed, added).filter(item => item.changed).map(item => item.name), ['tags']);

    const positions = run => [...run.auto.cursors.values()].filter(cursor => cursor.entered).map(cursor => cursor.index);
    const total = record('unused = list(range(50))\nnums = [8, 8, 3]\ntotal = 0\nfor value in nums:\n    total += value\nprint(total)');
    assert.equal(total.scene.name, 'nums');
    assert.equal(total.auto.start, 2);
    assert.deepEqual(positions(total), [0, 1, 2]);
    assert.equal(total.beats.filter(beat => beat.kind === 'probe').length, 3);
    assert.equal(automaticFacts(total.auto, total.end, true)[0].name, 'total');

    const squares = record('from collections import deque\nspare = deque([99])\nxs = [3, 3, 7]\nys = []\nfor i, x in enumerate(xs):\n    ys.append(x * x)\nprint(ys)');
    assert.equal(squares.scene.name, 'ys');
    assert.equal(squares.auto.companion, String(squares.end.F[0].v.xs.r));
    assert.deepEqual(positions(squares), [0, 1, 2]);

    assert.ok(squares.beats.some(beat => beat.label === 'Append 9 to ys at index 1.'));
    const nested = record('a = [1, 1]\nb = [2, 2]\nfor x in a:\n    for y in b:\n        print(x + y)');
    assert.deepEqual(positions(nested), [0, 0, 1, 1, 0, 1]);
    const reverse = record('a = [2, 1, 0]\nn = len(a)\nfor i in range(n):\n    print(a[n - i - 1])');
    assert.equal(reverse.indexNames.get(reverse.scene.id)?.size ?? 0, 0);
    const direct = record('a = [2, 1, 0]\nfor i in range(len(a)):\n    print(a[ i ])');
    assert.ok(direct.indexNames.get(direct.scene.id).has('i'));

    const code = 'spare = [5, 5, 5]\nxs = [3, 1, 2]\nys = [x * x for x in xs]\nprint(ys)';
    const mapped = record(code);
    assert.equal(mapped.scene.name, 'ys');
    assert.equal(mapped.auto.companion, String(mapped.end.F[0].v.xs.r));
    // The browser runtime inlines comprehensions, unlike CPython 3.11.
    const py = await loadPyodide();
    py.runPython(readFileSync('py/tracer.py', 'utf8'));
    py.globals.set('snippet', code);
    const steps = parseTrace(await py.runPythonAsync('await run_trace_async(snippet, compact=True)'));
    const { watch } = createReplay(2, { key: 'my-code', code }, steps);
    assert.equal(watch.auto.start, 2);
    assert.equal(watch.auto.companion, String(steps.at(-1).F[0].v.xs.r));
    assert.ok(steps.filter(step => step.l === 3).every(step => step.H[watch.auto.companion]));
    const comment = record("items = [2, 3]\ni = 1\nprint(items)  # items[i]");
    assert.equal(comment.indexNames.size, 0);

    const board = record('board = [[0, 0], [1, 1]]\nfor row in board:\n    row[0] += 2\nprint(board)');
    assert.equal(board.scene.name, 'board');
    assert.equal(board.scene.kind, 'grid');
    assert.equal(board.auto.companion, undefined);

    const scalars = record('junk = list(range(50))\ntotal = 1\nfor k in range(2, 6):\n    total *= k\nprint(total)');
    assert.equal(scalars.scene.id, undefined);
    assert.deepEqual(automaticFacts(scalars.auto, scalars.end, false).map(f => f.name), ['total', 'k']);
    const text = record("word = 'A🐍A'\nletter = word[-2]\nprint(letter)");
    assert.ok(text.auto.text.has('word'));
    assert.ok(text.steps.some(s => s.rd.includes('s:word:1')));
    const letters = record("word = 'A🐍A'\nfor ch in word:\n    print(ch)");
    assert.deepEqual(positions(letters), [0, 1, 2]);
    assert.equal(letters.beats.filter(beat => beat.kind === 'probe').length, 3);
    const output = record("unused = [1, 2]\nprint('Hello')");
    assert.equal(output.scene.id, undefined);
    assert.equal(output.auto.start, output.steps.length - 1);
    const bits = record("flags = 42\nmask = 1\nmask <<= 2\nprint(mask)");
    assert.ok(bits.auto.bits.has('mask'));
    assert.ok(!bits.auto.bits.has('flags'));
    const pairs = record('pairs = [[1, 2], [3, 4]]\nprint(pairs)');
    const item = pairs.end.H[pairs.scene.id];
    const shape = name => kind(item, pairs.end, name, new Set(), new Set(['Intervals & Line Sweep']));
    assert.equal(shape('pairs'), 'grid');
    assert.equal(shape('depth'), 'grid');
    assert.equal(shape('edges'), 'net');
    assert.equal(shape('points'), 'points');
    assert.equal(shape('intervals'), 'iv');
    assert.equal(isHeap('st', new Set()), false);
    assert.equal(isHeap('st', new Set(['@heapvar:st'])), true);
  } finally {
    await vite.close();
  }
});

test('each Python topic and pattern has a complete, renderable animation', async t => {
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
    const { foundations, patterns } = await vite.ssrLoadModule('/src/courseData.ts');
    const { basics, walkthroughs } = await vite.ssrLoadModule('/src/courseFrames.ts');
    const { LessonScene } = await vite.ssrLoadModule('/src/CourseDiagram.tsx');
    const items = [...foundations, ...patterns];
    let count = 0;
    for (const item of items) {
      const frames = walkthroughs[item.id] ?? basics[item.id].frames;
      assert.ok(frames.length >= 3, item.id);
      const size = item.id === 'backtracking' ? 7 : (item.cells ?? basics[item.id].labels).length;
      for (const [index, frame] of frames.entries()) {
        const positions = [...frame.active, ...(frame.visited ?? []), ...(frame.band ?? []), ...Object.values(frame.markers ?? {}), ...(frame.stored ?? [])];
        assert.ok(positions.every(i => i >= 0 && i < size), item.id);
        if (frame.stored) {
          const values = frame.stored.map(i => Number(item.cells[i]));
          if (item.id === 'heap-top-k') {
            assert.deepEqual(values, item.cells.slice(0, index + 1).map(Number).sort((a,b) => a - b).slice(-2));
          } else {
            assert.ok(values.every((v,i) => i === 0 || v <= values[i - 1]));
          }
        }
        assert.ok(frame.note && frame.state, item.id);
        const scene = renderToStaticMarkup(createElement(LessonScene, { item, index }));
        assert.match(scene, /<svg/);
        assert.doesNotMatch(scene, /NaN|undefined|Infinity/);
        count++;
      }
    }
    t.diagnostic(count + ' frames rendered across ' + items.length + ' examples');
  } finally {
    await vite.close();
  }
});

test('all course examples route to the main compiler and reproduce the printed outputs', async () => {
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
    const py = await loadPyodide();
    py.runPython(readFileSync('py/tracer.py', 'utf8'));
    const { foundations, patterns, courseDocument } = await vite.ssrLoadModule('/src/courseData.ts');
    const { routeFor, parseRoute } = await vite.ssrLoadModule('/src/pages.ts');
    const items = [...foundations, ...patterns];
    assert.equal(new Set(items.map(item => item.id)).size, items.length);
    for (const item of items) {
      const key = 'course:' + item.id;
      for (const mode of ['write', 'watch', 'inspect']) {
        const url = new URL(routeFor(mode, key), 'https://dryrun.maaya.tech');
        assert.equal(url.pathname, '/python-compiler/');
        assert.deepEqual(parseRoute(url), { mode, key, invalid: false });
      }
      assert.equal(courseDocument(key).code, item.code);
      py.globals.set('course_source', item.code);
      const steps = parseTrace(await py.runPythonAsync('await run_trace_async(course_source, compact=True)'));
      assert.ok(steps.at(-1).done, item.id + ': ' + steps.at(-1).error);
      assert.equal(steps.at(-1).out.trimEnd(), item.output, item.id);
    }
    assert.equal(courseDocument('course:unknown'), undefined);
  } finally {
    await vite.close();
  }
});
