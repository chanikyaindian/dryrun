// node tests/bench-compiler.mjs 4311 dist
// Add --pool for one initial, three immediate and three paced runs with CPU measurement.
// Add --landing --explore for a 6.5 s landing visit and --save-data to simulate a metered connection.
// Open the printed URL in a browser. Only the isolated local preview runs this fixture.
import { cpus } from 'node:os';
import { preview } from 'vite';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[3] || 'dist';
const port = Number(process.argv[2] || 4311);
let stallOnce = process.argv.includes('--stall');
const landing = process.argv.includes('--landing');
const pool = process.argv.includes('--pool');
const options = JSON.stringify({ pool, explore: process.argv.includes('--explore'), saveData: process.argv.includes('--save-data') });
const page = readFileSync(join(dir, landing ? 'index.html' : 'python-compiler/index.html'), 'utf8')
  .replace('<head>', '<head><script src="/measure.js"></script>');
await preview({
  build: { outDir: dir }, preview: { host: '127.0.0.1', port, strictPort: true },
  plugins: [{
    name: 'measure-compiler',
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if (pool && req.url === '/bench-cpu') {
          // Host-wide processor time, collected only on the local preview.
          let idle = 0, total = 0;
          for (const { times } of cpus()) {
            idle += times.idle;
            total += times.user + times.nice + times.sys + times.idle;
          }
          res.setHeader('Cache-Control', 'no-store');
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ idle, total }));
        } else if (process.argv.includes('--slow-frame') && req.url.split('?')[0] === '/python-runner.html') {
          setTimeout(next, 6000);
        } else if (stallOnce && req.url.split('?')[0] === '/python-runner.html') {
          stallOnce = false;
          res.setHeader('Content-Type', 'text/html');
          res.setHeader('Cache-Control', 'no-store');
          res.end('<title>Unresponsive first sandbox</title>');
        } else if ((pool && req.url === '/python-compiler/?bench&prompt') || req.url === (landing ? '/?bench' : '/python-compiler/?bench')) {
          res.setHeader('Content-Type', 'text/html');
          res.end(page);
        } else if (req.url === '/measure.js') {
          res.setHeader('Content-Type', 'text/javascript');
          res.end('(' + benchmark.toString() + ')(' + options + ')');
        } else next();
      });
    },
  }],
});
console.log('http://127.0.0.1:' + port + (landing ? '/?bench' : '/python-compiler/?bench'));

async function benchmark({ pool, explore, saveData }) {
  const cpu = () => fetch('/bench-cpu').then(response => response.json());
  const initialCPU = pool ? cpu() : null;
  const sizes = pool ? [5, 3, 4, 6, 3, 4, 5] : [5, 5, 5, 5];
  let size;
  let ready = 0, repeatCPU;
  if (saveData) Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } });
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
      results.snapshotBytes ??= data.snapshot?.byteLength ?? 0;
      results.workerBoots++;
      if (pool) this.addEventListener('message', event => {
        if (event.data?.type === 'ready') ready++;
      });
    }
    return post.call(this, data, ...args);
  };
  const find = selector => document.querySelector(selector);
  let report;
  const wait = check => new Promise((resolve, reject) => {
    // Frame callbacks can be throttled to 1 Hz even when the console is
    // responsive. Observe actual DOM commits for both pool comparison builds.
    const observer = pool ? new MutationObserver(poll) : null;
    const deadline = pool ? setTimeout(poll, 120001 - now()) : undefined;
    function done() {
      observer?.disconnect();
      clearTimeout(deadline);
    }
    function poll() {
      const error = find('.write-output-error');
      if (error || now() > 120000) {
        done();
        return reject(Error(error?.textContent || 'timeout'));
      }
      const input = find('#terminal-stdin');
      if (input && !input.dataset.sent) {
        input.dataset.sent = 'true';
        results.prompts++;
        input.value = String(size);
        if (pool && location.search.includes('&prompt') && results.prompts === 1) {
          setTimeout(() => input.form.requestSubmit(), 1500);
        } else input.form.requestSubmit();
      }
      if (check()) { done(); resolve(); }
      else if (!observer) requestAnimationFrame(poll);
    }
    observer?.observe(document, { subtree: true, childList: true, characterData: true, attributes: true });
    poll();
  });
  try {
    if (location.pathname === '/') {
      // Wait for React to replace the static landing markup before clicking.
      await wait(() => find('a[href="/python-compiler/"]') && !find('#root > link[rel="preload"]'));
      if (explore) await new Promise(resolve => setTimeout(resolve, 6500));
      results.prepared = results.workerBoots;
      results.open = now();
      results.beforeOpen = performance.getEntriesByType('resource').filter(r => /pyodide|tracer-|python_stdlib|python-runner/.test(r.name)).length;
      find('a[href="/python-compiler/"]').click();
    }
    await wait(() => find('.write-run:enabled') && find('.cm-content'));
    results.editor = now();
    report = document.createElement('pre');
    report.style.cssText = 'position:fixed;bottom:10px;left:10px;background:#141424;color:white;z-index:99999;padding:12px';
    document.body.append(report);
    if (pool) {
      results.warm = [];
      results.modes = [];
    }
    for (let i = 0; i < sizes.length; i++) {
      if (i >= 4) await new Promise(resolve => setTimeout(resolve, 1000));
      size = sizes[i];
      const expected = '[' + Array.from({ length: size }, (_, j) => j + 1).join(', ') + ']';
      if (pool) {
        results.warm.push(Number(ready > results.submissions));
        results.modes.push(find('.app-shell').dataset.performance ?? 'baseline');
      }
      const start = now();
      find('.write-run').click();
      await wait(() => !find('.elapsed'));
      await wait(() => find('.elapsed') && find('.terminal-body').textContent.includes(expected));
      results.timings.push(now() - start);
      results.firstOutput ??= now();
      if (pool && !i) repeatCPU = cpu();
      report.textContent = JSON.stringify(results);
    }
    results.clickToOutput = results.firstOutput - (results.open || 0);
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
    if (pool) {
      const before = await initialCPU, after = await cpu();
      const percent = start => Math.round(1000 * (1 - (after.idle - start.idle) / (after.total - start.total))) / 10;
      results.cpuPercent = percent(before);
      if (repeatCPU) results.repeatCPU = percent(await repeatCPU);
    }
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
