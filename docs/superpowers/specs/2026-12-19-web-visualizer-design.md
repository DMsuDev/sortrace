# Sortrace web visualizer: design

Status: approved in conversation on 2026-12-19 (layout and look). Not yet planned.

## Intent

A public page on GitHub Pages where anyone can watch Sortrace sort, with no install. A visitor arrives from the README, and within a few seconds sees an algorithm running, can change the view and the settings, and can drag the run backwards. The page is the library's public demo, so it runs the real library compiled to WebAssembly, and the JavaScript only draws.

The player under the view lets a visitor drag a run backwards, which most sorting visualizers cannot do.

## Goals

- Two modes. Single: one algorithm, drawn large. Race: all 8 built-in algorithms on the same data, side by side.
- Three views, switchable at any time in both modes: bars, heatmap and circle.
- Settings in one bar above the view: algorithm (single mode only), view, size, speed, Shuffle, Play/Pause and a Race/Single toggle.
- Player under the view in single mode: go to start, step back, play/pause, step forward, a scrubber that can be dragged to any position, and a position counter (`610 / 1,204`).
- Live counters: comparisons and swaps/writes up to the current position. In race mode each card shows its own counters and a rank once it finishes. The winner gets a violet outline.
- Legend: comparing (red), swap or write (orange), pivot or minimum (violet), in final place (teal). Values not in any of these states use the neutral idle colour.
- Algorithm line under the single view: name, average complexity and description, from the library's registry.
- Text in English, with no special characters in the UI: no emoji and no Unicode symbols for icons or arrows. Icons are inline SVG with an `aria-label`. The registry's `O(n²)` is shown as `O(n<sup>2</sup>)`.

## Look

