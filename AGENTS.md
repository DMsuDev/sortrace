# AGENTS.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Sortrace is a header-only C++23 library that records a sorting algorithm once as a list of operations and replays it forwards or backwards. It needs CMake 3.23+ and GCC 13, Clang 19 or MSVC 19.36 or newer. It is in beta.

## Commands

```bash
# Configure as CI does: warnings are errors
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DSORTRACE_STRICT_WARNINGS=ON
cmake --build build --config Release --parallel
ctest --test-dir build -C Release --output-on-failure -j 8

# One test or group: CTest regex, or a GoogleTest filter on the binary
ctest --test-dir build -C Release -R "Session\."
./build/bin/sortrace_tests --gtest_filter='*QuickSort*'
```

With a multi-config generator (Visual Studio) the binaries are in `build/bin/Release/`. GoogleTest is taken from the system, or fetched at configure time. No linter or formatter is configured.

`build/bin/sortrace_cli` is the interactive demo (`tour`, `help`). The single-idea examples are in `build/bin/basic/`.

CI (GCC 13 and Clang 19 on Ubuntu, MSVC on Windows) also runs every basic example except `playback_animate`, so a change that breaks an example fails the build. Code must compile cleanly on all three compilers under `-Wconversion -Wsign-conversion` and `/W4`.

## Web visualizer

`web/` is the page that `.github/workflows/pages.yml` publishes to GitHub Pages. `web/src/bindings.cpp` exposes `record()` and `Playback` to JavaScript through Embind, and `app.js` and `views.js` only step the runs and draw them. Sorting and replay logic never moves into JavaScript: if the page needs something new, add it to the bindings and to `web/test/run.test.mjs`. The slot state codes in `Run::states()` and `STATE` in `views.js` must match.

```bash
bash web/build.sh                  # web/dist/, with em++ or the pinned emscripten/emsdk Docker image
bash web/test.sh                   # Node tests of the bindings, in the same image
bash web/build.sh --serve          # build, then serve on http://localhost:8000 (wasm does not load from file://)
```

## Architecture

Computing a sort and showing it are separate. The algorithm never runs during playback.

1. An **algorithm** (`algorithms/builtin/`) derives from `GeneratorSort<T>` and is a coroutine that only describes what it wants: `co_yield Step<T>::swap(i, j)`.
2. **`GeneratorSort`** bounds-checks each step and applies it through the **`Recorder`**, which edits the buffer, counts statistics and returns an `Operation`. It emits the final `Sorted` itself.
3. Operations, initial data and statistics form a **`Recording<T>`**, a passive value shared as `shared_ptr<const Recording<T>>`.
4. **`Playback<T>`** replays it over its own copy of the data. It validates every index once in `load()`, so stepping does no checks.

There are two ways to execute: `record()` runs to completion and throws on failure; `Session<T>` computes in time slices for UI loops and returns `std::expected`. `include/sortrace/sortrace.hpp` is the umbrella header, so a new public header goes there too.

The library has no globals for run state, never renders, and logs only through a `LogSink` the caller sets. Expected failures are `std::expected` values.

## Rules that replay depends on

- An algorithm changes `m_Data` only through yielded steps. A direct write makes replay wrong.
- Yield `compare` (or `compareAux` for `m_Aux`) before each comparison that drives a decision, or statistics undercount. Compare with `this->less(a, b)`, not `<`, to respect the caller's comparator.
- Do not recurse across `co_yield`; use an explicit stack, as `quick_sort.hpp` does.
- Clear marks when they stop applying; nothing clears them at the end. A mark follows its element through swaps and stays at its index on overwrite.
- A new or changed operation type has to agree across `Recorder`, `Playback` (forward, backward, `isValid`, settled timeline) and the statistics table in `docs/ARCHITECTURE.md`.

## Adding an algorithm

Write the header in `algorithms/builtin/`, add the enumerator before `Count` in `registry.hpp` with a matching `kAlgorithms` entry in the same order, then add the include and `case` in `factory.hpp`. The parameterized tests in `tests/algorithms_test.cpp` then cover it automatically. `parseAlgorithm()` assumes every name ends in "Sort". The full walkthrough is in `docs/EXTENDING.md`.

`tests/` and `examples/basic/` are globbed by CMake, so new `.cpp` files there need no build changes.

## Documentation

The guides in `docs/` (install, architecture, extending), the manual in `docs/guide/` and `README.md` describe behaviour in detail, including code snippets and tables. Update them when public behaviour changes. Images come in `-light` and `-dark` pairs selected with `<picture>`; change both.

- **Punctuation:** Avoid em dashes (`—`) and en dashes (`–`) in prose. Use commas, parentheses, or split complex sentences with periods for better readability.
- **Code & Technical Integrity:** Never alter C++ code blocks, identifiers, inline HTML layouts, or Doxygen tags (`@brief`, `@param`, `@return`, etc.) when editing prose, unless explicitly requested or required to fix a discrepancy with the actual codebase.

## Workflow and skills (mandatory)

Every code or documentation task in this repository goes through these phases.

1. **Plan.** For open-ended improvements or architectural changes, start with `superpowers:brainstorming` and agree on the approach. Before changing any C++ source or header, break the work into small, verifiable steps with `superpowers:writing-plans`, and wait for the plan to be approved before writing code.
2. **Implement.** Refactor internal code in `include/` or `src/` with `ponytail` in `lite` mode. Use `superpowers:test-driven-development` for new behaviour and `superpowers:systematic-debugging` when something fails. Keep public signatures, template parameters and return types as they are, along with `std::expected` error checks, edge-case guards and comments that explain why a choice was made. Ask before removing a public symbol that looks unused.
3. **Document.** Run `humanizer:humanizer` on every Markdown file (`README.md`, `docs/`) or Doxygen comment you edit, and follow the rules in [Documentation](#documentation).
4. **Verify.** Before calling a code task done, run `superpowers:verification-before-completion`: build with `-DSORTRACE_STRICT_WARNINGS=ON`, run the full test suite (see [Commands](#commands)) and show the real output.
5. **Git.** Never run `git commit` or `git push` unless the user asks for it. Leave every change in the working tree for manual review. When the user asks for a commit, first send it for review: the files it includes and the full message in [Conventional Commits](https://www.conventionalcommits.org/) form, with a short body whose paragraphs are not hard-wrapped (one line each). Commit only after the user approves that message.
