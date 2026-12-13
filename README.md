# dryrun

dryrun replays Python data structure and algorithm snippets in the browser. Pick an example or paste your own code, then play, step, or drag the timeline to inspect changes.

## Run locally

Use Node.js 22.12 or newer and install the frontend dependencies.

    npm ci
    npm run dev

Open the URL printed by Vite. Run `npm run build` for a static site in `dist/` and `npm run preview` to check that build locally. A development or production server serves the worker and Python tracer over HTTP.

## Publishing

The build targets the root of https://dryrun.maaya.tech. Publish the entire `dist/` directory, including the generated directories for the compiler, interview catalog and examples. Serve directory indexes and keep the separate sandbox headers in `render.yaml`. Use the included 404 page for missing files. Set the canonical origin in `src/pages.ts` if the domain changes and update the matching release test.

Run `npm run check:launch` with Node.js and Python 3.11+ available to build the site and check the generated HTML, sitemap, social image, runner policy, navigation and replays. After publishing, verify the HTTPS headers, open a deep link directly, run a custom program and submit `https://dryrun.maaya.tech/sitemap.xml` in your verified search console.

## Using dryrun

- **Examples** opens the library. Try **Watch demo**, or open an example to edit it. Press **/** to search, **Enter** to open a single match and **Esc** to clear the search. Returning to the library restores filters and scroll position during the session.
- **Top Interview 150** lets you filter by topic or difficulty and bookmark problems. Select a title or **Open** to visit its permanent page at `/problems/<slug>/`. Each page includes editable Python, a solution walkthrough, complexity, expected output and a link to the original problem on LeetCode. Append `#inspect` to step through the code or `#watch` for guided playback.
- **Custom code** opens your local draft. **Run code** or **Ctrl+Enter** (**Cmd+Enter** on macOS) runs Python and shows console output. Type input when prompted. The console timer includes Python startup and excludes time waiting for your input. **Stop** cancels a run. Use **Watch last run** to return to a previous replay while keeping your edits.
- **Editor tools** include adjustable font size, Find and replace, copy and Python file download. Fold a block from the gutter or use Ctrl+Space for suggestions, including snippets for enumerate, range and two pointers.
- **Automatic visualization** uses the recorded run to prioritize collections you read, change, print or return. It can pair an input with its result and track simple loops, including repeated values. Visualize opens on the first useful state for these runs. Drag back to step zero to inspect setup, or use **Choose what to visualize** to pick variables yourself.
- **Watch** records a guided replay of comparisons, swaps, calls and other events. Use **Predict next** when available to make a prediction, then check the recorded outcome. Open the source line to inspect that moment in **Visualize**.
- **Visualize** highlights the line responsible for the current step. Choose **Step explanation** to read what happened. **Variables** opens the inspector with values, call frames and output. Switching between Watch and Visualize keeps your position. Exit full screen with **Esc**.
- Drag the desktop divider or focus it and use the arrow keys. On small screens, switch between **Code**, **Canvas** and **State**.
- Select a variable to find its diagram. Reorder cards with the grip or move buttons. Pan by dragging or using the arrow keys on a focused diagram. Use **+**, **−** and **Fit** to adjust the view.
- Outside the editor and controls, use the arrow keys to step and Space to play or pause. Press **?** for shortcuts. The browser saves your draft, bookmarks, library layout and display preferences locally.

## Execution and playback

- Custom code runs on CPython 3.13.2 via Pyodide 0.29.5 in a Web Worker. Examples use the bundled Python-subset interpreter while Pyodide starts or if it is unavailable.
- Async snippets can use top-level `await main()` on the worker's event loop. A nested `asyncio.run()` call raises a runtime error.
- The tracer records executed lines, scopes, object snapshots, output, function calls and returns, and exceptions. Scrubbing replays snapshots. Syntax and compilation errors identify the offending line and column.
- Pattern suggestions combine AST signals, source names, and observed changes. The stage uses object shapes and role hints to choose its visualizations.

## Security and limits

Custom snippets run in a fresh worker inside an opaque-origin iframe. The runner’s Content Security Policy denies network access. The static build serves the pinned [Pyodide 0.29.5 runtime](https://github.com/pyodide/pyodide/tree/0.29.5) alongside Dryrun. The app fetches the runtime without credentials and verifies its SHA-256 hashes before passing it into the runner. The runner receives the snippet over a private message channel, and the app validates the trace before rendering it. Drafts are saved in the browser's local storage.

Run code records a replay while the recording cost stays within 150 ms and 4,000 steps. Visualize and Watch reuse the latest matching trace. If recording reaches its budget, the console program still finishes and a later visualization retraces with the same input. A new Run always starts a fresh worker. Only clean startup assets and a pre-execution Python image can be cached across visits. Input and traces stay in memory.

The tracer allowlists common standard-library modules and restricts file access, interactive input, and dynamic execution builtins. Browser isolation enforces the runner’s privileges separately from those Python restrictions. The runtime heap is capped at 256 MiB, a run at eight seconds, and a trace at 4,000 recorded steps plus its final snapshot. The app also bounds source and trace payload sizes. Examples can still use the bundled interpreter when the Python download is unavailable.

Vite dev and preview serve security headers. The Render Blueprint in `render.yaml` configures the production headers, including HSTS for HTTPS. The static build includes CSP in both HTML documents, and hosts serving `dist/` should add the response-only protections separately. Serve the app document with `Content-Security-Policy: frame-ancestors 'none'` and `X-Frame-Options: DENY`. Serve `python-runner.html` with `Content-Security-Policy: frame-ancestors 'self'; sandbox allow-scripts` and `X-Frame-Options: SAMEORIGIN` so Dryrun can embed its own runner. Apply `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and the permissions policy in `vite.config.ts` on both routes. If you edit the inline runner broker, update its CSP SHA-256 hash to match the exact script.

## Project layout

| Path | Role |
| --- | --- |
| `src/` | React workspace, Watch scenes and event selection, CodeMirror editor, and playback state |
| `py/tracer.py` | CPython tracing, snapshot encoding, and AST signals |
| `js/engine/` | Worker lifecycle and example fallback interpreter |
| `js/detect/` | Pattern scoring and evidence |
| `js/views/` | Trace renderers and visualization interactions |

## Tests

    python -B -m unittest discover -s py -v
    node --test tests/replay.check.mjs tests/custom-visuals.check.mjs
    npx playwright install chromium
    npm test

Set `PLAYWRIGHT_CHANNEL=chrome` to use an installed Chrome browser. Set `DRYRUN_PREVIEW=1` after building to test the production bundle. Python browser tests load the runtime from the local test server.