The approved mockup (A layout with C's player) is the reference. Colours come from the Sortrace logo:

| Role        | Colour    |
| :---------- | :-------- |
| Ink / text  | `#1b222e` |
| Muted text  | `#5b6478` |
| Lines       | `#d5d9e5` |
| Page        | `#f4f5f9` |
| Cards       | `#ffffff` |
| Brand       | `#59639a` |
| Settled     | `#22c3b0` |
| Swap/write  | `#fb8c3c` |
| Mark        | `#885ef6` |
| Compare     | `#e5484d` |
| Idle bar    | `#b9bfd0` |

- Bars: one rounded bar per value, height proportional to the value. A small gap between bars while there are 128 values or fewer, none above.
- Heatmap: a grid of cells coloured cold to hot by value (blue for small, through green, to orange for large). Cells sit tight together, with at most a 1 px gap and a 2 px radius (feedback on the mockup: "más juntos"). Comparing, swapping and marked cells get a 2 to 3 px outline in their state colour. Settled cells are not outlined.
- Circle: a ring of wedges, one per value, coloured by value like the heatmap, so a sorted run becomes a smooth colour wheel. A wedge in an active state is drawn in its state colour and pushed out a few pixels.
- System font for text, monospace for numbers and the wordmark. No web fonts or other external requests.
- Light theme as in the mockup. A dark theme follows `prefers-color-scheme`, using the dark palette of the docs images (page `#0c1017`). Builder's choice of exact dark tones.
- Responsive: the settings bar wraps on narrow screens, and the race grid goes from 4 columns to 2, then 1.

## Behaviour

- On load: Quick Sort, bars view, 96 values, shuffled, and it starts playing once. (Builder's call on the seed.)
- Size: 8 to 256 values, as in the mockup. Changing it reshuffles and re-records.
- Shuffle: a new random permutation of 1..N, then re-record. Single mode and race always share the same data.
- Speed: a 1 to 100 slider mapped exponentially to steps per second (about 8 at 1, several thousand at 100). Time-based on `requestAnimationFrame`, so the speed does not depend on the monitor's refresh rate.
- Changing algorithm, size or data pauses and re-records. Changing the view never touches the run; it only redraws.
- Play at the end restarts from the beginning.
- Scrubbing, stepping and "go to start" pause playback.
- Race: every frame, each card advances the same number of operations, so the order in which they finish is the order of their operation counts. Ranks appear as each one finishes. The race player has only Play/Pause; there is no scrubber in race mode.
- Keyboard: Space toggles play, Left/Right step, Home goes to the start.

## How it is built

Chosen approach: the real library compiled to WebAssembly with Emscripten, with plain HTML, CSS and JavaScript, no framework and no npm.

Approaches considered:

1. WebAssembly (chosen). The page runs `record()` and `Playback` from `include/`. It shows the library itself and duplicates no logic. It costs an Emscripten build step, which runs in Docker both locally and in CI.
2. Rewrite the algorithms in JavaScript. Simplest to build, but the page would no longer show Sortrace, and every algorithm would exist twice.
3. Pre-recorded JSON from C++. No WebAssembly, but size and shuffle would be limited to whatever was generated ahead of time.

### Parts

- `web/src/bindings.cpp`: Embind bindings. A `Run` class owns one shared `Recording<int>` and one `Playback<int>`. It offers:
  - the registry (name, complexity, description) for the algorithm list;
  - `load(algorithmIndex, data)`, which records with `recordShared` and loads the playback;
  - `forward(n)`, `backward(n)` and `seek(index)`, returning the new position;
  - `position()` and `total()`;
  - live counters up to the current position, from prefix sums built once at load;
  - a per-slot state buffer (idle, settled, compare, swap/write, mark) filled from `getCurrentOperation()`, `getMarks()` and `isSettled()`, read by JavaScript as a typed-array view of wasm memory, together with the data itself.
  The colour rules stay in one place (C++), and every view reads the same states.
- `web/index.html`, `web/style.css`, `web/app.js`: the page, the three canvas renderers, the controls and the race.
- `web/build.sh`: one `em++` call that builds `web/dist/sortrace.js` and `sortrace.wasm` with `-std=c++23 -O2`, the same strict warnings as the rest of the repo (`-Wall -Wextra -Wpedantic -Wconversion -Wsign-conversion -Werror`), `-fexceptions` (the library throws on a broken algorithm), Embind, and ES module output. Locally it runs through the `emscripten/emsdk` Docker image.
- `web/test/bindings.test.mjs`: run with `node --test` against the built module.
- `.github/workflows/pages.yml`: on pushes to `main` that touch `web/**` or `include/**`, builds with the same Docker image, runs the Node test, then publishes `web/` with `upload-pages-artifact` and `deploy-pages`. Actions are pinned by commit SHA, as in the existing workflows.
- `README.md`: a link to the live page. The URL is `https://dmsudev.github.io/sortrace/`.

Checked before planning: with the `emscripten/emsdk:7.0.5` image, the library builds under the strict warnings above plus `-fexceptions`. In Node, all 8 algorithms sort 256 shuffled values and step back to the exact input. The plain `-O2` wasm without bindings is about 390 KB. Pin that image tag in `build.sh` and in CI.

Designer's calls, open to change:

- `web/dist/` is build output: it goes in `.gitignore` and is never committed. CI builds it.
- Pages publishes only what the browser needs (`index.html`, `style.css`, `app.js` and `dist/`), copied into a staging folder. Sources, tests and `build.sh` stay out of the site.
- On pull requests that touch `web/**` or `include/**`, `pages.yml` builds and runs the Node test but does not deploy.
- To try it locally, run `bash web/build.sh --serve`. It builds, then serves `web/` on `http://localhost:8000/`, because browsers do not load wasm from `file://`.

## Tests

- Node test (CI): for every algorithm on shuffled data, forward to the end gives sorted data, backward to the start gives the input again, the final counters equal the recording's statistics, and every state in the slot buffer is a valid value.
- C++: the existing suite and the strict build must keep passing. The bindings do not change `include/`.
- Browser check (manual, before hand-off): with Playwright, all three views in both modes, scrubbing to the end and back, a full race, and no console errors.

## Non-goals

- Timsort or any algorithm the library does not have.
- Input shapes (nearly sorted, reversed, few unique), descending order and custom data entry. The library supports them, so they could come later.
- Sound, export and sharing links.

## Anti-goals

- Sorting or replay logic in JavaScript. If the page needs something the library does not offer, it goes into the bindings, not into `app.js`.
- Emoji or Unicode symbols in the UI.
- A JavaScript toolchain (npm, bundlers, frameworks).
- Changes to the public headers in `include/` for the sake of the page.

## Constraints

- Static hosting on GitHub Pages. The owner enables Pages with "GitHub Actions" as the source.
- No commits or pushes by the builder. Every change stays in the working tree for review.
- Code and Markdown follow `AGENTS.md`: strict warnings, no em or en dashes in prose, humanizer on edited Markdown.

## Left to the builder

- The exact speed curve, the dark palette, the default seed, the canvas sizes and pixel-ratio handling.
- Whether the bindings use one wasm module instance per run or one shared instance (one shared instance is expected).
- How the race spreads steps across frames, as long as all cards get the same number per frame.
