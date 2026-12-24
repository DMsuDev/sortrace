<p align="center">
  <a href="../../README.md">Home</a> •
  <a href="README.md">Guide</a> •
  <b>Incremental execution</b>
</p>

# Incremental execution with Session

`record()` returns when the run is over. A user interface cannot wait that long. A `Session<T>` runs the same algorithm in slices: each `compute()` call works for about the time you give it and then returns, so your loop can draw a frame and call again.

A session starts no threads. It runs on the thread that calls it.

## Behaviour

1. Give it an algorithm with `setAlgorithm()` and data with `setData()`.
2. Call `compute(budget)` until it returns `Progress::Complete`.
3. Take the result with `getRecording()` and load it into a [Playback](02-playback.md).

| `compute()` returns       | Meaning                                         |
| :------------------------ | :---------------------------------------------- |
| `Progress::InProgress`    | The budget ran out. Call again to continue.     |
| `Progress::Complete`      | `getRecording()` is ready.                      |
| An error (`ComputeError`) | See [Errors and logging](07-errors-logging.md). |

About the budget:

- It is approximate. The clock is checked every 256 steps, so a call can run over.
- Every call makes progress, however small the budget.
- No budget (`compute()` or a zero duration) runs to completion, like `record()`. It returns `TooLargeForBlocking` above `SessionOptions::blockingLimit` elements (4096 by default), also when a run is already part way.

About the rest of its life:

| You do                            | What happens                                                         |
| :-------------------------------- | :------------------------------------------------------------------- |
| `compute()` after `Complete`      | Returns `Complete` again without running anything.                   |
| `setAlgorithm()` or `setData()`   | The result or the run in progress is discarded.                      |
| `clearOperations()`               | Same, keeping the algorithm and data. The next `compute()` restarts. |
| Keep the `getRecording()` pointer | It stays valid after the session discards or is destroyed.           |

While it runs, `isComputing()` is `true`, `getRecording()` is null and `getStatistics()` holds partial counts.

`getData()` returns the input you gave. It is never sorted in place. The sorted data comes from replaying the recording.

## Complete example

```cpp
#include <sortrace/sortrace.hpp>

#include <chrono>
#include <iostream>
#include <utility>
#include <vector>

using namespace sortrace;

int main()
{
    std::vector<int> data;
    for (int value = 300; value > 0; --value) // Worst case for Bubble Sort.
        data.push_back(value);

    Session<int> session{ SessionOptions{ .blockingLimit = 100 } };
    session.setAlgorithm(make<int>(AlgorithmType::BubbleSort));
    session.setData(std::move(data));
    std::cout << session.getAlgorithmName() << ": " << session.getAlgorithmDescription() << '\n';

    // Without a budget, compute() would block. It refuses inputs above blockingLimit.
    if (const auto blocking = session.compute(); !blocking)
        std::cout << "blocking run refused: " << toString(blocking.error()) << '\n';

    for (;;)
    {
        const auto progress = session.compute(std::chrono::microseconds{ 100 });
        if (!progress)
            return 1;
        if (*progress == Progress::Complete)
            break;

        // session.getStatistics() grows between calls: draw a progress counter here.
    }

    std::cout << "comparisons " << session.getStatistics().comparisons << ", swaps " << session.getStatistics().swaps << '\n';
    std::cout << "input is untouched, first value: " << session.getData().front() << '\n';

    const auto recording = session.getRecording(); // Stays valid after the session forgets it.
    session.setData({ 2, 1 });
    std::cout << std::boolalpha << "session has a result: " << (session.getRecording() != nullptr) << '\n';
    std::cout << "old recording still has " << recording->operations.size() << " operations\n";
}
```

Output:

```text
Bubble Sort: Swaps adjacent out-of-order pairs; stops once a pass makes no swap.
blocking run refused: TooLargeForBlocking
comparisons 44850, swaps 44850
input is untouched, first value: 300
session has a result: false
old recording still has 89701 operations
```

## Step by step

> `Session<int> session{ SessionOptions{ .blockingLimit = 100 } };`

The limit is lowered to 100 so that the 300 values of this example exceed it. Leave the options out to keep 4096.

> `session.setAlgorithm(make<int>(AlgorithmType::BubbleSort));`

`make<int>()` creates an algorithm object, which the session owns from now on. A session takes an object, where `record()` can take just the `AlgorithmType`.

> `session.setData(std::move(data));`

The session keeps its own copy of the input. Moving avoids copying it.

> `std::cout << session.getAlgorithmName() << ": " << session.getAlgorithmDescription() << '\n';`

Name and description of the current algorithm, for a title bar. `getAlgorithmComplexity()` gives the average case. Before `setAlgorithm()` they return `"None"`, `"No algorithm selected."` and `"N/A"`.

> `if (const auto blocking = session.compute(); !blocking)`

A call without a budget. It is refused here, so no work was done and nothing froze.

> `const auto progress = session.compute(std::chrono::microseconds{ 100 });`

Works for about 100 µs and returns. In a real loop, 1 to 4 ms per frame leaves time to draw.

> `if (!progress)`

The `std::expected` holds an error. `progress.error()` says which one.

> `if (*progress == Progress::Complete)`

The run is over. Until then, the loop draws a frame and calls `compute()` again.

> `const auto recording = session.getRecording();`

A `shared_ptr<const Recording<int>>`. Pass it to `Playback::load()`, to as many playbacks as you like.

> `session.setData({ 2, 1 });`

New data discards the session's result. The `recording` taken above is unaffected.

## Several runs at once

Sessions share no state, so a comparison screen holds one per algorithm and gives each a slice of every frame. `getSessionId()` returns a different number for each. A single session has no locking: use it from one thread at a time.

---

<div align="center">

[← Replaying a run](02-playback.md) &nbsp;•&nbsp; [Marks →](04-marks.md)

</div>
