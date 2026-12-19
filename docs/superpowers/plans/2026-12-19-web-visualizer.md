# Sortrace Web Visualizer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A static GitHub Pages site where visitors watch the real Sortrace library sort, in bars, heatmap or circle view, one algorithm at a time or all 8 racing, with a player that can drag a run backwards.

**Architecture:** `web/src/bindings.cpp` wraps `record()` and `Playback<int>` in an Embind class `Run`, compiled by Emscripten (Docker image `emscripten/emsdk:7.0.5`) into an ES module. Plain JavaScript reads each run's values and per-slot states as typed-array views of wasm memory and draws them on `<canvas>`. A Pages workflow builds, tests and publishes.

**Tech Stack:** C++23, Emscripten 7.0.5 with Embind, plain HTML/CSS/ES modules, Node's built-in test runner, GitHub Actions Pages.

**Spec:** `docs/superpowers/specs/2026-12-19-web-visualizer-design.md`

## Global Constraints

- No changes to `include/`. Anything the page needs that the library lacks goes into `web/src/bindings.cpp`.
- No sorting or replay logic in JavaScript, no npm, no bundler, no framework, no external requests (fonts, CDNs).
- UI text in English. No emoji and no Unicode symbols in the UI; icons are inline SVG with `aria-label`. `O(n²)` from the registry is rendered as `O(n<sup>2</sup>)`.
- Compiler flags: `-std=c++23 -O2 -fexceptions -Wall -Wextra -Wpedantic -Wconversion -Wsign-conversion -Werror`.
- Emscripten image tag `emscripten/emsdk:7.0.5` in `web/build.sh` and in CI.
- Size 8 to 256 values (data is a permutation of 1..N). Defaults on load: Quick Sort, bars, 96 values, playing.
- Palette (exact): ink `#1b222e`, muted `#5b6478`, lines `#d5d9e5`, page `#f4f5f9`, cards `#ffffff`, brand `#59639a`, settled `#22c3b0`, swap/write `#fb8c3c`, mark `#885ef6`, compare `#e5484d`, idle `#b9bfd0`. Dark page `#0c1017`.
- Heatmap cells: at most 1 px gap, 2 px corner radius.
- `web/dist/` is build output, ignored by git.
- No `git commit` or `git push` (AGENTS.md). Every task ends with changes left in the working tree.
- Markdown edits go through `humanizer:humanizer`; no em or en dashes in prose.

## Review Focus

1. Wasm memory grows when a big run loads, which detaches typed-array views taken earlier. JS must take fresh views every frame; Task 1 tests that an older run still reads correctly after a larger one loads.
2. Seeking past either end, or stepping at the start or the end, must clamp and never throw. Tested in Task 1.
3. An algorithm index from JS outside 0..7, or an empty array, must make `load()` return `false` and leave the run usable. Tested in Task 1.
4. Changing size, algorithm or data while playing must pause, re-record and redraw with no stale highlight from the old run. Checked in the browser in Task 3.
5. A tab left in the background returns with a huge frame delta. The loop caps `dt` at 0.1 s so playback does not leap to the end. Checked in Task 3.

---

## File Structure

- `web/src/bindings.cpp`: the `Run` class and `algorithms()`; the only C++ added.
- `web/build.sh`: builds `web/dist/sortrace.js` and `web/dist/sortrace.wasm`; runs `em++` directly if present, otherwise inside the Docker image.
- `web/test/run.test.mjs`: Node tests of the bindings.
- `web/index.html`, `web/style.css`: page structure, palette, themes, layout.
- `web/views.js`: the three pure drawing functions.
- `web/app.js`: module loading, controls, player, animation loop, race.
- `.github/workflows/pages.yml`: build, test, publish.
- Modify: `.gitignore`, `README.md`, `AGENTS.md`.

---

### Task 1: Bindings and their Node test

**Files:**

- Create: `web/src/bindings.cpp`, `web/build.sh`, `web/test/run.test.mjs`
- Modify: `.gitignore` (add `web/dist/`)

**Interfaces:**

