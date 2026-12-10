import workerSource from './py-worker.js?raw';
import tracerUrl from '../../py/tracer.py?url&no-inline';
import loaderUrl from 'pyodide/pyodide.js?url&no-inline';
import asmUrl from 'pyodide/pyodide.asm.js?url&no-inline';
import wasmUrl from 'pyodide/pyodide.asm.wasm?url&no-inline';
import stdlibUrl from 'pyodide/python_stdlib.zip?url&no-inline';
import lockUrl from 'pyodide/pyodide-lock.json?url&no-inline';

const files = [
  [loaderUrl, 'sha256-f4MqNQJAJj2ZRqnDyHf3vNq2w31txl9yzTvlkF3KYt0=', false],
  [asmUrl, 'sha256-NWxC9p4WlTl+nYZwvTwuZ4JIzeduGL2uFzHoSFN7R9c=', false],
  [wasmUrl, 'sha256-VDCaWiz9dXsfD9vJCTySUD97NBUAEQMp2TJIcYORJxg=', true],
  [stdlibUrl, 'sha256-gx/R5TUIS5cvh8ajUnXePSNu/VFm9ed86JSXcQY15zw=', true],
  [lockUrl, 'sha256-FNLC26EBJ3mZ4XE15lPY8VOJrRQ39T6uITvww83/cj0=', true],
  [tracerUrl, undefined, false],
];
let loading;
let assetsReady = false;
let cleanSnapshot;

async function load(url, hash, binary, signal) {
  const response = await fetch(url, {
    integrity: hash, credentials: 'omit', redirect: 'error', signal,
  });
  if (!response.ok) throw Error('Python asset unavailable');
  return binary ? response.arrayBuffer() : response.text();
}

function runtimeAssets() {
  if (loading) return loading;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  loading = Promise.all(files.map(([url, hash, binary]) => load(url, hash, binary, controller.signal)))
    .then(([loader, asm, wasm, stdlib, lock, tracer]) => {
      assetsReady = true;
      return { script: [loader, asm, workerSource].join('\n'), wasm, stdlib, lock, tracer };
    }).catch(error => {
      controller.abort();
      loading = undefined;
      throw error;
    }).finally(() => clearTimeout(timeout));
  return loading;
}

export function createPythonRunner() {
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.title = 'Isolated Python runtime';
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.referrerPolicy = 'no-referrer';
  frame.src = new URL(import.meta.env.BASE_URL + 'python-runner.html', document.baseURI).href;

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
    terminate() {
      terminated = true;
      closeConnection?.();
      port1.close();
      port2.close();
      frame.remove();
    },
  };

  port1.onmessageerror = () => runner.onerror?.();
  frame.onerror = () => runner.onerror?.();
  const connected = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('Python sandbox did not respond')), 8000);
    closeConnection = () => {
      clearTimeout(timer);
      reject(Error('Python sandbox closed'));
    };
    port1.onmessage = event => {
      if (event.data?.type !== 'connected') return;
      clearTimeout(timer);
      closeConnection = undefined;
      resolve();
    };
    frame.addEventListener('load', () => {
      if (terminated) return;
      try {
        frame.contentWindow.postMessage('dryrun-init', '*', [port2]);
      } catch {
        runner.onerror?.();
      }
    }, { once: true });
    document.body.append(frame);
  });
  Promise.all([runtimeAssets(), connected]).then(([assets]) => {
    if (terminated) return;
    runner.oninitializing?.();
    bootSnapshot = cleanSnapshot;
    port1.onmessage = message => {
      if (message.data?.type === 'ready') {
        bootSnapshot = undefined;
        if (message.data.snapshot instanceof ArrayBuffer) cleanSnapshot = message.data.snapshot;
      } else if (message.data?.type === 'unavailable' && bootSnapshot) {
        if (cleanSnapshot === bootSnapshot) cleanSnapshot = undefined;
        bootSnapshot = undefined;
        port1.postMessage(assets);
        return;
      }
      runner.onmessage?.(message);
    };
    port1.postMessage({ ...assets, snapshot: bootSnapshot });
  }).catch(() => {
    if (!terminated) runner.onerror?.();
  });

  return runner;
}
