# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: C++ developers deciding whether to adopt Sortrace. They reach the page from the README's "Live demo" link or from GitHub, and they want to see that the record and replay engine works and is worth adding to a project.

Secondary: people learning how sorting algorithms behave. They are welcome, but the page is not organized as a course.

## Product Purpose

The page at https://dmsudev.github.io/sortrace/ is a live demo of the Sortrace C++23 library. The library is compiled to WebAssembly, and the page runs its built-in algorithms in the browser. It demonstrates the library's central idea: a run is recorded once and can then be replayed forwards or backwards without running the algorithm again.

Success means:

- visitors go on to the GitHub repository (visits, stars, adoption);
- visitors notice they can scrub and step backwards through a run that was recorded only once;
- visitors understand how the algorithms differ, through Race mode and the operation counters.

## Positioning

The page runs the real library. Sorting and replay happen in C++ (`web/src/bindings.cpp` exposes `record()` and `Playback` through Embind), and JavaScript only steps the runs and draws them. Going backwards is therefore an exact replay of the recorded operations, and every algorithm's statistics are counted the same way.

## Operating Context

- Static site published to GitHub Pages by `.github/workflows/pages.yml`, built with `bash web/build.sh` (em++ or the pinned emscripten/emsdk Docker image) and tested with `bash web/test.sh` (Node tests of the bindings).
- Plain HTML, CSS and ES modules: `web/index.html`, `web/style.css`, `web/app.js`, `web/views.js`.
- Visitors use desktop browsers and phones.

## Capabilities and Constraints

- Algorithms: every entry of `include/sortrace/algorithms/registry.hpp`, with its name, complexity and description. The page reads the list from the library at run time, so a new algorithm shows up in the selector and in Race without a change here.
- Views: Bars, Heatmap, Circle. Controls: size (8 to 256), speed, shuffle, play, step back and forward, go to start, scrub, and a Race mode that runs every algorithm side by side.
- Keyboard: Space plays or pauses, Left and Right step, Home goes to the start. Autoplay is off when the visitor prefers reduced motion.
- Element states: comparing, swap or write, pivot or minimum (mark), in final place (settled). The slot state codes in `Run::states()` and `STATE` in `views.js` must match.
- Sorting and replay logic stays in C++. Anything new the page needs goes into the bindings and into `web/test/run.test.mjs`.
- The page must stay usable on phones.
- The page needs JavaScript and WebAssembly, and WebAssembly does not load from `file://`.

## Brand Commitments

- Name and wordmark "sortrace", set in lowercase monospace on the page.
- Logo: `docs/brand/sortrace-iso-light.svg` and `docs/brand/sortrace-iso-dark.svg`.
- The existing brand stays: the wordmark, the logo, and the state colours shared by the favicon, README imagery and page (teal for settled, orange for writes, violet for marks).
- Voice: plain and factual, with no em or en dashes (AGENTS.md).

## Evidence on Hand

- The live demo, the README, and the `docs/` guides with light and dark illustrations in `docs/images/`.
- The library is in beta. There are no testimonials, user counts or benchmarks, and none should be invented.

## Product Principles

1. Prove the engine. Everything on the page comes from the real recorded run.
2. Make reversibility obvious. Stepping and scrubbing backwards is the first feature a visitor should notice.
3. Compare fairly. Race mode and the counters show real differences in work done, counted the same way for every algorithm.
4. Lead to the library. A convinced visitor should easily find the source and the docs.

## Accessibility & Inclusion

No formal standard is set. Existing commitments: keyboard controls, labelled controls, and respect for reduced motion.
