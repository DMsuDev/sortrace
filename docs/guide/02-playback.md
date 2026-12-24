<p align="center">
  <a href="../../README.md">Home</a> •
  <a href="README.md">Guide</a> •
  <b>Replaying a run</b>
</p>

# Replaying a run

A `Playback<T>` takes a recording and applies its operations one at a time to its own copy of the data. You decide the pace: call `stepForward()` yourself, or give `update()` the time that has passed. It draws nothing. Your code reads it and renders.

## Loading

`load()` accepts a `std::shared_ptr<const Recording<T>>` or a temporary `Recording<T>`, and returns `std::expected<void, PlaybackError>`. It checks every index once, so stepping needs no checks later. On failure the playback keeps what it had.

If your recording is in a variable, move it: `playback.load(std::move(recording))`.

## Stepping

| Call             | Effect                                    | Returns `false` when      |
| :--------------- | :---------------------------------------- | :------------------------ |
| `stepForward()`  | Applies the next operation.               | There is none left.       |
| `stepBackward()` | Undoes the previous operation and pauses. | Already at the first one. |

`getCurrentOperation()` is the operation that the next `stepForward()` will apply, or `nullptr` at the end. Read it before stepping if you want to describe what is about to change the data.

There is no jump to a position. Step until `getCurrentOperationIndex()` reaches the one you want:

```cpp
void seek(sortrace::Playback<int>& playback, std::size_t target)
{
    while (playback.getCurrentOperationIndex() < target && playback.stepForward()) {}
    while (playback.getCurrentOperationIndex() > target && playback.stepBackward()) {}
}
```

## States

A playback is always in one of four states.

| State      | Meaning                                 | Test           |
| :--------- | :-------------------------------------- | :------------- |
| `Stopped`  | At the first operation, data untouched. | `isStopped()`  |
| `Playing`  | `update()` advances it.                 | `isPlaying()`  |
| `Paused`   | Part way through, `update()` ignored.   | `isPaused()`   |
| `Finished` | Every operation applied.                | `isFinished()` |

| Call             | Changes the state                                                             |
| :--------------- | :---------------------------------------------------------------------------- |
| `load()`         | To `Stopped`.                                                                 |
| `play()`         | To `Playing`. From `Finished` it rewinds first. `false` if nothing is loaded. |
| `pause()`        | `Playing` to `Paused`. Otherwise nothing.                                     |
| `stop()`         | To `Stopped`, rewinding the data.                                             |
| `stepForward()`  | `Stopped` to `Paused`, and to `Finished` on the last operation.               |
| `stepBackward()` | To `Paused`, or `Stopped` when it reaches the start.                          |
| `clear()`        | Unloads the recording and leaves it `Stopped`.                                |

## What to read for drawing

| Call                         | Gives you                                                    |
| :--------------------------- | :----------------------------------------------------------- |
| `getData()`                  | The data after the operations applied so far.                |
| `getInitialData()`           | The data before the run.                                     |
| `getCurrentOperation()`      | What comes next.                                             |
| `getMarks()`                 | Active [marks](04-marks.md).                                 |
| `isSettled(slot)`            | `true` once no remaining operation changes that slot.        |
| `getProgress()`              | From `0.0f` to `1.0f`.                                       |
| `getCurrentOperationIndex()` | Operations applied so far.                                   |
| `getTotalOperations()`       | Operations in the recording.                                 |
| `getOperations()`            | The whole list.                                              |
| `getRecording()`             | The shared recording, for its statistics and algorithm name. |

> [!IMPORTANT]
> Merge Sort compares values held in an auxiliary buffer. The `indexA` and `indexB` of its `Compare` operations are positions in that buffer, so `getData()[indexA]` may already hold a different value. Use `valueA` and `valueB` to show what was compared.

## Example: stepping by hand

```cpp
#include <sortrace/sortrace.hpp>

#include <cstddef>
#include <iostream>
#include <vector>

using namespace sortrace;

// A star marks a slot that already holds its final value.
static void show(const Playback<int>& playback)
{
    std::cout << playback.getCurrentOperationIndex() << '/' << playback.getTotalOperations() << ' ';
    for (std::size_t i = 0; i < playback.getData().size(); ++i)
        std::cout << ' ' << playback.getData()[i] << (playback.isSettled(i) ? "*" : "");
    std::cout << '\n';
}

int main()
{
    const std::vector<int> data = { 3, 1, 2 };
    const auto             run  = recordShared<int>(AlgorithmType::BubbleSort, data);

    Playback<int> playback;
    Playback<int> other; // A second view of the same run, with its own position.
    if (!playback.load(run) || !other.load(run))
        return 1;

    std::cout << "forward\n";
    show(playback);
    while (playback.stepForward())
        show(playback);
    std::cout << "finished: " << std::boolalpha << playback.isFinished() << '\n';

    std::cout << "backward\n";
    playback.stepBackward();
    playback.stepBackward();
    playback.stepBackward();
    show(playback);
    std::cout << "paused: " << playback.isPaused() << '\n';

    playback.stop();
    show(playback);
    std::cout << "stopped: " << playback.isStopped() << '\n';

    std::cout << "the other view never moved: " << (other.getCurrentOperationIndex() == 0) << '\n';
}
```

