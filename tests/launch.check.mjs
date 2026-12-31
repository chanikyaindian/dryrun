import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { test } from 'node:test';
import { createServer } from 'vite';
import { crossing, traceTiming } from '../js/views/motion.js';
import { parseTrace } from '../js/engine/trace-boundary.js';
import { scheduleCompiler } from '../js/engine/preload.js';
import { monitorPressure } from '../js/engine/pressure.js';
import { createStandby } from '../js/engine/standby.js';
import { SAMPLES } from '../js/samples.js';
import { interviewCatalog } from '../js/interview-catalog.js';
import { interviewLessons } from '../js/interview-lessons.js';

const read = file => readFileSync(file, 'utf8');
const origin = 'https://dryrun.cool';

test('static Python foundations lead into 15 ordered patterns with paired practice links', () => {
  const html = read('dist/python-dsa/index.html');
  assert.ok(html.includes('<h1>Python foundations</h1>'));
  assert.equal((html.match(/aria-label="Animation step"/g) ?? []).length, 15);
  assert.equal((html.match(/href="\/python-compiler\/#write\?course=/g) ?? []).length, 15);
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  assert.deepEqual(schema.hasPart.map(part => new URL(part.url).pathname.split('/')[2]), [
    'hashing','two-pointers','sliding-window','prefix-sum','kadane','binary-search','sorting-intervals',
    'fast-slow-pointers','monotonic-stack','heap-top-k','dfs','bfs','backtracking','greedy','dynamic-programming',
  ]);
  assert.doesNotMatch(html, /python-editor|Run and check|course-exercise/);
  for (const lesson of schema.hasPart) {
    const path = new URL(lesson.url).pathname;
    assert.ok(html.includes('href="' + path + '"'));
    const page = read('dist' + path + 'index.html');
    assert.doesNotMatch(page, /python-editor|Run and check|course-exercise/);
    assert.ok(page.includes('class="map-figure"') && page.includes('class="map-output"'), path);
    const sections = ['When to use it', 'See it in action', 'aria-label="Animation step"', 'Example question', 'class="map-example"', 'How the code works', 'Time and space complexity', 'Practice this pattern'];
    let last = -1;
    for (const section of sections) {
      const position = page.indexOf(section, last + 1);
      assert.ok(position > last, path + ' missing or misplaced ' + section);
      last = position;
    }
    assert.ok(page.includes('href="' + path + '" aria-current="page"'), path);
    assert.ok(page.includes('href="/python-compiler/#write?course=' + path.split('/')[2] + '"'), path);
    const slugs = [...page.matchAll(/href="\/problems\/([^/]+)\/"/g)].map(m => m[1]);
    assert.ok(slugs.length >= 4 && slugs.length <= 5, path);
    assert.equal(new Set(slugs).size, slugs.length);
    assert.ok(slugs.every(slug => interviewCatalog.some(entry => entry[2] === slug)));
    assert.deepEqual([...page.matchAll(/href="https:\/\/leetcode.com\/problems\/([^/]+)\/"/g)].map(m => m[1]), slugs);
  }
});

test('swap paths move apart, settle exactly at the destination and finish before the next step', () => {
  for (const speed of [240, 560, 1000]) {
    assert.ok(traceTiming(speed).duration > 0 && traceTiming(speed).duration < speed);
  }
  assert.equal(traceTiming(0).duration, 0);
  const left = crossing(100), right = crossing(-100);
  assert.equal(left[0].transform, 'translate(100px,0px)');
  assert.equal(left[2].transform, 'translate(50px,-28px)');
  assert.equal(right[2].transform, 'translate(-50px,28px)');
  for (const route of [left, right, crossing(220, -50)]) {
    assert.equal(route.at(-1).transform, 'translate(0px,0px)');
  }
});

test('pressure handles CPU signals, UI delays, slow cached boots and recovery', () => {
  let tick, signal, now = 0;
  const host = {
    document: new EventTarget(), performance: { now: () => now },
    setInterval(fn) { tick = fn; }, clearInterval() { tick = undefined; },
    PressureObserver: class {
      constructor(fn) { signal = state => fn([{ state }]); }
      async observe() {}
      disconnect() { signal = undefined; }
    },
  };
  const pressure = monitorPressure(host);
  const changes = [];
  const stop = pressure.subscribe(() => changes.push(pressure.busy()));
  signal('critical');
  signal('serious');
  signal('nominal');
  now += 400;
  tick();
  for (let i = 0; i < 12; i++) { now += 250; tick(); }
  pressure.slowBoot();
  assert.deepEqual(changes, [true, false, true, false, true]);
  stop();
  assert.equal(tick, undefined);
  assert.equal(signal, undefined);
});

test('one standby can be promoted mid-boot or ready, expires safely and defers under load', () => {
  let busy = false, idle, expire, delay, created = 0, closed = 0;
  const host = {
    navigator: { onLine: true, connection: {}, deviceMemory: 8, hardwareConcurrency: 4 },
    document: { visibilityState: 'visible' }, matchMedia: () => ({ matches: false }),
    setTimeout(fn, ms) { if (ms === 120) delay = fn; else expire = fn; return fn; },
    clearTimeout(fn) { if (fn === expire) expire = undefined; if (fn === delay) delay = undefined; },
    requestIdleCallback(fn) { assert.ok(!idle); idle = fn; return fn; },
    cancelIdleCallback() { idle = undefined; },
  };
  let worker;
  const pool = createStandby(() => {
    created++;
    worker = { terminate() { closed++; } };
    return worker;
  }, { busy: () => busy }, host);
  const runIdle = () => {
    delay?.();
    const fn = idle;
    idle = undefined;
    fn();
  };
  pool.plan(true);
  assert.equal(idle, undefined);
  pool.plan(false);
  assert.equal(delay, undefined);
  runIdle();
  const oldExpiry = expire;
  assert.equal(pool.take().worker, worker);
  assert.equal(pool.take(), undefined);
  busy = true;
  pool.plan(true);
  assert.equal(idle, undefined);
  pool.plan(false);
  runIdle();
  worker.onmessage({ data: { type: 'ready', version: '3.13.0' } });
  oldExpiry();
  assert.equal(pool.take().version, '3.13.0');
  assert.equal(closed, 0);
  busy = false;
  pool.plan(true);
  runIdle();
  expire();
  pool.plan(true);
  runIdle();
  worker.onerror();
  assert.equal(pool.take(), undefined);
  assert.equal(closed, 2);
  pool.plan(true);
  host.document.visibilityState = 'hidden';
  runIdle();
  host.document.visibilityState = 'visible';
  host.navigator.connection.saveData = true;
  pool.plan(false);
  assert.equal(idle, undefined);
  assert.equal(created, 4);
});

test('landing preparation respects resources, cancels when hidden and hands off one worker', () => {
  const timers = new Map();
  const events = [];
  const connection = Object.assign(new EventTarget(), { effectiveType: '4g', saveData: false });
  const host = Object.assign(new EventTarget(), {
    document: Object.assign(new EventTarget(), { visibilityState: 'visible' }),
    navigator: { connection, onLine: true, deviceMemory: 8, hardwareConcurrency: 8 },
    matchMedia: () => ({ matches: false }),
    setTimeout(fn, delay) { timers.set(fn, delay); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
    requestIdleCallback(fn) { return this.setTimeout(fn, 'idle'); },
    cancelIdleCallback(fn) { timers.delete(fn); },
  });
  function tick(delay) {
    for (const [fn, ms] of [...timers]) if (ms === delay && timers.delete(fn)) fn();
  }
  const start = () => scheduleCompiler(() => events.push('warm'), () => events.push('release'), host);
  connection.saveData = true;
  const preload = start();
  preload.onIntent();
  assert.equal(timers.size, 0);
  connection.saveData = false;
  connection.effectiveType = '3g';
  connection.dispatchEvent(new Event('change'));
  assert.equal(timers.size, 0);
  connection.effectiveType = '4g';
  host.navigator.deviceMemory = 2;
  preload.onIntent();
  assert.deepEqual(events, []);
  connection.dispatchEvent(new Event('change'));
  assert.equal(timers.size, 0);
  host.navigator.deviceMemory = 8;
  connection.dispatchEvent(new Event('change'));
  tick(1500);
  host.document.visibilityState = 'hidden';
  host.document.dispatchEvent(new Event('visibilitychange'));
  tick('idle');
  assert.deepEqual(events, []);
  host.document.visibilityState = 'visible';
  host.document.dispatchEvent(new Event('visibilitychange'));
  tick(1500);
  tick('idle');
  preload.onIntent();
  assert.deepEqual(events, ['warm']);
  tick(45000);
  assert.deepEqual(events, ['warm', 'release']);
  preload.onIntent();
  preload.takeOver();
  host.dispatchEvent(new Event('pagehide'));
  tick(45000);
  assert.deepEqual(events, ['warm', 'release', 'warm']);
  assert.equal(timers.size, 0);
});

test('published URLs have matching static content, metadata and working internal links', () => {
  const urls = [...read('dist/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
  assert.equal(new Set(urls).size, Object.keys(SAMPLES).length + 6 + 150 + 15);
  assert.equal(urls.length, new Set(urls).size);
  assert.ok(read('dist/robots.txt').includes(origin + '/sitemap.xml'));
  const titles = new Set(), descriptions = new Set();
  for (const url of urls) {
    const { pathname } = new URL(url);
    assert.equal(url, origin + pathname);
    const html = read('dist' + pathname + 'index.html');
    const schema = JSON.parse(html.match(/application\/ld\+json">(.+?)<\/script>/)[1]);
    assert.equal(schema.url, url);
    const document = schema.mainEntityOfPage ?? schema;
    const site = pathname === '/' ? schema : document.isPartOf;
    assert.equal(site['@type'], 'WebSite');
    assert.equal(site.url, origin + '/');
    assert.equal(site.name, 'Dryrun');
    assert.equal(site.alternateName, 'dryrun.cool');
    if (pathname === '/') {
      assert.equal(schema.mainEntity['@type'], 'WebApplication');
    } else {
      const parent = pathname.startsWith('/problems/') ? '/top-interview-150/' :
        pathname.match(/^(\/(?:examples|python-dsa)\/).+/)?.[1];
      const trail = document.breadcrumb.itemListElement;
      const paths = parent ? ['/', parent, pathname] : ['/', pathname];
      assert.deepEqual(trail.map(item => item.item), paths.map(path => origin + path));
      assert.ok(trail.every((item, index) => item.position === index + 1 && item.name));
    }
    assert.ok(html.includes('rel="canonical" href="' + url + '"'));
    assert.ok(html.includes('property="og:url" content="' + url + '"'));
    assert.ok(html.includes('property="og:image" content="' + origin + '/dryrun-preview.png"'));
    for (const key of ['title', 'description', 'image', 'image:alt']) {
      const content = html.split('property="og:' + key + '" content="')[1].split('"')[0];
      assert.ok(html.includes('name="twitter:' + key + '" content="' + content + '"'), url + ' ' + key);
    }
    assert.ok(html.includes('Content-Security-Policy'));
    assert.ok(html.includes('<h1>'));
    assert.ok(!html.includes('noindex'));
    if (pathname.startsWith('/examples/') && pathname !== '/examples/') {
      assert.ok(html.includes('<pre><code>'));
      assert.ok(html.includes('Time and space complexity'));
      assert.ok(html.includes('Try a variation'));
      assert.ok(html.includes('href="/python-dsa/"'));
      assert.ok(Object.values(SAMPLES).includes(schema.text));
    }
    for (const [, href] of html.matchAll(/<a [^>]*?href="(\/[^"]*)"/g)) {
      assert.ok(urls.includes(origin + href.split('#')[0]), href);
    }
    titles.add(html.match(/<title>([^<]+)<\/title>/)[1]);
    descriptions.add(html.match(/name="description" content="([^"]+)"/)[1]);
  }
  const path = read('dist/python-dsa/index.html');
  const landing = read('dist/index.html');
  const library = read('dist/examples/index.html');
  const compiler = read('dist/python-compiler/index.html');
  assert.match(landing, /<title>Free DSA Visualizer/i);
  assert.match(landing, /<summary>[^<]*DSA code visualizer/i);
  assert.match(landing, /href="\/python-compiler\/"[^>]*>free online Python compiler<\/a>/i);
  assert.match(compiler, /<title>Free Online Python Compiler/i);
  assert.match(compiler, /<h1>Free online Python compiler<\/h1>/i);
  assert.match(compiler, /<meta name="description" content="[^"]*free online compiler/i);
  assert.ok(landing.includes('Interactive bubble sort demo'));
  for (const link of ['/python-compiler/', '/examples/', '/top-interview-150/', '/python-dsa/', '/problems/two-sum/']) {
    assert.ok(landing.includes('href="' + link + '"'), link);
  }
  for (const url of urls.filter(url => /\/examples\/.+/.test(url))) {
    assert.ok(library.includes('href="' + new URL(url).pathname + '"'), url);
    assert.ok(path.includes('href="' + new URL(url).pathname + '"'), url);
  }
  assert.ok(read('dist/python-visualizer/index.html').includes('/examples/binary-search/#inspect'));
  assert.ok(compiler.includes('How do I enter input?'));
  assert.equal(titles.size, urls.length);
  assert.equal(descriptions.size, urls.length);
  assert.ok(existsSync('dist/dryrun-preview.png'));
  assert.ok(read('dist/404.html').includes('noindex'));
});

test('every interview solution has a crawlable page and links into both replay modes', () => {
  const sitemap = read('dist/sitemap.xml');
  const catalog = read('dist/top-interview-150/index.html');
  const explanations = new Set();
  const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#x27;');
  for (const [, title, slug] of interviewCatalog) {
    const path = '/problems/' + slug + '/';
    const { code, output } = interviewLessons[slug];
    assert.ok(sitemap.includes('<loc>' + origin + path + '</loc>'), slug);
    assert.ok(catalog.includes('href="' + path + '"'), slug);
    const html = read('dist' + path + 'index.html');
    const schema = JSON.parse(html.match(/application\/ld\+json">(.+?)<\/script>/)[1]);
    assert.equal(schema['@type'], 'SoftwareSourceCode');
    assert.equal(schema.text, code);
    assert.ok(html.includes('<h1>' + escape(title) + ' in Python</h1>'), slug);
    assert.ok(html.includes('<pre><code>' + escape(code).replaceAll('&#x27;', "'") + '</code></pre>'), slug);
    assert.ok(html.includes('<pre>' + escape(output) + '</pre>'), slug);
    assert.match(html, /Time complexity<\/dt><dd>[^<]+<\/dd>/);
    assert.match(html, /Auxiliary space<\/dt><dd>[^<]+<\/dd>/);
    assert.match(html, /<strong>Line \d+/);
    assert.ok(html.includes('href="' + path + '#inspect"'), slug);
    assert.ok(html.includes('href="' + path + '#watch"'), slug);
    const goal = html.match(/<\/h2><p>([^<]+)<\/p>/)?.[1];
    assert.ok(goal?.length > 25 && schema.description.includes(goal.replaceAll('&#x27;', "'")), slug);
    const approach = html.match(/<h3>Approach<\/h3><p>([^<]+)<\/p>/)?.[1];
    assert.ok(approach?.length > 60, slug);
    explanations.add(approach);
  }
  assert.equal(explanations.size, 150);
});

test('routes preserve the document across playback modes and legacy URLs', async () => {
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
    const { parseRoute, routeFor } = await vite.ssrLoadModule('/src/pages.ts');
    const lessons = Object.keys(interviewLessons).map(slug => 'interview:' + slug);
    for (const key of [...Object.keys(SAMPLES), ...lessons, 'bubble-demo']) {
      for (const mode of ['write', 'watch', 'inspect']) {
        const url = new URL(routeFor(mode, key), origin);
        assert.deepEqual(parseRoute(url), { mode, key, invalid: false });
        if (lessons.includes(key)) {
          const slug = key.slice('interview:'.length);
          assert.equal(url.pathname, '/problems/' + slug + '/');
          assert.equal(url.hash, mode === 'write' ? '' : '#' + mode);
          for (const base of ['/', '/top-interview-150/']) {
            assert.deepEqual(parseRoute(new URL(base + '#' + mode + '?lesson=' + slug, origin)), parseRoute(url));
          }
        }
      }
    }
    const route = suffix => parseRoute(new URL(suffix, origin));
    assert.equal(routeFor('library'), '/examples/');
    assert.equal(route('/examples/').mode, 'library');
    assert.equal(route('/#library').mode, 'library');
    assert.equal(route('/#inspect?example=Binary%20search').key, 'Binary search');
    assert.ok(route('/#watch?example=unknown').invalid);
    assert.equal(route('/python-compiler/').mode, 'write');
    assert.equal(route('/top-interview-150/').mode, 'interview');
    assert.equal(route('/examples/binary-search/index.html').key, 'Binary search');
  } finally {
    await vite.close();
  }
});

test('production Python ships verified compressed WASM and a smaller cold download', () => {
  const assets = readdirSync('dist/assets');
  const binary = assets.find(file => /^pyodide\.asm-.*\.bin$/.test(file));
  assert.ok(binary);
  assert.equal(assets.filter(file => file.endsWith('.wasm')).length, 0);
  assert.equal(assets.filter(file => file.startsWith('python_stdlib-')).length, 1);
  const packed = readFileSync('dist/assets/' + binary);
  const wasm = readFileSync('node_modules/pyodide/pyodide.asm.wasm');
  assert.deepEqual(gunzipSync(packed), wasm);
  assert.ok(packed.length < wasm.length * 0.4);
  const app = assets.filter(file => file.endsWith('.js')).map(file => read('dist/assets/' + file)).join('');
  assert.ok(app.includes('sha256-' + createHash('sha256').update(packed).digest('base64')));
});

async function withEngine(check) {
  const vite = await createServer({
    configFile: false, server: { middlewareMode: true, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
    plugins: [{
      name: 'test-python-runner',
      load(id) { if (id.endsWith('/js/engine/python-runner.js')) return 'export const createPythonRunner = () => ({ terminate() {} }), releaseRuntimeAssets = () => {};'; },
    }],
  });
  try {
    const { Engine } = await vite.ssrLoadModule('/js/engine/engine.js');
    await check(Engine);
  } finally {
    await vite.close();
  }
}

test('Python startup retries once without repeating a submitted or cancelled run', () =>
  withEngine(async Engine => {
    const start = async () => {
      const result = Engine.run('print(123)');
      await Promise.resolve();
      return { result, worker: Engine.worker };
    };
    const { result, worker } = await start();
    worker.onerror('Interrupted');
    await Promise.resolve();
    const retry = Engine.worker;
    assert.notEqual(retry, worker);
    let submissions = 0;
    retry.postMessage = () => {
      submissions++;
      retry.onerror('Stopped after submission');
    };
    retry.onmessage({ data: { type: 'ready', version: '3.13.0' } });
    await assert.rejects(result, /Stopped after submission/);
    assert.equal(submissions, 1);
    assert.equal(Engine.worker, null);

    const failed = await start();
    failed.worker.onerror('First failure');
    await Promise.resolve();
    Engine.worker.onerror('Second failure');
    await assert.rejects(failed.result, /Second failure/);
    assert.equal(Engine.worker, null);

    const cancelled = await start();
    Engine.stop();
    assert.equal(await cancelled.result, null);
    assert.equal(Engine.worker, null);
  }));

test('input and dispatch waits are separate from the shared eight-second execution budget', t =>
  withEngine(async Engine => {
    let clock = 0;
    t.mock.timers.enable({ apis: ['setTimeout'] });
    t.mock.method(performance, 'now', () => clock);
    const advance = ms => { clock += ms; t.mock.timers.tick(ms); };
    try {
      let submit;
      const result = Engine.run('input()', { onPrompt: (_, __, send) => { submit = send; } });
      await Promise.resolve();
      const worker = Engine.worker;
      const emit = type => worker.onmessage({ data: { type, id: Engine.request, version: '3.13.0', output: '' } });
      worker.postMessage = () => {};
      emit('ready');
      await Promise.resolve();
      advance(6000);
      emit('running');
      advance(3000);
      emit('prompt');
      advance(60000);
      assert.equal(submit('5'), true);
      advance(6000);
      emit('running');
      advance(4000);
      emit('running'); // A duplicate acknowledgment must not reset the clock.
      advance(999);
      assert.ok(Engine.active);
      advance(1);
      await assert.rejects(result, /8 seconds/);
      assert.equal(Engine.worker, null);
    } finally {
      t.mock.timers.reset();
      t.mock.restoreAll();
    }
  }));

test('the sandbox keeps a matching broker hash, isolated policy and bounded trace frames', () => {
  const runner = read('dist/python-runner.html').replaceAll('\r\n', '\n');
  const script = runner.match(/<script>([\s\S]*?)<\/script>/)[1];
  assert.ok(runner.includes('sha256-' + createHash('sha256').update(script).digest('base64')));
  assert.ok(runner.includes("connect-src 'none'"));
  assert.ok(runner.includes('noindex'));
  const blueprint = read('render.yaml');
  assert.ok(!blueprint.includes('cdn.jsdelivr.net'));
  assert.match(blueprint, /value: SAMEORIGIN\r?\n      - path: \/python-compiler/);
  const values = Object.fromEntries(Array.from({ length: 81 }, (_, i) => ['v' + i, i]));
  const encode = v => JSON.stringify({ steps: [{ l: 1, out: '', F: [{ n: 'main', a: [], v }], H: {}, rd: [] }], evs: [], feat: [] });
  assert.throws(() => parseTrace(encode(values)), /invalid or oversized/);
  assert.throws(() => parseTrace(encode({ x: 123 }).replace('123', '1e999')), /invalid or oversized/);
});