- Produces (JS, from `import createSortrace from '../dist/sortrace.js'`, `const m = await createSortrace()`):
  - `m.algorithms()` returns an array of `{ name: string, complexity: string, description: string }` in `AlgorithmType` order (8 entries).
  - `new m.Run()`; methods:
    - `load(algorithm: number, values: Int32Array): boolean`: records with `recordShared<int>(type, values)` and loads a `Playback<int>`. Returns `false` for an index outside `[0, kAlgorithms.size())`, empty values, a thrown exception or a `PlaybackError`; the previous run stays loaded in that case.
    - `forward(n: number): number`, `backward(n: number): number`, `seek(index: number): number`: return the new position, clamped to `[0, total()]`.
    - `position(): number`, `total(): number`, `size(): number`, `finished(): boolean` (position equals total).
    - `comparisons(): number`, `moves(): number`: how many `Compare` operations, and how many `Swap` plus `Overwrite` operations, have been applied so far (prefix sums built in `load`). `moves` is not `Statistics::writes`, which counts a swap twice.
    - `data(): Int32Array`: view of `Playback::getData()`.
    - `states(): Uint8Array`: refreshes and returns a view of one byte per slot. Codes: `0` idle, `1` settled (`isSettled`), `2` compare, `3` write (swap or overwrite), `4` mark. Priority mark > compare/write > settled > idle. Compare and write come from `getCurrentOperation()` (the next operation), using `indexA` and `indexB` when they are `>= 0`.
    - `delete()`: Embind's destructor.

- [ ] **Step 1: Write `web/build.sh` and an empty `bindings.cpp` that registers `Run` with no methods; build once.**
  `build.sh` runs `em++` with the Global Constraints flags plus `-I include -lembind -sMODULARIZE -sEXPORT_ES6 -sEXPORT_NAME=createSortrace -sALLOW_MEMORY_GROWTH -sENVIRONMENT=web,node -o web/dist/sortrace.js`, from the repo root. Without `em++` on `PATH` it re-runs itself in `docker run --rm -v "$PWD:/src" -w /src emscripten/emsdk:7.0.5`, with `MSYS_NO_PATHCONV=1` so Git Bash on Windows keeps the paths.
  Run: `bash web/build.sh` Expected: exit 0, `web/dist/sortrace.js` and `.wasm` exist.

- [ ] **Step 2: Write the failing tests in `web/test/run.test.mjs`** (`node:test`, `node:assert/strict`). Shuffled input is a fixed permutation of 1..N from a seeded JS shuffle (test data only).
  - `every algorithm sorts and steps back to the input`: for each of the 8 indices with N = 96, `load` returns `true`; `seek(total())` gives `data()` equal to `[1..96]`; `seek(0)` gives the input; `finished()` is true only at the end.
  - `counters follow the position`: Bubble Sort on `[2,1]` ends with `comparisons() === 1` and `moves() === 1`; Selection Sort on `[3,1,2]` ends with `comparisons() === 3` and `moves() === 2`; after `seek(0)` both are 0.
  - `states are valid codes and settle at the end`: at every 50th position every byte is in 0..4; at `total()` every byte is `1`.
  - `the next compare is highlighted`: Bubble Sort on `[2,1]` at position 0 has `states()` equal to `[2,2]`.
  - `a mark is reported`: Selection Sort on `[3,1,2]` after `forward(1)` (its first `MarkSet`) has state `4` at slot 0.
  - `position clamps at both ends` (Review Focus 2): `backward(5)` at 0 returns 0; `seek(-3)` returns 0; `seek(total() + 10)` returns `total()`; `forward(1)` at the end returns `total()`.
  - `bad input is refused and the old run survives` (Review Focus 3): after a good load, `load(8, ...)`, `load(-1, ...)` and `load(0, new Int32Array())` return `false`, and `total()` is unchanged.
  - `views survive memory growth` (Review Focus 1): load run A (Quick Sort, N = 8), then run B (Bubble Sort, N = 256); a fresh `A.data()` still equals A's input.
  - `algorithms() lists the registry`: 8 entries, first name `Bubble Sort`, every complexity starts with `O(`.

- [ ] **Step 3: Run the tests and watch them fail.**
  Run: `bash web/build.sh && docker run --rm -v "$PWD:/src" -w /src emscripten/emsdk:7.0.5 node --test web/test/` (prefix `MSYS_NO_PATHCONV=1` on Windows). Expected: FAIL, `run.load is not a function` or similar.

