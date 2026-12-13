import { pressure } from './pressure.js';
import bundled from 'virtual:dryrun-wasm';
import workerSource from './py-worker.js?raw';
import tracerUrl from '../../py/tracer.py?url&no-inline';
import loaderUrl from 'pyodide/pyodide.js?url&no-inline';
import asmUrl from 'pyodide/pyodide.asm.js?url&no-inline';
import lockUrl from 'pyodide/pyodide-lock.json?url&no-inline';

const files = [
  [loaderUrl, 'sha256-f4MqNQJAJj2ZRqnDyHf3vNq2w31txl9yzTvlkF3KYt0=', false],
  [asmUrl, 'sha256-NWxC9p4WlTl+nYZwvTwuZ4JIzeduGL2uFzHoSFN7R9c=', false],
  bundled.wasm,
  bundled.stdlib,
  [lockUrl, 'sha256-FNLC26EBJ3mZ4XE15lPY8VOJrRQ39T6uITvww83/cj0=', true],
  [tracerUrl, undefined, false],
];
let loading, download;
let assetsReady = false;
let cleanSnapshot;
let refreshFrame = false;
let idleFrame;
let idleTimer;
function dropIdleFrame() {
  idleFrame?.remove();
  idleFrame = undefined;
}

// The image is created before submission in a network-denied, single-use
// worker. Never cache a program, its input, or a snapshot taken after a run.
const imageKey = new URL(tracerUrl, document.baseURI);
// The tracer URL and every pinned runtime dependency must match the image.
imageKey.searchParams.set('image', '2-' + files.map(([url, integrity]) => integrity ?? url).join('-'));
const imageStore = 'dryrun-clean-python-v1';
async function readImage() {
  try {
    const response = await caches.match(imageKey.href, { cacheName: imageStore });
    if (!response) return;
    const size = Number(response.headers.get('Content-Length'));
    if (size > 0 && size <= 32 * 1024 * 1024) {
      const image = await response.arrayBuffer();
      if (image.byteLength === size) return image;
    }
    await discardImage();
  } catch { /* Storage is optional in private browsing. */ }
}
async function discardImage() {
  try { await (await caches.open(imageStore)).delete(imageKey.href); }
  catch { /* Optional storage. */ }
}
async function saveImage(snapshot) {
  try {
    const store = await caches.open(imageStore);
    for (const key of await store.keys()) {
      if (key.url !== imageKey.href) await store.delete(key);
    }
    await store.put(imageKey.href, new Response(snapshot, { headers: { 'Content-Length': String(snapshot.byteLength) } }));
  } catch { /* A storage quota must never block execution. */ }
}
let imageRead;
function loadImage() {
  if (!import.meta.env.PROD || !globalThis.isSecureContext) return;
  if (cleanSnapshot) return;
  // Read in parallel with downloads. Bound only the remaining storage wait.
  if (!imageRead) {
    const pending = readImage().then(image => {
      if (imageRead === pending) cleanSnapshot ??= image;
    });
    imageRead = pending;
  }
  return imageRead;
}

// Bypass a stale response on retry without re-downloading healthy cached assets.
const failedDownloads = new Set();
async function load(url, hash, binary, signal) {
  try {
    const response = await fetch(url, {
      integrity: hash, credentials: 'omit', redirect: 'error', signal,
      cache: failedDownloads.has(url) ? 'reload' : import.meta.env.PROD && hash ? 'force-cache' : 'default',
    });
    if (!response.ok) throw Error('A Python file is unavailable (HTTP ' + response.status + '). Reload the page to get the latest version.');
    let data;
    if (bundled.compressed && url === bundled.wasm[0]) {
      if (typeof DecompressionStream === 'function') {
        data = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      } else {
        const { gunzipSync } = await import('fflate');
        data = gunzipSync(new Uint8Array(await response.arrayBuffer())).buffer;
      }
    } else data = await (binary ? response.arrayBuffer() : response.text());
    failedDownloads.delete(url);
    return data;
  } catch (error) {
    if (!signal.aborted) failedDownloads.add(url);
    throw error;
  }
}

function runtimeAssets() {
  if (loading) return loading;
  const controller = new AbortController();
  download = controller;
  const timeout = setTimeout(() => controller.abort(), 60000);
  loading = Promise.all(files.map(([url, hash, binary]) => load(url, hash, binary, controller.signal)))
    .then(([loader, asm, wasm, stdlib, lock, tracer]) => {
      if (controller === download) assetsReady = true;
      return { script: [loader, asm, workerSource].join('\n'), wasm, stdlib, lock, tracer };
    }).catch(error => {
      controller.abort();
      if (controller === download) loading = undefined;
      if (error.name === 'AbortError') throw Error('The Python download timed out. Check your connection and select Run code.');
      if (error instanceof TypeError) throw Error('Could not download or verify Python. Check your connection and reload the page.');
      throw error;
    }).finally(() => clearTimeout(timeout));
  return loading;
}

