<p align="center">
  <a href="../../README.md">Home</a> •
  <a href="README.md">Guide</a> •
  <b>Errors and logging</b>
</p>

# Errors and logging

## Behaviour

`Session::compute()` and `Playback::load()` return `std::expected`, so an expected failure is a value you check. `record()` returns a plain `Recording` and throws.

| `ComputeError`        | Cause                                              | What to do                                  |
| :-------------------- | :------------------------------------------------- | :------------------------------------------ |
| `NoAlgorithm`         | `setAlgorithm()` was not called, or got `nullptr`. | Set an algorithm.                           |
| `NoData`              | `setData()` was not called, or the data is empty.  | Set data.                                   |
| `TooLargeForBlocking` | No budget and more than `blockingLimit` elements.  | Pass a budget to `compute()`.               |
| `AlgorithmThrew`      | The algorithm or the comparator threw.             | Read the log. The partial run is discarded. |

| `PlaybackError`    | Cause                                                           |
| :----------------- | :-------------------------------------------------------------- |
| `EmptyRecording`   | A null pointer, or a recording with no operations.              |
| `InvalidOperation` | An operation with an unknown type or an index outside the data. |

An empty input behaves differently in the two modes: `record()` returns a recording with a single `Sorted`, while `Session` returns `NoData`.

`toString()` gives the name of a `ComputeError`. `PlaybackError` has no `toString()`, so compare it with its values.

## Logging

The library prints nothing. To see its messages, give a `Session` or a `Playback` a sink, a function that receives a `LogLevel` (`Trace`, `Debug`, `Info`, `Warn`, `Error`) and the text. Messages are only formatted when a sink is set.

## Complete example

```cpp
#include <sortrace/sortrace.hpp>

#include <exception>
#include <iostream>
#include <memory>
#include <stdexcept>
#include <string_view>

using namespace sortrace;

static void report(Session<int>& session)
{
    const auto progress = session.compute();
    std::cout << (progress ? std::string_view("ok") : toString(progress.error())) << '\n';
}

int main()
{
    Session<int> session;
    session.setLogSink([](LogLevel level, std::string_view message) {
        if (level >= LogLevel::Warn)
            std::cout << "  log: " << message << '\n';
    });

    report(session); // No algorithm yet.

    session.setAlgorithm(make<int>(AlgorithmType::BubbleSort));
    report(session); // No data yet.

    // An exception thrown inside the run is caught by Session and returned as a value.
    session.setAlgorithm(make<int>(AlgorithmType::BubbleSort, [](const int& a, const int& b) {
        if (a < 0 || b < 0)
            throw std::runtime_error("negative value");
        return a < b;
    }));
    session.setData({ 2, -1 });
    report(session);

    // record() has no std::expected: failures are exceptions.
    try
    {
        const auto recording = record<int>(AlgorithmType::Count, std::vector<int>{ 2, 1 });
        std::cout << recording.operations.size() << '\n';
    }
    catch (const std::exception& error)
    {
        std::cout << error.what() << '\n';
    }

    // Playback::load() validates what it is given.
    Playback<int> playback;
    if (const auto loaded = playback.load(std::shared_ptr<const Recording<int>>{});
        !loaded && loaded.error() == PlaybackError::EmptyRecording)
        std::cout << "EmptyRecording\n";

    Recording<int> broken; // A recording built by hand, as if read from a damaged file.
    broken.initial    = { 2, 1 };
    broken.operations = { { .type = OperationType::Swap, .indexA = 0, .indexB = 7 } };
    if (const auto loaded = playback.load(std::move(broken)); !loaded && loaded.error() == PlaybackError::InvalidOperation)
        std::cout << "InvalidOperation\n";
}
```

Output:

```text
NoAlgorithm
NoData
  log: Session 0: 'Bubble Sort' threw: negative value. Partial results discarded.
AlgorithmThrew
sortrace::record: unknown algorithm type
EmptyRecording
InvalidOperation
```

## Step by step

> `session.setLogSink([](LogLevel level, std::string_view message) {`

The sink for this session only. Here it keeps warnings and errors. Route the rest to your logger if you want to follow what the library does.

> `const auto progress = session.compute();`

Returns either a `Progress` or a `ComputeError`.

> `std::cout << (progress ? std::string_view("ok") : toString(progress.error())) << '\n';`

`toString(ComputeError)` gives the name printed in the output.

> `session.setAlgorithm(make<int>(AlgorithmType::BubbleSort, [](const int& a, const int& b) {`

A comparator that throws on negative values, to force a failure. `Session` catches the exception, logs its text and returns `AlgorithmThrew`.

> `const auto recording = record<int>(AlgorithmType::Count, std::vector<int>{ 2, 1 });`

`Count` is the end marker of the enum, not an algorithm, so this throws `std::invalid_argument`.

> `if (const auto loaded = playback.load(std::shared_ptr<const Recording<int>>{});`

Loading a null recording, such as `getRecording()` before a session completes.

> `broken.operations = { { .type = OperationType::Swap, .indexA = 0, .indexB = 7 } };`

Slot 7 does not exist in two elements. `load()` finds it and rejects the whole recording, so a bad file cannot make replay read out of bounds.

---

<div align="center">

[← Your own algorithms](06-custom-algorithms.md) &nbsp;•&nbsp; [Test datasets →](08-datasets.md)

</div>
