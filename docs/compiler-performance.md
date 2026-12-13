# Dryrun compiler performance

Local production builds, December 13, 2026. The baseline was the working compiler build before this performance change, including its previous startup retry. Measurements used the built-in browser and Vite preview on the same Windows machine. These results measure local behavior. CDN delivery and other devices can differ.

## Final build

The whole production directory shrank from 15,144,295 bytes in the baseline to 9,932,643 bytes, a 34.4% reduction. An intermediate build had reached 20,999,685 bytes by including two versions of the runtime. Removing the duplicates saves disk space on the host. The browser requests only one version. The six Python asset response bodies totalled 6,116,134 bytes on the first visit, down 46.1% from 11,337,568 bytes. On each cached visit the browser reported only 1,800 transferred bytes for those assets.

After separating message delivery from execution timing and removing the extra interpreter startup after console output, I ran the benchmark from the landing page on a new origin and revisited it three times. Each row includes four intentional runs. All 16 runs printed the expected list. Every visit used one sandbox document, four fresh workers, four program submissions and four input prompts. Opening Visualize and Watch added zero workers, submissions or prompts.

| Visit | Assets done | First output | Run 1 | Run 2 | Run 3 | Run 4 | Visualize | Watch |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Fresh | 917 | 4918 | 3877 | 518 | 399 | 883 | 352 | 320 |
| Cached 1 | 532 | 1491 | 892 | 433 | 500 | 400 | 336 | 331 |
| Cached 2 | 366 | 1590 | 1067 | 530 | 469 | 397 | 319 | 316 |
| Cached 3 | 282 | 1227 | 843 | 450 | 530 | 434 | 317 | 316 |

Times are milliseconds. The median first Run on a return visit was 892 ms. Immediate repeats took a median of 460 ms across 12 runs. The median time to mount Visualize was 328 ms and Watch was 318 ms. A manual check using Start coding on the regular preview produced five array entries with input 5 and three entries after a fresh Run with input 3. Both visualizations matched the latest run.

The release tests also simulated two six-second message delivery delays and a minute waiting for input. They verified that a repeated acknowledgment cannot reset the shared eight-second execution budget. The final measurements did not reproduce the earlier severe host memory pressure, so slower machines may still encounter timeouts.

## Earlier paired measurements

Each of three trials per build used a fresh local origin. Each trial ran the same program four times with immediate automated input, opened Visualize, then switched to Watch. The first two pairs ran baseline first and the last pair ran the optimized build first. The measurements include the time to update the UI. The page starts preparing Python before Run becomes available.

| Median | Before | After |
|---|---:|---:|
| Python asset response bodies | 11,337,568 bytes | 6,116,134 bytes |
| Navigation to first console result | 15,737 ms | 2,552 ms |
| First Run click to correct output | 14,754 ms | 2,110 ms |
| Immediate repeat Run, nine samples | 1,043 ms | 399 ms |
| Visualize click to stage mounted | 1,088 ms | 334 ms |
| Watch click to player mounted | 324 ms | 320 ms |
| Python submissions for four explicit runs plus both views | 5 | 4 |
| Input prompts | 5 | 4 |
| Sandbox document loads | 5 | 1 |

### Raw observations

All times below are in milliseconds. Asset completion and first output are relative to navigation. The four Run durations start at the corresponding click. Visualize and Watch measure view mounting, which can precede the end of an animation.

| Build and trial | Assets done | First output | Run 1 | Run 2 | Run 3 | Run 4 | Visualize | Watch |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Before 1 | 2200 | 9471 | 8215 | 763 | 674 | 1043 | 1088 | 329 |
| After 1 | 472 | 2552 | 1951 | 399 | 350 | 516 | 351 | 331 |
| Before 2 | 3623 | 15737 | 14754 | 834 | 1283 | 634 | 1030 | 324 |
| After 2 | 317 | 2537 | 2110 | 394 | 332 | 350 | 334 | 44 |
| Before 3 | 736 | 18624 | 18008 | 2331 | 2080 | 1302 | 1614 | 318 |
| After 3 | 453 | 3180 | 2592 | 449 | 1233 | 817 | 334 | 320 |

Two return visits on the first pair of origins took 5,902 and 5,281 ms to finish the first Run before the change and 722 and 689 ms afterward. The browser reported 1,800 transferred bytes across cached runtime assets on each return visit.

### Limits and reliability

- A deliberately silent first sandbox recovered on the second connection. The first Run completed in 6,505 ms with no duplicate submission. With a separate six-second document delay, the revised connection timer allowed all four runs using a single sandbox document. Under high system load, the first Run took 29,253 ms in that trial.
- An independent manual Open compiler test took **52.28 seconds** before completing. The timer excluded typing. A later system sample showed 99% processor utilization and heavy memory compression. The cause of this outlier remains unconfirmed. It was a different program and path from the comparison above. These small samples cannot establish a worst-case latency guarantee.
- During later landing-page tests under memory pressure, one run submitted at 36,618 ms and hit the eight-second execution limit. Another timed out before submission. A manual test also hit a sandbox connection timeout. The response deadline has since been moved to the moment the port is sent so document loading cannot exhaust it. This change does not remove the cost of starting WebAssembly under CPU or memory pressure.
- A second run could not see an attribute set on the first worker's Python random module. A 50,000-iteration loop finished with 1,249,975,000. A 5,000-iteration interactive loop reused the entered value during retracing.
- The first optimized pair preceded the console timer display adjustment. All trials use the benchmark's independent browser clock. Idle-worker cleanup was added after the three pairs.
- The replay cache holds one matching document and source in memory. An explicit Run always executes. Programs exceeding 150 ms of recording work or 4,000 captured steps finish without a full replay. Visualize then retraces with the submitted inputs, so nondeterministic programs may produce different results.

## Reproduction

Build with `npm run build`. Run `node tests/bench-compiler.mjs 4311 dist` and open the printed local URL in a foreground browser tab. Use a fresh port for each cold trial. To repeat with a warm cache, revisit the printed link after the player opens. Add `--stall` to simulate a stalled first broker, `--slow-frame` to delay sandbox delivery by six seconds, or `--landing` to open the compiler from the landing page. Use an isolated preview origin because the fixture temporarily sets its local draft.

The fixture submits 5 for this program and checks the printed list after each run.

```python
n = int(input("Enter Numbers : "))
arr = []
for i in range(n):
    arr.append(i+1)
print(arr)
```