// Called only after the engine has released its idle runner. A later visit
// can restore the clean image from disk without holding these buffers in RAM.
export function releaseRuntimeAssets() {
  clearTimeout(idleTimer);
  dropIdleFrame();
  download?.abort();
  download = loading = imageRead = cleanSnapshot = undefined;
  assetsReady = false;
}

function sandbox() {
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.title = 'Isolated Python runtime';
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.referrerPolicy = 'no-referrer';
  const url = new URL(import.meta.env.BASE_URL + 'python-runner.html', document.baseURI);
  url.searchParams.set('v', '3');
  if (refreshFrame) url.searchParams.set('retry', String(Date.now()));
  frame.src = url.href;
  return frame;
}

export function createPythonRunner() {
  clearTimeout(idleTimer);
  const reuse = idleFrame?.isConnected;
  const frame = reuse ? idleFrame : sandbox();
  idleFrame = undefined;

  const { port1, port2 } = new MessageChannel();
  let terminated = false;
  let bootSnapshot;
  let closeConnection;
  const runner = {
    onmessage: null,
    onerror: null,
    oninitializing: null,
    downloading: !assetsReady,
    postMessage(data) { port1.postMessage(data); },
    terminate(recycle = false) {
      terminated = true;
      closeConnection?.();
      port1.close();
      port2.close();
      frame.onerror = null;
      if (recycle) {
        dropIdleFrame();
        idleFrame = frame;
        idleTimer = setTimeout(dropIdleFrame, 30000);
      } else frame.remove();
    },
  };

  port1.onmessageerror = () => runner.onerror?.();
  frame.onerror = () => runner.onerror?.();
  const connected = new Promise((resolve, reject) => {
    // The engine already bounds navigation and asset loading. A frame that
    // hasn't loaded cannot acknowledge the port yet.
    let timer;
    let sent = false;
    function connect() {
      if (sent || terminated) return;
      sent = true;
      try {
        frame.contentWindow.postMessage('dryrun-init', '*', [port2]);
        timer = setTimeout(fail, refreshFrame || pressure.busy() ? 12000 : 5000);
      } catch {
        fail();
      }
    }
    function onReady(event) {
      if (event.source === frame.contentWindow && event.data === 'dryrun-broker-ready') connect();
    }
    function cleanup() {
      clearTimeout(timer);
      window.removeEventListener('message', onReady);
      frame.removeEventListener('load', connect);
    }
    function fail() {
      cleanup();
      refreshFrame = true;
      reject(Error('Python could not connect to its sandbox. Close unused tabs and retry. If it persists, check this site’s browser permissions.'));
    }
    closeConnection = () => {
      cleanup();
      reject(Error('Python sandbox closed'));
    };
    port1.onmessage = event => {
      if (event.data?.type !== 'connected') return;
      cleanup();
      refreshFrame = false;
      closeConnection = undefined;
      resolve();
    };
    if (reuse) connect();
    else {
      window.addEventListener('message', onReady);
      frame.addEventListener('load', connect, { once: true });
      document.body.append(frame);
    }
  });
  const image = loadImage();
  Promise.all([runtimeAssets(), connected]).then(async ([assets]) => {
    if (image && !cleanSnapshot && !terminated) {
      await Promise.race([image, new Promise(resolve => setTimeout(resolve, 350))]);
    }
    if (terminated) return;
    runner.oninitializing?.();
    bootSnapshot = cleanSnapshot;
    const bootStart = performance.now();
    port1.onmessage = message => {
      if (terminated) return;
      if (message.data?.type === 'ready') {
        // A background interpreter can be starved even while UI timers run
        // normally. Exclude cold compilation, network time and user input.
        if (bootSnapshot && performance.now() - bootStart > 800) pressure.slowBoot();
        bootSnapshot = undefined;
        if (message.data.snapshot instanceof ArrayBuffer && message.data.snapshot.byteLength <= 32 * 1024 * 1024) {
          cleanSnapshot = message.data.snapshot;
          if (import.meta.env.PROD) void saveImage(cleanSnapshot);
        }
      } else if (message.data?.type === 'unavailable' && bootSnapshot) {
        if (cleanSnapshot === bootSnapshot) {
          cleanSnapshot = undefined;
          if (import.meta.env.PROD) void discardImage();
        }
        bootSnapshot = undefined;
        port1.postMessage(assets);
        return;
      }
      runner.onmessage?.(message);
    };
    // The parent owns the only retained clean image. The broker transfers
    // this per-run copy directly into the new isolated worker.
    port1.postMessage(reuse ? { type: 'restart', snapshot: bootSnapshot } : { ...assets, snapshot: bootSnapshot });
  }).catch(error => {
    if (!terminated) runner.onerror?.(error.message);
  });

  return runner;
}
