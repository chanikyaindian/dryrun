# Dryrun upgrade

The library, Python editor, guided Watch player, Visualize workspace and Top Interview 150 study plan share the same navigation, colors and control states. The [user guide](../../README.md#using-dryrun) covers the available shortcuts and playback modes.

## What changed

| Friction | Change |
| --- | --- |
| A new visitor had to open an example to understand playback. | Step through a comparison or swap on the home page. Watch demo plays the full seven-value sort. The editable Bubble sort lesson keeps its shorter five-value array. |
| A long catalog made it hard to distinguish similar algorithms. | Each card shows a small diagram of its structure. Filter by topic, use keyboard search, or switch to a compact list. Returning restores the previous position. |
| It was easy to confuse an ordinary Python run with a recorded replay. | Run code shows the console, including elapsed time and input prompts. Watch explains events. Visualize shows individual lines and state. Watch last run reopens the previous trace without discarding edits. |
| Leaving an input prompt could leave a run waiting in a hidden console. | Navigation cancels the pending execution and stale responses are ignored. Reloading a custom replay with a saved draft returns to the editor so the user controls when to rerun it. |
| It took extra work to relate a diagram to its source. | Open the code excerpt in Watch to inspect the same step in context. Fibonacci starts with calls, Grid DP starts with the grid, and array charts adapt to panel size. |
| Returning to a study problem required finding it again. | Bookmark problems locally, filter by Saved and return to the last lesson button. Open loads the editable solution. The problem title links to LeetCode. |
| Playback code loaded on the library page and some hidden panels kept rendering. | Load players and trace analysis on demand, unmount inactive panels and batch animation layout reads for changed array elements. |

## Before and after

The library captures use the same 1366 × 820 viewport in the built-in browser.

![Original example library](before.jpg)

![Updated example library with an interactive preview](after.jpg)

[Python editor](editor.jpg) · [Watch](watch.jpg) · [Visualize](visualize.jpg) · [Interview study plan](interview.jpg) · [Mobile layout](mobile.jpg)

## Measurements

The baseline was commit `c0d25f6`. Sizes below use Vite's production gzip estimates for the entry assets linked in the HTML, including the new JSX runtime preload. Fonts, deferred chunks and the Python runtime are excluded. Most of the savings come from deferring player and analysis modules until a replay is requested.

| Initial assets | Before | After | Change |
| --- | ---: | ---: | ---: |
| JavaScript | 187.56 kB | 132.67 kB | −29.3% |
| CSS | 16.23 kB | 19.37 kB | +19.3% |
| Combined | 203.79 kB | 152.04 kB | −25.4% |

Python now batches output notifications, flushes the final value and stores a shared transcript with code-point offsets when the output is append-only. The reader checks the offsets and expanded size before displaying each step. The worker, sandbox policy, runtime verification and execution limits remain in place.

| Local workload | Median before | Median after | JSON bytes before → after | Output callbacks before → after |
| --- | ---: | ---: | ---: | ---: |
| Print 2,000 numbers, output only | 12.02 ms | 8.80 ms | — | 3,644 → 17 |
| Print 1,300 numbers, record a trace | 50.49 ms | 35.03 ms | 4,258,173 → 125,074 | 2,600 → 12 |
| Sum 1,800 integers, record about 3,600 steps | 45.74 ms | 46.04 ms | 386,468 → 386,468 | — |

Run `python -B tests/tracer_benchmark.py` from the repository root with the baseline commit available locally. The measurements used CPython 3.11.9, 17 runs per version and alternating order. Timings include the event loop and JSON serialization. Output limits apply to the 2,000-number case. Callback counts depend on timing. The arithmetic result was essentially flat.

A second 17-run batch reproduced the sizes and callback counts. Median times changed from 8.68 to 5.99 ms for output only and 52.55 to 36.23 ms for recorded output. Arithmetic went from 63.20 to 67.11 ms in that batch. The consistent gains were in output-heavy programs.

These measurements isolate the local tracer. They do not measure browser startup, Pyodide compilation, frame rates or end-to-end latency. First use of custom Python still depends on loading and initializing Pyodide.

## Validation

- The production TypeScript and Vite build passed. All 13 Python unit tests and both Node replay tests passed. The replay checks run the bundled interpreter over 18 examples and 150 lessons, check lesson outputs and walk the playback events. They also cover Unicode, malformed offsets and oversized transcript expansion.
- In the built-in browser, all 18 examples opened in Watch and reached the final step in Visualize. Additional checks covered search and navigation, bookmarks, dark mode, shortcuts, prediction, full screen, switching at the same step, input prompts, cancellation and retry, syntax diagnostics and 1,300 lines of Python output.
- Responsive checks used widths from 320 to 1,440 pixels, including tablet and phone layouts. These were viewport checks in one browser. Physical devices, other engines and assistive technology were not tested.
- The Playwright runner discovered 57 tests, including the new search and bookmark journeys. They were not launched because that runner starts a separate browser. Browser checks used only the built-in browser.
