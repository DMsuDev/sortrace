<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/sortrace-iso-dark.svg">
    <img src="docs/brand/sortrace-iso-light.svg" alt="Sortrace" width="70%">
  </picture>
</p>

<p align="center">
  <a href="https://github.com/DMsuDev/sortrace/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/DMsuDev/sortrace/ci.yml?style=flat-square&label=CI&labelColor=1b222e" alt="CI"></a>
  <img src="https://img.shields.io/github/v/release/DMsuDev/sortrace?style=flat-square&label=Version&labelColor=1b222e&color=3f83f3" alt="Version">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-8b5cf6?style=flat-square&labelColor=1b222e" alt="License MIT"></a>
</p>

<p align="center">
  <a href="#overview">Overview</a> •
  <a href="#installation">Installation</a> •
  <a href="#quick-start">Quick Start</a> •
  <a href="#built-in-algorithms">Algorithms</a> •
  <a href="#examples">Examples</a> •
  <a href="#documentation">Documentation</a> •
  <a href="https://dmsudev.github.io/sortrace/">Live demo</a>
</p>

## Overview

**Sortrace** records a sorting algorithm's run once, including every comparison, swap, write and mark. You can then replay that exact run forwards or backwards as many times as you like. The algorithm executes only while recording.

<table>
  <tr>
    <td align="center" valign="top" width="25%"><br><img src="docs/images/icon-trace.svg" width="44" alt=""><br><br><b>Full trace</b><br><sub>Comparisons, swaps, writes and marks are all captured.</sub><br><br></td>
    <td align="center" valign="top" width="25%"><br><img src="docs/images/icon-reverse.svg" width="44" alt=""><br><br><b>Reversible</b><br><sub>Step backwards without running the algorithm again.</sub><br><br></td>
    <td align="center" valign="top" width="25%"><br><img src="docs/images/icon-marks.svg" width="44" alt=""><br><br><b>Smart marks</b><br><sub>Pivots, minimums or your own follow elements through swaps.</sub><br><br></td>
    <td align="center" valign="top" width="25%"><br><img src="docs/images/icon-header.svg" width="44" alt=""><br><br><b>Header-only</b><br><sub>Drop it into your C++23 project with CMake.</sub><br><br></td>
  </tr>
</table>

What you render with it is up to you: bars, a heatmap, a terminal view, sound, or JSON export. Statistics are counted the same way for every algorithm, and it works with `int`, `std::string` and your own types.

> Sortrace is for observing how sorting algorithms behave. If you only need sorted data, use `std::sort`.

<br>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/views-dark.svg">
    <img src="docs/images/views-light.svg" alt="The same recording drawn as bars, a heatmap and a circle" width="90%">
  </picture>
</p>

<p align="center"><em>One recording, many ways to explore it.</em></p>

## Installation

You need a C++23 compiler and CMake 3.23 or newer. Sortrace is currently in beta.

```cmake
add_subdirectory(third_party/sortrace)
target_link_libraries(my_app PRIVATE sortrace::sortrace)
```

For `FetchContent`, `find_package`, plain headers, tests and examples, see the [installation guide](docs/INSTALL.md).

## Quick Start

Sortrace works in two phases: Record runs the algorithm once and captures everything, then Replay steps through that recording without running the algorithm again.

```cpp
#include <sortrace/sortrace.hpp>

#include <iostream>
#include <span>
#include <vector>

using namespace sortrace;

static void print(std::span<const int> values)
{
    for (const int value : values)
        std::cout << ' ' << value;
    std::cout << '\n';
}

int main()
{
    const std::vector<int> data = { 5, 2, 9, 1, 7 };

    // Record: the algorithm runs here, once.
    Playback<int> playback;
    if (!playback.load(record<int>(AlgorithmType::QuickSort, data)))
        return 1;

    std::cout << "start:";
    print(playback.getData());

    // Replay: read the operation first, then apply it.
    while (const auto* next = playback.getCurrentOperation())
    {
        std::cout << toString(next->type) << ':';
        playback.stepForward();

        // draw(playback.getData(), playback.getMarks()); // Your renderer goes here.
        print(playback.getData());
    }
}
```

It prints the data after every operation:

