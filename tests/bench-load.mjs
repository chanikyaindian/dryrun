// Optional local CPU load for the built-in browser benchmark. This runs
// only from a terminal, has a fixed deadline and never touches user data.
import { cpus } from 'node:os';
import { Worker, isMainThread, workerData } from 'node:worker_threads';

if (isMainThread) {
  const count = Math.min(8, cpus().length);
  const deadline = Date.now() + 45000;
  const sustained = process.argv.includes('--sustained');
  console.log('Starting', count, 'CPU workers for at most 45 seconds');
  for (let n = 0; n < count; n++) {
    const rest = sustained ? (n === 0 ? 12 : 0)
      : process.argv.includes('--saturate') ? 0 : process.argv.includes('--heavy') ? 4 : 7;
    new Worker(new URL(import.meta.url), { workerData: { deadline, rest } });
  }
} else {
  let value = 1;
  const clock = new Int32Array(new SharedArrayBuffer(4));
  while (Date.now() < workerData.deadline) {
    // Leave scheduling opportunities for the browser, or explicitly select
    // --saturate for continuous work on every available logical processor.
    const end = performance.now() + 32;
    while (performance.now() < end) {
      for (let i = 0; i < 50000; i++) value = Math.sqrt(value + i);
    }
    if (workerData.rest) Atomics.wait(clock, 0, 0, workerData.rest);
  }
  if (!Number.isFinite(value)) throw Error('Unexpected CPU workload result');
}
