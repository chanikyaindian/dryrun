import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createServer } from 'vite';
import { parseTrace } from '../js/engine/trace-boundary.js';
import { run } from '../js/engine/js-engine.js';
import { SAMPLES } from '../js/samples.js';
import { interviewLessons } from '../js/interview-lessons.js';

test('compact output preserves Unicode and rejects invalid offsets and oversized reconstructions', () => {
  const encode = (stdout, offsets) => JSON.stringify({
    stdout, feat: [], evs: [],
    steps: offsets.map(out => ({ l: 1, out, F: [{ n: 'test', a: [], v: {} }], H: {}, rd: [] })),
  });
  const result = parseTrace(encode('🐍a\n', [0, 1, 2, 3]));
  assert.deepEqual(result.map(step => step.out), ['', '🐍', '🐍a', '🐍a\n']);
  for (const invalid of [-1, 4, 1.25, null, 'a']) {
    assert.throws(() => parseTrace(encode('🐍a\n', [invalid])), /invalid or oversized/);
  }
  assert.throws(() => parseTrace(encode('x'.repeat(8000), Array(4001).fill(8000))), /invalid or oversized/);
});

test('workspace starts dark and respects saved appearance and playback speed', async () => {
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  const stored = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    let data = null;
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => data } });
    const { loadPreferences, playbackSpeeds } = await vite.ssrLoadModule('/src/workspace.ts');
    assert.equal(loadPreferences().theme, 'dark');
    assert.equal(loadPreferences().speed, 560);
    data = JSON.stringify({ dark: false, speed: 240 });
    assert.equal(loadPreferences().theme, 'light');
    data = JSON.stringify({ theme: 'pure-dark', speed: 240 });
    assert.equal(loadPreferences().theme, 'pure-dark');
    assert.equal(loadPreferences().speed, 280);
    for (const speed of playbackSpeeds) {
      data = JSON.stringify({ speed });
      assert.equal(loadPreferences().speed, speed);
    }
    data = 'bad preferences';
    assert.equal(loadPreferences().theme, 'dark');
  } finally {
    if (stored) Object.defineProperty(globalThis, 'localStorage', stored);
    else delete globalThis.localStorage;
    await vite.close();
  }
});

test('all examples and interview lessons have playable traces and synchronized explanations', async () => {
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
    const { createReplay } = await vite.ssrLoadModule('/src/createReplay.ts');
    const { interviewDocument } = await vite.ssrLoadModule('/src/InterviewCatalog.tsx');
    const { narrateStep } = await vite.ssrLoadModule('/src/stepNarration.ts');
    const { playbackReducer, initialPlayback, currentLine } = await vite.ssrLoadModule('/src/workspace.ts');
    assert.equal(currentLine({ l: 1 }), 1);
    assert.equal(currentLine({ l: 4 }, { l: 3 }), 3);
    assert.equal(currentLine({ l: 0, done: true }, { l: 4 }), 4);
    assert.equal(currentLine({ l: 5, error: 'test' }, { l: 4 }), 5);
    assert.equal(currentLine({ l: 5, exc: {} }, { l: 4 }), 5);
    const sources = Object.entries(SAMPLES).map(([key, code]) => ({ key, code }));
    for (const slug of Object.keys(interviewLessons)) sources.push(interviewDocument('interview:' + slug));
    assert.equal(sources.length, 168);
    for (const source of sources) {
      const steps = run(source.code);
      const end = steps.at(-1);
      assert.ok(end.done, source.key + ': ' + end.error);
      if (source.lesson) assert.equal(end.out.trim(), interviewLessons[source.key.slice(10)].output, source.key);
      const replay = createReplay(1, source, steps);
      if (source.key === 'Grid DP') {
        const [start, firstUpdate] = replay.watch.beats;
        assert.equal(start.kind, 'start');
        assert.match(firstUpdate.label, /Update cell .1, 1. to 2/);
      }
      const lines = source.code.split('\n');
      let state = playbackReducer(initialPlayback, { type: 'ready', replay, watch: true });
      for (const beat of replay.watch.beats) {
        assert.equal(state.index, beat.index, source.key);
        assert.ok(narrateStep(replay, state.index, lines), source.key);
        state = playbackReducer(state, { type: 'beat', direction: 1 });
      }
      assert.equal(state.index, steps.length - 1, source.key);
    }
  } finally {
    await vite.close();
  }
});
