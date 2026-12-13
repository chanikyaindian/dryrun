// Prefer the browser's coarse CPU signal where available. Delayed timers
// measure UI responsiveness, not a percentage of system CPU utilization.
export function monitorPressure(host) {
  const listeners = new Set();
  let busy = false;
  let cpuBusy = false;
  let lastLag = -Infinity;
  let lastTick;
  let timer;
  let observer;
  function update(now) {
    const next = cpuBusy || now - lastLag < 3000;
    if (busy === next) return;
    busy = next;
    for (const listener of listeners) listener();
  }
  function tick() {
    const now = host.performance.now();
    if (now - lastTick > 330) lastLag = now;
    lastTick = now;
    update(now);
  }
  function pause() {
    host.clearInterval(timer);
    observer?.disconnect();
    observer = undefined;
  }
  function resume() {
    pause();
    if (host.document.hidden) return;
    cpuBusy = false;
    lastTick = host.performance.now();
    update(lastTick);
    timer = host.setInterval(tick, 250);
    if (host.PressureObserver) {
      try {
        observer = new host.PressureObserver(records => {
          const state = records.at(-1)?.state;
          cpuBusy = state === 'serious' || state === 'critical';
          update(host.performance.now());
        });
        observer.observe('cpu').catch(() => {});
      } catch { /* The timer still works if observation is unavailable. */ }
    }
  }
  return {
    busy: () => busy,
    slowBoot() {
      lastLag = host.performance.now();
      update(lastLag);
    },
    subscribe(listener) {
      listeners.add(listener);
      if (listeners.size === 1) {
        host.document.addEventListener('visibilitychange', resume);
        resume();
      }
      return () => {
        listeners.delete(listener);
        if (!listeners.size) {
          pause();
          host.document.removeEventListener('visibilitychange', resume);
        }
      };
    },
  };
}

export const pressure = monitorPressure(globalThis);
