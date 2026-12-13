import { canPreload } from './preload.js';

// One speculative, single-use interpreter. Only the foreground engine can
// submit source or stdin. A pending boot can be claimed without restarting it.
export function createStandby(createRunner, pressure, host = globalThis) {
  let slot;
  function take() {
    const current = slot;
    if (!current) return;
    slot = undefined;
    host.clearTimeout(current.expiry);
    host.clearTimeout(current.delay);
    if (current.idle !== undefined) host.cancelIdleCallback(current.idle);
    return current.worker ? current : undefined;
  }
  function discard() {
    take()?.worker.terminate();
  }
  function plan(concurrent) {
    // Fast programs can reuse the foreground broker as soon as it finishes.
    // Avoid opening a second iframe for a few milliseconds of overlap.
    if (!concurrent && slot && !slot.worker) discard();
    if (slot || !host.document || !canPreload(host) || (concurrent && pressure.busy())) return;
    const current = {};
    slot = current;
    function fail() {
      if (slot === current) discard();
    }
    function start() {
      if (slot !== current) return;
      current.idle = undefined;
      if (!canPreload(host) || (concurrent && pressure.busy())) return fail();
      try {
        const worker = createRunner();
        current.worker = worker;
        worker.onerror = fail;
        worker.onmessage = ({ data }) => {
          if (data?.type === 'ready' && /^\d+\.\d+\.\d+$/.test(data.version)) current.version = data.version;
          else fail();
        };
      } catch { fail(); }
    }
    current.expiry = host.setTimeout(fail, pressure.busy() ? 10000 : 25000);
    // Under pressure work only after the previous interpreter has exited,
    // and only when the browser grants idle time. Never force an idle timeout.
    function schedule() {
      if (slot !== current) return;
      if (host.requestIdleCallback) current.idle = host.requestIdleCallback(start);
      else if (!pressure.busy()) start();
      else fail();
    }
    if (concurrent) current.delay = host.setTimeout(schedule, 120);
    else schedule();
  }
  return { plan, take, discard };
}