Output:

```text
forward
0/6  3 1 2
1/6  3 1 2
2/6  1* 3 2
3/6  1* 3 2
4/6  1* 2* 3*
5/6  1* 2* 3*
6/6  1* 2* 3*
finished: true
backward
3/6  1* 3 2
paused: true
0/6  3 1 2
stopped: true
the other view never moved: true
```

### Step by step

> `std::cout << playback.getCurrentOperationIndex() << '/' << playback.getTotalOperations() << ' ';`

The position: operations applied, out of all of them.

> `std::cout << ' ' << playback.getData()[i] << (playback.isSettled(i) ? "*" : "");`

`getData()` is the data at this position. `isSettled(i)` is true when the slot already holds its final value. It is computed from the recording, so it is right in both directions and works with any algorithm.

> `const auto             run  = recordShared<int>(AlgorithmType::BubbleSort, data);`

One run, held by `shared_ptr`.

> `if (!playback.load(run) || !other.load(run))`

Both views read the same operations. Each keeps its own position and data, so nothing is copied or computed twice.

> `while (playback.stepForward())`

Applies one operation per turn and stops after the last one. Lines 0 to 1 look identical because the first operation is a comparison, which changes no data.

> `playback.stepBackward();`

Undoes one operation. A swap is undone by swapping again, and an overwrite restores the value it replaced.

> `playback.stop();`

Rewinds to the initial data.

## Example: playback by time

In an application you rarely call `stepForward()` yourself. Call `play()`, then `update()` once per frame.

- `update(seconds)` does nothing unless the state is `Playing`.
- The delay between operations is 10 ms unless you set another with `setDelayMs()`.
- A long frame applies several operations in one call, so the speed does not depend on the frame rate.
- With `enableDelay(false)`, or a delay of 0 or less, the next `update()` applies everything that is left.

```cpp
#include <sortrace/sortrace.hpp>

#include <cstddef>
#include <iostream>
#include <vector>

using namespace sortrace;

int main()
{
    const std::vector<int> data = { 3, 1, 2 };

    Playback<int> playback;
    if (!playback.load(record<int>(AlgorithmType::BubbleSort, data)))
        return 1;

    playback.setDelayMs(50.0f); // One operation every 50 ms.
    playback.play();

    constexpr float frame = 0.016f; // Seconds. A real loop measures this.
    std::size_t     shown = 0;
    for (int i = 1; i <= 10; ++i)
    {
        playback.update(frame);
        if (playback.getCurrentOperationIndex() != shown)
        {
            shown = playback.getCurrentOperationIndex();
            std::cout << "frame " << i << ": operation " << shown << '\n';
        }
    }

    playback.pause();
    playback.update(1.0f); // Ignored while paused.
    std::cout << "paused at " << playback.getCurrentOperationIndex() << ", progress " << playback.getProgress() << '\n';

    playback.enableDelay(false); // The next update() applies everything that is left.
    playback.play();
    playback.update(frame);
    std::cout << "finished: " << std::boolalpha << playback.isFinished() << ", data:";
    for (const int value : playback.getData())
        std::cout << ' ' << value;
    std::cout << '\n';
}
```

Output:

```text
frame 4: operation 1
frame 7: operation 2
frame 10: operation 3
paused at 3, progress 0.5
finished: true, data: 1 2 3
```

### Step by step

> `playback.setDelayMs(50.0f);`

One operation every 50 ms of accumulated time.

> `playback.play();`

Moves to `Playing`. Without this, `update()` is ignored.

> `playback.update(frame);`

Pass the duration of the last frame, in seconds. With 16 ms frames the first operation is applied on frame 4, when 64 ms have accumulated, and the remaining 14 ms count toward the next one.

> `playback.pause();`

Freezes the position. The following `update(1.0f)` passes a whole second and changes nothing.

> `playback.enableDelay(false);`

A "skip to the end" button. The delay you set is kept for when you enable it again.

---

<div align="center">

[← Recording a run](01-record.md) &nbsp;•&nbsp; [Incremental execution →](03-session.md)

</div>