```text
start: 5 2 9 1 7
Compare: 5 2 9 1 7
Compare: 5 2 9 1 7
Compare: 5 2 9 1 7
Swap: 5 2 7 1 9
...
MarkClear: 1 2 5 7 9
Sorted: 1 2 5 7 9
```

Put your renderer where the `draw` comment is. `record()` throws if something fails, while `Playback::load()` returns a `std::expected`. Logging goes through a callback you provide. The [guide](docs/guide/README.md) explains [recording](docs/guide/01-record.md) and [replay](docs/guide/02-playback.md) line by line.

<details>
<summary><strong>Incremental execution inside a UI loop</strong></summary>

<br>

`record()` blocks until the run finishes. In a UI loop, use a `Session` instead: it spreads the work across frames, resuming where it stopped. It runs on the calling thread, and a call can exceed its time budget.

```cpp
#include <sortrace/sortrace.hpp>

#include <chrono>
#include <iostream>
#include <utility>
#include <vector>

using namespace sortrace;

int main()
{
    std::vector<int> data = { 5, 2, 9, 1, 7 };

    Session<int> session;
    session.setAlgorithm(make<int>(AlgorithmType::MergeSort));
    session.setData(std::move(data));

    for (;;) // One turn per frame of your UI.
    {
        const auto progress = session.compute(std::chrono::microseconds{ 2500 });
        if (!progress)
        {
            std::cerr << "compute failed: " << toString(progress.error()) << '\n';
            return 1;
        }
        if (*progress == Progress::Complete)
            break;

        // drawFrame(); // Your UI stays responsive between slices.
    }

    Playback<int> playback;
    if (!playback.load(session.getRecording()))
        return 1;

    while (playback.stepForward())
    {
        // draw(playback.getData(), playback.getMarks()); // Your renderer goes here.
    }

    std::cout << "sorted:";
    for (const int value : playback.getData())
        std::cout << ' ' << value;
    std::cout << "\ncomparisons: " << session.getStatistics().comparisons << '\n';
}
```

Output:

```text
sorted: 1 2 5 7 9
comparisons: 9
```

See [Incremental execution](docs/guide/03-session.md) for budgets, errors and the rest of `Session`.

</details>

## Built-in algorithms

Bubble, Quick, Merge, Heap Sort and more. The [algorithm registry](include/sortrace/algorithms/registry.hpp) lists them all with their average complexity, and `sortrace::algorithms()` enumerates them at runtime. You can also [add your own](docs/EXTENDING.md#add-a-sorting-algorithm).

## Examples

`sortrace_cli` is an interactive tour in the terminal. Type `tour` for a guided walk-through or `help` for every command.

```bash
./build/bin/sortrace_cli
```

Eight smaller [example programs](examples/README.md) each focus on one idea, from recording and marks to JSON export.

To watch the algorithms without building anything, open the [live demo](https://dmsudev.github.io/sortrace/). It runs this library in the browser through WebAssembly. You can watch a run as bars, a heatmap or a circle, race every algorithm side by side, and drag any run backwards. Its source is in [`web/`](web/).

## Documentation

| Guide                                | What you will find                                    |
| :----------------------------------- | :---------------------------------------------------- |
| [Installation](docs/INSTALL.md)      | Integration options, tests, examples and CMake flags. |
| [Guide](docs/guide/README.md)        | Each behaviour with a complete program, explained.    |
| [Architecture](docs/ARCHITECTURE.md) | Recording pipeline, execution modes and guarantees.   |
| [Marks](docs/guide/04-marks.md)      | Tracking elements through a run.                      |
| [Extending](docs/EXTENDING.md)       | Adding algorithms and building renderers.             |

## Contributing

Contributions are welcome! ❤️ For major changes or new features, please open an issue first. For pull requests:

- Keep them small and focused on a single feature or fix.
- Add or update tests; registered algorithms are covered by the shared suite automatically.
- Build without new warnings (`-DSORTRACE_STRICT_WARNINGS=ON`).

## License

Released under the [MIT License](LICENSE).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/footer-dark.svg">
    <img src="docs/images/footer-light.svg" alt="Thanks for stopping by" width="38%">
  </picture>
</p>

<p align="center">
  If Sortrace is useful to you, a <a href="https://github.com/DMsuDev/sortrace">⭐ on the repository</a> helps others find it.<br><br>
  <a href="#top">Back to top ↑</a>
</p>
