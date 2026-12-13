import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { test } from 'node:test';
import { createServer } from 'vite';
import { parseTrace } from '../js/engine/trace-boundary.js';
import { SAMPLES } from '../js/samples.js';
import { interviewCatalog } from '../js/interview-catalog.js';
import { interviewLessons } from '../js/interview-lessons.js';

const read = file => readFileSync(file, 'utf8');
const origin = 'https://dryrun.maaya.tech';

test('published URLs have matching static content, metadata and working internal links', () => {
  const urls = [...read('dist/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
  assert.equal(new Set(urls).size, Object.keys(SAMPLES).length + 5 + 150);
  assert.equal(urls.length, new Set(urls).size);
  assert.ok(read('dist/robots.txt').includes(origin + '/sitemap.xml'));
  const titles = new Set(), descriptions = new Set();
  for (const url of urls) {
    const { pathname } = new URL(url);
    assert.equal(url, origin + pathname);
    const html = read('dist' + pathname + 'index.html');
    const schema = JSON.parse(html.match(/application\/ld\+json">(.+?)<\/script>/)[1]);
    assert.equal(schema.url, url);
    assert.ok(html.includes('rel="canonical" href="' + url + '"'));
    assert.ok(html.includes('property="og:url" content="' + url + '"'));
    assert.ok(html.includes('property="og:image" content="' + origin + '/dryrun-preview.png"'));
    assert.ok(html.includes('Content-Security-Policy'));
    assert.ok(html.includes('<h1>'));
    assert.ok(!html.includes('noindex'));
    if (pathname.startsWith('/examples/')) {
      assert.ok(html.includes('<pre><code>'));
      assert.ok(html.includes('Time and space complexity'));
      assert.ok(html.includes('Try a variation'));
      assert.ok(html.includes('href="/python-dsa/"'));
      assert.ok(Object.values(SAMPLES).includes(schema.text));
    }
    for (const [, href] of html.matchAll(/<a href="(\/[^"]*)"/g)) {
      assert.ok(urls.includes(origin + href.split('#')[0]), href);
    }
    titles.add(html.match(/<title>([^<]+)<\/title>/)[1]);
    descriptions.add(html.match(/name="description" content="([^"]+)"/)[1]);
  }
  const path = read('dist/python-dsa/index.html');
  for (const url of urls.filter(url => url.includes('/examples/'))) {
    assert.ok(path.includes('href="' + new URL(url).pathname + '"'), url);
  }
  assert.ok(read('dist/python-visualizer/index.html').includes('/examples/binary-search/#inspect'));
  assert.ok(read('dist/python-compiler/index.html').includes('How do I enter input?'));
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
    assert.equal(route('/#inspect?example=Binary%20search').key, 'Binary search');
    assert.ok(route('/#watch?example=unknown').invalid);
    assert.equal(route('/python-compiler/').mode, 'write');
    assert.equal(route('/top-interview-150/').mode, 'interview');
    assert.equal(route('/examples/binary-search/index.html').key, 'Binary search');
  } finally {
    await vite.close();
  }
});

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
