/* Runs inside a dedicated worker in the opaque, network-denied runner. */
(() => {
  let compiled;
  const boot = async ({ wasm, stdlib, lock, tracer, snapshot, module }) => {
    const base = 'https://dryrun.invalid/';
    const assets = new Map([
      [base + 'pyodide.asm.wasm', [wasm, 'application/wasm']],
      [base + 'python_stdlib.zip', [stdlib, 'application/zip']],
      [base + 'pyodide-lock.json', [lock, 'application/json']],
    ]);
    // Only the trusted bootstrap uses the cached immutable WASM module.
    // Each invocation still gets its own worker, instance, memory and globals.
    const instantiate = WebAssembly.instantiateStreaming;
    if (instantiate) WebAssembly.instantiateStreaming = async (response, imports) => {
      if (module) return { module, instance: await WebAssembly.instantiate(module, imports) };
      const result = await instantiate(response, imports);
      compiled = result.module;
      return result;
    };
    const nativeFetch = globalThis.fetch;
    globalThis.fetch = async url => {
      const asset = assets.get(String(url));
      if (!asset) throw new TypeError('Network access is disabled');
      return new Response(module && asset[0] === wasm ? null : asset[0], { headers: { 'Content-Type': asset[1] } });
    };
    const Memory = WebAssembly.Memory;
    Object.defineProperty(WebAssembly, 'Memory', {
      value: new Proxy(Memory, {
        construct(target, [options]) {
          return new target({ ...options, maximum: Math.min(options.maximum ?? 4096, 4096) });
        },
      }),
    });
    try {
      const py = await loadPyodide({
        indexURL: base, jsglobals: Object.create(null),
        _makeSnapshot: !snapshot, _loadSnapshot: snapshot,
      });
      if (!snapshot) py.runPython(tracer);
      return py;
    } finally {
      if (instantiate) WebAssembly.instantiateStreaming = instantiate;
      globalThis.fetch = nativeFetch;
      assets.clear();
    }
  };

  self.onmessage = async ({ data }) => {
    self.onmessage = null;
    let py;
    try {
      py = await boot(data);
      let snapshot;
      if (!data.snapshot) {
        try {
          // This image is captured before the runner has received any user code.
          snapshot = py._api.makeSnapshot().buffer;
        } catch { /* The runtime can execute without a startup image. */ }
      }
      const ready = { type: 'ready', version: py.runPython('sys.version.split()[0]'), snapshot };
      const transfer = snapshot ? [snapshot] : [];
      try { postMessage({ ...ready, compiled }, transfer); }
      catch { postMessage(ready, transfer); }
      compiled = undefined;
    } catch {
      postMessage({ type: 'unavailable' });
      return;
    }
    self.onmessage = async ({ data: { id, src, outputOnly } }) => {
      self.onmessage = null;
      try {
        py.globals.set('USER_SRC', src);
        py.globals.set('RECORD_TRACE', outputOnly ? 'preview' : true);
        let lastOutput = -Infinity;
        let latestOutput = '';
        let outputTimer;
        const flushOutput = () => {
          clearTimeout(outputTimer);
          outputTimer = undefined;
          lastOutput = performance.now();
          postMessage({ type: 'stdout', id, output: latestOutput });
        };
        py.globals.set('SHOW_OUTPUT', output => {
          latestOutput = output;
          const delay = 32 - (performance.now() - lastOutput);
          if (delay <= 0) flushOutput();
          else outputTimer ??= setTimeout(flushOutput, delay);
        });
        const readLine = output => {
          clearTimeout(outputTimer);
          outputTimer = undefined;
          return new Promise(resolve => {
            self.onmessage = ({ data }) => {
              if (data?.id !== id || data.type !== 'stdin' || typeof data.line !== 'string') return;
              self.onmessage = null;
              postMessage({ type: 'running', id });
              resolve(data.line);
            };
            postMessage({ type: 'prompt', id, output });
          });
        };
        py.globals.set('READ_LINE', typeof WebAssembly.Suspending === 'function' ? readLine : false);
        postMessage({ type: 'running', id });
        const json = await py.runPythonAsync('await run_trace_async(USER_SRC, read_line=READ_LINE, on_output=SHOW_OUTPUT, record=RECORD_TRACE, compact=True)');
        if (typeof json !== 'string' || json.length > 24 * 1024 * 1024) {
          postMessage({ type: 'oversized', id });
          return;
        }
        postMessage({ type: 'result', id, json });
      } catch {
        postMessage({ type: 'fail', id });
      } finally {
        self.close();
      }
    };
  };
})();
