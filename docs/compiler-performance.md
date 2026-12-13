# Dryrun compiler performance

Local production builds, December 13, 2026. The baseline was the working compiler build before this performance change, including its previous startup retry. Measurements used the built-in browser and Vite preview on the same Windows machine. These results measure local behavior. CDN delivery and other devices can differ.

## Adaptive Python worker pool

The [raw measurements](./worker-pool-results.csv) compare the local production build immediately before the pool (`index-D0ezxDkn.js`) with the updated build (`index-B6Xnu5RW.js`). Both already have the landing page and persistent image changes described below. These measurements used the built-in browser on Windows with four logical processors and approximately 8 GB RAM. They include competing applications. They do not measure live network performance.

### Results

Median milliseconds from Run to correct DOM output, including automated terminal input. Each visit loaded the compiler directly with a cached clean Python image. After the initial run there were three immediate repeats, then three repeats each starting one second after the preceding output. The pause is excluded from latency. Input changed on each run, following the sequence 5, 3, 4, 6, 3, 4, 5. The test verified the printed list each time. Visualize and Watch were timed through the first DOM update of the new view.

| Load | Build | Visits | First Run | Immediate repeat | After 1 s pause | Visualize | Watch |
|---|---|---:|---:|---:|---:|---:|---:|
| Normal | Before | 3 | 647 | 489 | 442 | 29 | 13 |
| Normal | After | 3 | 678 | 514 | 43 | 34 | 17 |
| Sustained | Before | 2 | 9079.5 | 2492.5 | 1686.5 | 28 | 13.5 |
| Sustained | After | 2 | 4866.5 | 2623.5 | 784.5 | 30 | 15 |

Pausing for one second cut median repeat latency by 90% at normal load and 53% under sustained load. Immediate repeats took about 5% longer in both small samples. The pool does extra work ahead of demand. Seven of nine normal paused clicks had a ready worker. Under sustained load, all six paused clicks claimed a worker still starting. All twelve sustained repeat clicks in the updated build used reduced mode. First-run differences are noisy and the pool only begins preparing a replacement after execution starts.

The two comparison groups above include 70 successful executions. Each visit had seven submissions, seven prompts and seven worker boots. Playback added zero boots, submissions or prompts. In a separate check holding the first input prompt open for 1.5 seconds at normal load, the second Run found a ready worker and completed in 55 ms.

### CPU controls and limitations

The preview computes host-wide CPU usage from the change in summed idle and total processor times (`os.cpus()`). The full window spans page setup through Watch. The repeat window starts after first output and includes pauses and playback. Normal means no artificial load. Normal repeat CPU ranged from 31.6% to 70% before and 44.1% to 45.7% after. The updated build can consume CPU during the pauses.

Sustained comparisons used three continuously busy threads and a fourth alternating computation and rest. Only visits with at least 90% measured repeat CPU qualify for that row. The baseline measured 99.2–99.3% and the updated build measured 92.1–99.3%. The difference in load can affect the comparison. At the matched 99.3% reading the paused medians were 1740 ms before and 855 ms after. No claim of consistent subsecond performance at saturation is warranted.

The CSV retains the intermediate load trials, the prompt checks, and a baseline retry that took 35,851 ms and outlasted the generator. The latter averaged 46.8% repeat CPU and used eight boots for seven submissions. A separate early diagnostic using continuous load on all processors saw a 26-second startup. That observation led to the cached boot delay signal. Early frame polling could be throttled to one update per second. All CSV runs used DOM mutation observation instead. The CSV records ready state and mode at each click in order. A 1 means a ready signal had arrived before that click. Modes b, n and r mean baseline, normal and reduced. Blank CPU fields were not captured.

### Behavior and reproduction

Dryrun runs user code once per explicit Run in an isolated, single-use interpreter. On eligible devices one clean standby can start in idle time after 120 ms of execution or input wait. Short programs can reuse the sandbox frame after the worker exits. A delayed UI timer, a cached boot over 800 ms, or a serious or critical browser CPU signal selects reduced mode. It defers new standby preparation until after execution, shortens standby lifetime from 25 to 10 seconds and reduces playback motion. The eight-second execution budget remains separate from message delivery and user input. Browsers without CPU observations use timing signals. The host CPU counters are only in the local test server.