- [ ] **Step 4: Implement `Run` and `algorithms()` in `web/src/bindings.cpp`.**
  Input conversion with `emscripten::convertJSArrayToNumberVector<int>`. Views with `emscripten::val(emscripten::typed_memory_view(size, ptr))`. `seek` steps with `stepForward()` and `stepBackward()`. A `try { ... } catch (...)` around recording in `load` returns `false`.

- [ ] **Step 5: Build and run the tests.** Same command as Step 3. Expected: all tests pass, and the build prints no warnings.

- [ ] **Step 6: Leave the changes in the working tree** (no commit).

### Task 2: The page, single mode, bars view and player

**Files:**

- Create: `web/index.html`, `web/style.css`, `web/views.js`, `web/app.js`

**Interfaces:**

- Consumes: Task 1's `createSortrace`, `algorithms()` and `Run`.
- Produces (`web/views.js`, used by Task 3 and Task 4):
  - `export const STATE = { idle: 0, settled: 1, compare: 2, write: 3, mark: 4 }`
  - `export function drawBars(ctx, width, height, values, states, colors)`, where `values` is `Int32Array`, `states` is `Uint8Array`, and `colors` is `{ idle, settled, compare, write, mark }` read from CSS custom properties.
  - `export function fitCanvas(canvas)`: sizes the backing store to `clientWidth * devicePixelRatio`, sets the transform, returns the 2D context plus CSS `width` and `height`.
- Produces (`web/app.js`): `readColors()`, `stepsPerSecond(speed)` = `8 * 1.075 ** (speed - 1)`, a shared `shuffle(n)` returning `Int32Array` of 1..n in random order.

- [ ] **Step 1: Build the page structure** in `index.html`. The settings bar has: algorithm `<select>`, a three-button view segment (`Bars`, `Heatmap`, `Circle`), `Size` range (8 to 256, value 96) with its number, `Speed` range (1 to 100) with its number, `Shuffle`, `Play`/`Pause`, `Race`/`Single`. Below it: the stage `<canvas aria-label>`. Then the player: start, step back, play, step forward (SVG icons, `aria-label`s), a range scrubber and the `position / total` counter. Then the algorithm line, the legend and the counters. Text exactly as in the spec, no special characters.
- [ ] **Step 2: Style it** in `style.css` with the Global Constraints palette as custom properties, a dark set under `@media (prefers-color-scheme: dark)`, system font and monospace for numbers, and a settings bar that wraps on narrow screens.
- [ ] **Step 3: Implement `drawBars`**: rounded bars, height `value / n` of the canvas, a gap only while `n <= 128`.
- [ ] **Step 4: Implement single mode in `app.js`.** On load, Quick Sort, 96 values, playing. A `requestAnimationFrame` loop adds `stepsPerSecond * min(dt, 0.1)` to an accumulator and calls `run.forward(whole steps)` (Review Focus 5). Every frame takes fresh `data()` and `states()` views (Review Focus 1). Changing algorithm, size or Shuffle pauses, reloads and redraws (Review Focus 4). Scrub, step and start pause. Play at the end seeks to 0 first. Keyboard: Space, Left, Right, Home. The algorithm line uses `algorithms()`, with `²` replaced by `<sup>2</sup>`. Counters show `comparisons()` and `moves()` with thousands separators.
- [ ] **Step 5: Check it in the browser.** Run `bash web/build.sh` and `python -m http.server -d web 8000`, then open it with Playwright. Expected: bars animate on load; dragging the scrubber to 0 restores the shuffled bars; changing size while playing pauses and shows the new data with no red or orange left over; there are no console errors; a forced `dt` of 5 s advances at most `0.1 * stepsPerSecond` steps.
- [ ] **Step 6: Leave the changes in the working tree.**

### Task 3: Heatmap and circle views

**Files:**

- Modify: `web/views.js`, `web/app.js`

**Interfaces:**

- Produces: `drawHeatmap(ctx, width, height, values, states, colors)` and `drawCircle(...)` with the same signature as `drawBars`; `heat(t)` maps `t` in `[0, 1]` to a cold-to-hot colour (blue, green, orange), shared by both.

