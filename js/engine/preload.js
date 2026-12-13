// Explicit compiler navigation always works, even when speculation is disabled.
export function canPreload(host = window) {
  const { connection, onLine, deviceMemory, hardwareConcurrency } = host.navigator;
  return onLine && host.document.visibilityState === 'visible' &&
    !host.matchMedia('(prefers-reduced-data: reduce)').matches &&
    (deviceMemory ?? 4) >= 4 && (hardwareConcurrency ?? 4) > 2 &&
    (Boolean(deviceMemory) || !host.matchMedia('(pointer: coarse)').matches) &&
    !connection?.saveData && !['slow-2g', '2g', '3g'].includes(connection?.effectiveType);
}

/** @param {ReturnType<typeof import('./pressure.js').monitorPressure>} [pressure] */
export function scheduleCompiler(warm, release, host = window, pressure) {
  const { navigator, document } = host;
  let dwell, idle, expiry;
  let started = false;
  function cancel() {
    host.clearTimeout(dwell);
    if (idle !== undefined) host.cancelIdleCallback(idle);
    idle = undefined;
  }
  function stop() {
    cancel();
    host.clearTimeout(expiry);
    if (started) release();
    started = false;
  }
  function prepare() {
    cancel();
    if (!canPreload(host)) return stop();
    if (pressure?.busy()) return;
    if (!started) warm();
    started = true;
    host.clearTimeout(expiry);
    expiry = host.setTimeout(stop, 45000);
  }
  function schedule() {
    if (!canPreload(host)) return stop();
    if (started || pressure?.busy()) return;
    cancel();
    dwell = host.setTimeout(() => {
      if (host.requestIdleCallback) idle = host.requestIdleCallback(prepare, { timeout: 1500 });
      else prepare();
    }, 1500);
  }
  document.addEventListener('visibilitychange', schedule);
  navigator.connection?.addEventListener?.('change', schedule);
  host.addEventListener('pagehide', stop);
  host.addEventListener('pageshow', schedule);
  const unsubscribe = pressure?.subscribe(schedule);
  schedule();
  return {
    onIntent: prepare,
    // Hand the existing worker to the compiler. No later timer may cancel it.
    takeOver() {
      unsubscribe?.();
      cancel();
      host.clearTimeout(expiry);
      document.removeEventListener('visibilitychange', schedule);
      navigator.connection?.removeEventListener?.('change', schedule);
      host.removeEventListener('pagehide', stop);
      host.removeEventListener('pageshow', schedule);
    },
  };
}