1. Save the pre-change production directory, then build the updated app. Run `node tests/bench-compiler.mjs 4361 test-results/bench-pre-pool --pool` and `node tests/bench-compiler.mjs 4362 dist --pool` in separate terminals.
2. Open the printed URLs once each to prime caches, then revisit sequentially in the same browser. Use alternating order. Add `&prompt` to hold the first input for 1.5 seconds.
3. For a controlled high-load trial, run `node tests/bench-load.mjs --sustained` on the four-processor test machine. It stops automatically after 45 seconds. The default and `--heavy` variants leave rest intervals on every thread. Check the measured repeat CPU before comparing runs.

## Landing page preparation and playback

Compared the production build at `d1f9f6b` with the preload and playback changes on separate localhost origins. The built-in browser waited 6.5 seconds on the landing page, opened the compiler, ran the list program four times with input 5, then opened Visualize and Watch. Times below are in milliseconds from the corresponding click to the expected DOM update. The first two cached pairs ran the old build first. The third reversed the order.

| Build | Visit | Open to editor | Open to output | Run 2 | Run 3 | Run 4 | Visualize | Watch |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Previous | Fresh | 694 | 10860 | 449 | 316 | 335 | 334 | 317 |
| Updated | Fresh | 123 | 8040 | 3062 | 767 | 1153 | 98 | 41 |
| Previous | Cached 1 | 357 | 1095 | 548 | 469 | 432 | 334 | 322 |
| Updated | Cached 1 | 41 | 123 | 508 | 435 | 398 | 30 | 18 |
| Previous | Cached 2 | 234 | 912 | 501 | 450 | 364 | 336 | 322 |
| Updated | Cached 2 | 48 | 1564 | 4463 | 583 | 466 | 42 | 29 |
| Previous | Cached 3 | 253 | 906 | 464 | 1016 | 383 | 335 | 324 |
| Updated | Cached 3 | 29 | 118 | 483 | 417 | 399 | 32 | 16 |

The median cached time from opening the compiler to first output fell from 912 to 123 ms. This moves work into the preceding landing visit. Direct visits and immediate clicks have less opportunity to benefit. The host was low on free memory and the fresh tests and second cached pair were noisy. The nine cached repeat runs had medians of 464 and 466 ms respectively. There is no clear speedup for repeated execution.

The updated build began one worker before each normal click. Simulated Data Saver recorded zero runtime requests and zero worker starts before the click, then ran successfully. All nine visits recorded exactly four submissions, four workers and four prompts each. Playback used the existing results in every case. Both builds downloaded 6,116,134 bytes of Python response bodies on a fresh visit. The browser reported 1,800 transferred bytes per cached visit for the earlier build and 300 for the updated build. Each cached visit restored a 20,971,664-byte clean startup image. These measurements preceded the additional idle cleanup and queue reference release.

### Final verification after idle cleanup

Three more cached visits on the updated build gave the following times in milliseconds. The earlier measurements above are the paired comparison. These follow-up checks were run later on the same machine.

| Visit | Open to editor | Open to output | Run 2 | Run 3 | Run 4 | Visualize | Watch |
|---|---:|---:|---:|---:|---:|---:|---:|
| Cached 1 | 110 | 238 | 548 | 433 | 450 | 74 | 33 |
| Cached 2 | 36 | 127 | 584 | 482 | 417 | 33 | 15 |
| Cached 3 | 30 | 118 | 561 | 417 | 383 | 28 | 12 |
| Fresh with Data Saver | 322 | 2514 | 567 | 816 | 433 | 352 | 326 |

The final cached medians were 36 ms to mount the editor, 127 ms to see output, 450 ms per repeat execution, 33 ms for Visualize and 15 ms for Watch. All 16 executions returned the correct list and playback added no submissions, workers or prompts. The fresh Data Saver visit had zero Python requests before the click. The full Python library and runtime payload are unchanged.

To reproduce, run `node tests/bench-compiler.mjs 4333 dist --landing --explore` and open the printed URL in a visible tab. Repeat on the same origin for cache hits. Use a separate port and add `--save-data` to simulate Data Saver.

## Previous release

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
