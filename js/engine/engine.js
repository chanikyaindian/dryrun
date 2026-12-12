import { run } from './js-engine.js';
import { createPythonRunner } from './python-runner.js';
import { parseTrace } from './trace-boundary.js';

/* Samples start immediately. Custom snippets always run on the Python runtime. */
export const Engine = {
  ready: false, worker: null, starting: null, active: null, request: 0, queue: Promise.resolve(),
  status: 'Starting Python…', listeners: new Set(), cancelStartup: null,
  badge(text) {
    this.status = text;
    for (const listener of this.listeners) listener();
  },
  subscribe(listener) {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  },
  reset(worker, unavailable = true) {
    worker.terminate();
    if (this.worker !== worker) return;
    this.worker = this.starting = this.cancelStartup = null;
    this.ready = false;
    if (unavailable) this.badge('Python unavailable');
  },
  init() {
    if (this.starting) return this.starting;
    const startup = new Promise((resolve, reject) => {
      const worker = createPythonRunner();
      this.worker = worker;
      this.badge(worker.downloading ? 'Downloading Python…' : 'Starting Python…');
      const fail = (message) => {
        if (this.worker !== worker) return;
        clearTimeout(timer);
        if (this.active) this.active.finish(Error(message));
        else this.reset(worker);
        reject(Error(message));
      };
      const timeout = () => fail('Python took too long to start. Select Run to retry.');
      let timer = setTimeout(timeout, 35000);
      this.cancelStartup = () => fail('Run stopped.');
      worker.oninitializing = () => {
        // Downloading assets and compiling a fresh runtime are separate phases.
        clearTimeout(timer);
        timer = setTimeout(timeout, worker.downloading ? 55000 : 35000);
        this.badge('Starting Python…');
      };
      worker.onerror = () => fail('Could not load the Python runtime. Select Run to retry.');
      worker.onmessage = ({ data }) => {
        if (this.worker !== worker || !data || typeof data !== 'object') return;
        if (data.type === 'ready' && !this.ready && typeof data.version === 'string' && /^\d+\.\d+\.\d+$/.test(data.version)) {
          clearTimeout(timer);
          this.cancelStartup = null;
          this.ready = true;
          this.badge('Ready');
          resolve(worker);
        } else if (data.type === 'unavailable') {
          fail('Could not load the Python runtime. Select Run to retry.');
        } else if (this.active && this.active.id === data.id) {
          if (data.type === 'prompt') this.active.prompt(data.output);
          if (data.type === 'stdout' && typeof data.output === 'string' && data.output.length <= 8100) this.active.onOutput?.(data.output);
          if (data.type === 'result') this.active.finish(null, data.json);
          if (data.type === 'oversized') this.active.finish(Error('The trace exceeded the size limit. Try a smaller input.'));
          if (data.type === 'fail') this.active.finish(Error('The Python runtime could not complete this run.'));
        }
      };
    });
    this.starting = startup;
    startup.catch(() => {
      if (this.starting === startup) {
        this.starting = null;
        this.badge('Python unavailable');
      }
    });
    return startup;
  },
  /**
   * @param {string} source
   * @param {{ sample?: boolean, outputOnly?: boolean, onPrompt?: (output: string, limit: number, send: (line: string) => boolean) => void, onOutput?: (output: string) => void }} options
   */
  async run(source, { sample = false, outputOnly = false, onPrompt, onOutput } = {}) {
    if (typeof source !== 'string' || source.length > 128 * 1024) throw Error('Python source is limited to 131,072 characters.');
    const id = ++this.request;
    if (this.active) this.active.finish(Error('Run interrupted by a new run.'));
    if (sample && !this.ready) return run(source);
    const task = this.queue.then(async () => {
      if (id !== this.request) return null;
      const worker = await this.init();
      if (id !== this.request) return null;
      const json = await new Promise((resolve, reject) => {
        let timer;
        let remainingTime = 8000;
        let started;
        let remainingInput = 16384;
        const finish = (error, result) => {
          clearTimeout(timer);
          this.active = null;
          this.reset(worker, false);
          error ? reject(error) : resolve(result);
        };
        const resume = () => {
          started = performance.now();
          timer = setTimeout(() => finish(Error('Execution stopped after 8 seconds of running.')), remainingTime);
        };
        const prompt = output => {
          clearTimeout(timer);
          remainingTime = Math.max(0, remainingTime - (performance.now() - started));
          if (!onPrompt || !remainingInput) {
            finish(Error(onPrompt ? 'Terminal input reached its size limit.' : 'Open Custom code and select Run code to enter input.'));
            return;
          }
          let waiting = true;
          onPrompt(output, remainingInput - 1, line => {
            if (!waiting || this.active?.id !== id || typeof line !== 'string' ||
                line.length >= remainingInput || /[\r\n]/.test(line)) return false;
            waiting = false;
            remainingInput -= line.length + 1;
            resume();
            worker.postMessage({ type: 'stdin', id, line });
            return true;
          });
        };
        resume();
        this.active = { id, finish, prompt, onOutput };
        try { worker.postMessage({ id, src: source, outputOnly }); }
        catch (error) { finish(error); }
      });
      return parseTrace(json);
    });
    this.queue = task.catch(() => {});
    return task;
  },
  stop() {
    this.request++;
    if (this.active) this.active.finish(Error('Run stopped.'));
    else this.cancelStartup?.();
  }
};