- [ ] **Step 1: Implement `drawHeatmap`.** `cols = ceil(sqrt(n * width / height))`, cells with a 1 px gap and a 2 px radius, filled with `heat(value / n)`. Compare, write and mark slots get a 2 to 3 px stroke in their state colour; settled slots get none.
- [ ] **Step 2: Implement `drawCircle`.** A ring of `n` wedges between radius `0.32 R` and `R`, filled with `heat(value / n)`. An active wedge takes its state colour and an outer radius of `R + 6`.
- [ ] **Step 3: Wire the view segment** so switching only changes the draw function and redraws without touching the run.
- [ ] **Step 4: Check it in the browser.** Expected: at the end of a run the heatmap reads cold to hot left to right, top to bottom, and the circle is a smooth colour wheel. Switching view mid-run keeps the position. No console errors.
- [ ] **Step 5: Leave the changes in the working tree.**

### Task 4: Race mode

**Files:**

- Modify: `web/index.html`, `web/style.css`, `web/app.js`

**Interfaces:**

- Consumes: `Run`, `algorithms()`, the three draw functions, `shuffle`.

- [ ] **Step 1: Build the race grid.** 8 cards (4 columns, then 2 below 900 px, then 1 below 560 px), each with the algorithm name, a rank badge (`Sorting...` until it finishes, then `#1` to `#8`), a canvas and its counters. One `Run` per card, all loaded with the same data as single mode.
- [ ] **Step 2: Drive the race.** Each frame every unfinished card gets the same `forward(n)`. Ranks follow finishing order; ties go to the lower `total()`. The first card gets the violet outline. The algorithm select is disabled and the player is hidden in race mode. Play when all have finished restarts them all from 0. Leaving race mode deletes the race `Run`s (`delete()`).
- [ ] **Step 3: Check it in the browser.** Expected on 96 shuffled values: Quick, Merge, Heap and Shell finish before the four O(n²) algorithms. The view segment works in race mode. Toggling back to single mode keeps that run's position. No console errors.
- [ ] **Step 4: Leave the changes in the working tree.**

### Task 5: Publishing and docs

**Files:**

- Create: `.github/workflows/pages.yml`
- Modify: `README.md`, `AGENTS.md`

- [ ] **Step 1: Write `pages.yml`.** Triggers: push to `main` and pull requests with paths `web/**`, `include/**` and `.github/workflows/pages.yml`, plus `workflow_dispatch`. Build job: checkout; `bash web/build.sh` (Docker is available on `ubuntu-24.04`); `node --test web/test/` inside the same image; copy `index.html`, `style.css`, `views.js`, `app.js` and `dist/` into `_site/`; `actions/upload-pages-artifact`. Deploy job: only on push to `main`; `permissions: pages: write, id-token: write`; `environment: github-pages`; `actions/deploy-pages`. Pin every action by commit SHA with the tag in a comment, as `ci.yml` does (look the SHAs up with `gh api repos/actions/<name>/git/ref/tags/<tag>`).
- [ ] **Step 2: Check the workflow.** Run `uvx --with pyyaml python -c "import yaml; yaml.safe_load(open('.github/workflows/pages.yml'))"` and run the build job's commands locally through Docker. Expected: valid YAML; `_site/` holds exactly the five entries.
- [ ] **Step 3: Docs.** In `README.md`, add a `Live demo` link (`https://dmsudev.github.io/sortrace/`) to the top navigation and one sentence in Examples. In `AGENTS.md`, add a short `Web` paragraph: build with `bash web/build.sh`, test with `node --test web/test/`, serve `web/` over HTTP, and the rule that sorting logic never moves into JS. Run `humanizer:humanizer` on both edits; no em or en dashes.
- [ ] **Step 4: Leave the changes in the working tree.**

### Task 6: Final verification

- [ ] **Step 1:** Run `superpowers:verification-before-completion`: the strict C++ build and full `ctest` (AGENTS.md Commands), `bash web/build.sh` with no warnings, and the Node tests. Expected: all green, real output shown.
- [ ] **Step 2:** Browser pass with Playwright over all three views in both modes, the scrubber to the end and back, a full race, a 375 px wide viewport and dark mode. Expected: no console errors and no layout overflow.
- [ ] **Step 3:** `git status` shows only the files listed in this plan, plus the earlier audit changes; nothing is committed.
