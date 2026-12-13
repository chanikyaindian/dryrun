// node tests/bench-compiler.mjs 4311 dist
// Open the printed URL in a browser. Only the isolated local preview runs this fixture.
import { preview } from 'vite';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[3] || 'dist';
const port = Number(process.argv[2] || 4311);
let stallOnce = process.argv.includes('--stall');
const landing = process.argv.includes('--landing');
const page = readFileSync(join(dir, landing ? 'index.html' : 'python-compiler/index.html'), 'utf8')
  .replace('<head>', '<head><script src="/measure.js"></script>');
await preview({
  build: { outDir: dir }, preview: { host: '127.0.0.1', port, strictPort: true },
  plugins: [{
    name: 'measure-compiler',
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if (process.argv.includes('--slow-frame') && req.url.split('?')[0] === '/python-runner.html') {
          setTimeout(next, 6000);
        } else if (stallOnce && req.url.split('?')[0] === '/python-runner.html') {
          stallOnce = false;
          res.setHeader('Content-Type', 'text/html');
          res.setHeader('Cache-Control', 'no-store');
          res.end('<title>Unresponsive first sandbox</title>');
        } else if (req.url === (landing ? '/?bench' : '/python-compiler/?bench')) {
          res.setHeader('Content-Type', 'text/html');
          res.end(page);
        } else if (req.url === '/measure.js') {
          res.setHeader('Content-Type', 'text/javascript');
          res.end('(' + benchmark.toString() + ')()');
        } else next();
      });
    },
  }],
});
console.log('http://127.0.0.1:' + port + (landing ? '/?bench' : '/python-compiler/?bench'));

async function benchmark() {
  const draft = 'dryrun.draft.v1';
  const old = localStorage.getItem(draft);
  const code = 'n = int(input("Enter Numbers : "))\narr = []\nfor i in range(n):\n    arr.append(i+1)\nprint(arr)';
  localStorage.setItem(draft, JSON.stringify(code));
  const now = () => Math.round(performance.now());
  const results = { submissions: 0, prompts: 0, workerBoots: 0, timings: [] };
  const post = MessagePort.prototype.postMessage;
  MessagePort.prototype.postMessage = function (data, ...args) {
    if (data?.src === code) {
      results.firstSubmit ??= now();
      results.submissions++;
    }
    if (data?.wasm || data?.type === 'restart') {
      results.boot ??= now();
      results.workerBoots++;
    }
    return post.call(this, data, ...args);
  };
  const find = selector => document.querySelector(selector);
  let report;
  const wait = check => new Promise((resolve, reject) => {
    function poll() {
      const error = find('.write-output-error');
      if (error || now() > 120000) return reject(Error(error?.textContent || 'timeout'));
      const input = find('#terminal-stdin');
      if (input && !input.dataset.sent) {
        input.dataset.sent = 'true';
        results.prompts++;
        input.value = '5';
        input.form.requestSubmit();
      }
      if (check()) resolve();
      else requestAnimationFrame(poll);
    }
    poll();
  });
  try {
    if (location.pathname === '/') {
      // Wait for React to replace the static landing markup before clicking.
      await wait(() => find('a[href="/python-compiler/"]') && !find('#root > link[rel="preload"]'));
      find('a[href="/python-compiler/"]').click();
    }
    await wait(() => find('.write-run:enabled') && find('.cm-content'));
    report = document.createElement('pre');
    report.style.cssText = 'position:fixed;bottom:10px;left:10px;background:#141424;color:white;z-index:99999;padding:12px';
    document.body.append(report);
    for (let i = 0; i < 4; i++) {
      const start = now();
      find('.write-run').click();
      await wait(() => !find('.elapsed'));
      await wait(() => find('.elapsed') && find('.terminal-body').textContent.includes('[1, 2, 3, 4, 5]'));
      results.timings.push(now() - start);
      results.firstOutput ??= now();
      report.textContent = JSON.stringify(results);
    }
    const boots = results.workerBoots;
    const runs = results.submissions;
    const prompts = results.prompts;
    const start = now();
    find('.write-destinations button').click();
    await wait(() => location.hash === '#inspect' && find('#stage'));
    results.visualize = now() - start;
    const watch = now();
    [...document.querySelectorAll('.product-nav button')].find(el => el.textContent === 'Watch').click();
    await wait(() => find('.watch-player'));
    results.watch = now() - watch;
    results.reused = results.submissions === runs && results.prompts === prompts && results.workerBoots === boots;
  } catch (error) {
    results.error = error.message;
  } finally {
    const assets = performance.getEntriesByType('resource').filter(r => /\/(pyodide|python_stdlib|tracer-)/.test(new URL(r.name).pathname));
    results.wireBytes = assets.reduce((n, r) => n + r.encodedBodySize, 0);
    results.transferred = assets.reduce((n, r) => n + r.transferSize, 0);
    results.assetsDone = Math.round(Math.max(0, ...assets.map(r => r.responseEnd)));
    results.frames = performance.getEntriesByType('resource').filter(r => r.name.includes('python-runner.html')).length;
    if (old === null) localStorage.removeItem(draft);
    else localStorage.setItem(draft, old);
    (report || document.body.appendChild(document.createElement('pre'))).textContent = JSON.stringify(results, null, 2);
  }
}
