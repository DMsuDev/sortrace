<p align="center">
  <a href="../../README.md">Home</a> •
  <a href="README.md">Guide</a> •
  <b>Marks</b>
</p>

# Marks

A **mark** is an optional label that an algorithm attaches to an element while that element means something: the pivot of a partition, the smallest value found so far, the end of a range. Marks never change the data or the sort. They let a renderer show which elements the algorithm is paying attention to.

## Table of Contents

- [Marks](#marks)
  - [Table of Contents](#table-of-contents)
  - [The idea in 60 seconds](#the-idea-in-60-seconds)
  - [Complete example](#complete-example)
  - [Step by step](#step-by-step)
  - [Anatomy of a mark](#anatomy-of-a-mark)
    - [Roles](#roles)
    - [Identity](#identity)
  - [Lifecycle](#lifecycle)
  - [Emitting marks from an algorithm](#emitting-marks-from-an-algorithm)
  - [Custom marks](#custom-marks)
    - [1. Give your ids names](#1-give-your-ids-names)
    - [2. Emit them from the algorithm](#2-emit-them-from-the-algorithm)
    - [3. Style them in the renderer](#3-style-them-in-the-renderer)
  - [Reading marks in a renderer](#reading-marks-in-a-renderer)
  - [Behavior reference](#behavior-reference)

## The idea in 60 seconds

```cpp
co_yield S::mark(MarkRole::Pivot, high);   // 1. the algorithm points a mark at an element
// ... partition around it ...
co_yield S::clearMark(MarkRole::Pivot);    // 2. and removes it when it stops mattering
```

```cpp
for (const auto& [id, index] : playback.getMarks())   // 3. the renderer reads what is marked now
    highlight(index, styleFor(id));
```

The library **records** marks and keeps them correct while you step forward and backward. It never decides what they look like.

> [!NOTE]
> Marks are entirely optional. An algorithm may emit none, and a renderer may ignore every one it receives.

## Complete example

Selection Sort marks the smallest element it has found so far.

```cpp
#include <sortrace/sortrace.hpp>

#include <cstddef>
#include <iostream>
#include <vector>

using namespace sortrace;

static void show(const Playback<int>& playback)
{
    for (const int value : playback.getData())
        std::cout << ' ' << value;
    for (const auto& [id, index] : playback.getMarks())
        std::cout << "  " << toString(id.role) << " on " << playback.getData()[static_cast<std::size_t>(index)]
                  << " (slot " << index << ')';
    std::cout << '\n';
}

int main()
{
    const std::vector<int> data = { 3, 1, 2 };

    Playback<int> playback;
    if (!playback.load(record<int>(AlgorithmType::SelectionSort, data)))
        return 1;

    while (const auto* next = playback.getCurrentOperation())
    {
        std::cout << toString(next->type) << ':';
        playback.stepForward();
        show(playback);
    }

    // Marks are restored on the way back too.
    while (playback.getMarkIndex(MarkRole::Minimum) < 0 && playback.stepBackward())
    {
    }
    std::cout << "stepped back to:";
    show(playback);
}
```

Output:

```text
MarkSet: 3 1 2  Minimum on 3 (slot 0)
Compare: 3 1 2  Minimum on 3 (slot 0)
MarkSet: 3 1 2  Minimum on 1 (slot 1)
Compare: 3 1 2  Minimum on 1 (slot 1)
Swap: 1 3 2  Minimum on 1 (slot 0)
MarkClear: 1 3 2
MarkSet: 1 3 2  Minimum on 3 (slot 1)
Compare: 1 3 2  Minimum on 3 (slot 1)
MarkSet: 1 3 2  Minimum on 2 (slot 2)
Swap: 1 2 3  Minimum on 2 (slot 1)
MarkClear: 1 2 3
Sorted: 1 2 3
stepped back to: 1 2 3  Minimum on 2 (slot 1)
```

## Step by step

> `for (const auto& [id, index] : playback.getMarks())`

Every active mark, as pairs of identity and slot.

> `std::cout << "  " << toString(id.role) << " on " << playback.getData()[static_cast<std::size_t>(index)]`

`toString()` names the role, and the slot gives the marked element.

> `if (!playback.load(record<int>(AlgorithmType::SelectionSort, data)))`

Marks are part of the recording. There is nothing to enable.

> `playback.stepForward();`

In the fifth line of output the swap moves the element 1 from slot 1 to slot 0, and the mark goes with it.

> `while (playback.getMarkIndex(MarkRole::Minimum) < 0 && playback.stepBackward())`

`getMarkIndex()` returns `-1` while the mark is not set. Stepping back over a `MarkClear` brings the mark back where it was.

## Anatomy of a mark

A mark is identified by a `MarkId` and points at one element at a time:

```cpp
struct MarkId
{
    MarkRole      role   = MarkRole::Pivot;
    std::uint32_t custom = 0;   // only meaningful when role == MarkRole::Custom
};
```

### Roles

`MarkRole` offers a few names for common situations, plus an escape hatch for everything else.

| Role      | Intended meaning                             | Used by the built-in algorithms |
| :-------- | :------------------------------------------- | :------------------------------ |
| `Pivot`   | The element a partition is built around.     | Quick Sort                      |
| `Minimum` | The smallest element found so far.           | Selection Sort                  |
| `Root`    | A heap root being sifted.                    | None                            |
| `Active`  | The element currently being worked on.       | None                            |
| `Custom`  | Anything you define, told apart by a number. | None                            |

> [!IMPORTANT]
> The names describe _intent_, not behavior. `Pivot` does not make an algorithm use a pivot, and an algorithm is free to use `Root` for something unrelated to heaps. Treat roles as a shared vocabulary between an algorithm and its renderer.

### Identity

Two marks are the **same mark** when both `role` and `custom` are equal.

| `MarkId`                   | Meaning                                            |
| :------------------------- | :------------------------------------------------- |
| `MarkRole::Pivot`          | The pivot mark. Converts implicitly to a `MarkId`. |
| `MarkId::custom_id(7)`     | Custom mark number 7.                              |
| `MarkId::custom_id(8)`     | A different custom mark.                           |
| `MarkId(MarkRole::Custom)` | Same as `custom_id(0)`.                            |

Custom numbers never collide with built-in roles, and different roles never collide with each other.

## Lifecycle

A mark exists from the moment its `MarkSet` operation is applied until a `MarkClear` for the same id is applied.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../images/marks-dark.svg">
    <img src="../images/marks-light.svg" alt="Life cycle of the pivot mark" width="95%">
  </picture>
</p>

Stepping **backward** replays this in reverse: each mark returns to exactly where it was before the operation being undone.

## Emitting marks from an algorithm

Marks are steps like any other: yield them from `run()` (see [Your own algorithms](06-custom-algorithms.md) for the full algorithm skeleton).

| Step               | Effect                                                                              |
| :----------------- | :---------------------------------------------------------------------------------- |
| `S::mark(id, i)`   | Points `id` at the element currently at index `i`. Moves it if `id` is already set. |
| `S::clearMark(id)` | Removes `id`. Harmless if it is not set.                                            |

Here is how Selection Sort tracks its current minimum:

```cpp
StepGenerator<T> run() override
{
    using S = Step<T>;
    auto& d = this->m_Data;

    const std::size_t n = d.size();
    for (std::size_t i = 0; i + 1 < n; ++i)
    {
        std::size_t smallest = i;
        co_yield S::mark(MarkRole::Minimum, smallest);

        for (std::size_t j = i + 1; j < n; ++j)
        {
            co_yield S::compare(smallest, j);
            if (this->less(d[j], d[smallest]))
            {
                smallest = j;
                co_yield S::mark(MarkRole::Minimum, smallest);   // moves the same mark
            }
        }

        if (smallest != i)
            co_yield S::swap(i, smallest);
        co_yield S::clearMark(MarkRole::Minimum);                // nothing left behind
    }
}
```

Two habits keep marks tidy:

- **Mark an element after it is in place.** Quick Sort moves its median-of-three pivot to `high` first, and only then calls `S::mark(MarkRole::Pivot, high)`.
- **Clear a mark when it stops applying.** Marks are not cleared automatically when the run ends.

## Custom marks

Use a custom mark when the built-in roles do not fit, or when you need **several independent marks of the same kind**. Because each id points at only one element, two things of the same kind need two ids.

### 1. Give your ids names

```cpp
namespace marks {
    inline constexpr sortrace::MarkId Left  = sortrace::MarkId::custom_id(1);
    inline constexpr sortrace::MarkId Right = sortrace::MarkId::custom_id(2);
}
```

Keeping them in one place avoids magic numbers and lets the algorithm and the renderer share the same constants.

### 2. Emit them from the algorithm

A two-pointer scan, as in a Hoare-style partition, marks both ends as they move toward each other:

```cpp
co_yield S::mark(marks::Left,  i);
co_yield S::mark(marks::Right, j);

while (i < j)
{
    // ... compare, swap, advance i and retreat j ...
    co_yield S::mark(marks::Left,  i);    // each call moves its own mark
    co_yield S::mark(marks::Right, j);
}

co_yield S::clearMark(marks::Left);
co_yield S::clearMark(marks::Right);
```

### 3. Style them in the renderer

```cpp
Color colorFor(sortrace::MarkId id)
{
    using sortrace::MarkRole;
    switch (id.role)
    {
        case MarkRole::Pivot:   return violet;
        case MarkRole::Minimum: return green;
        case MarkRole::Custom:
            if (id.custom == 1) return blue;    // Left
            if (id.custom == 2) return orange;  // Right
            return grey;                        // an id this renderer does not know
        default:                return white;
    }
}
```

> [!NOTE]
> A renderer should expect ids it has never seen. Falling back to a neutral style, or ignoring the mark, keeps it compatible with algorithms written by others.

Custom ids let you show two things of the same kind (both ends of a range, two pointers) and explain an algorithm in its own terms. Your app can use the same ids to pick colors, labels or sounds. None of this needs a new enum value or a change to the library.

## Reading marks in a renderer

`Playback` exposes the marks that are active at the current position.

| Call               | Returns                                                    |
| :----------------- | :--------------------------------------------------------- |
| `getMarks()`       | Every active mark as `std::map<MarkId, int>` (id → index). |
| `getMarkIndex(id)` | The index of `id`, or `-1` if it is not set.               |

```cpp
// Draw every active mark.
for (const auto& [id, index] : playback.getMarks())
    outline(index, colorFor(id));

// Ask about one mark.
if (int pivot = playback.getMarkIndex(sortrace::MarkRole::Pivot); pivot >= 0)
    drawLabel(pivot, "pivot");
```

<details>
<summary>React to the operation that is about to run</summary>

Marks are also operations, so a renderer can animate them. `getCurrentOperation()` is the operation `stepForward()` would apply next:

```cpp
if (const auto* op = playback.getCurrentOperation())
{
    switch (op->type)
    {
        case sortrace::OperationType::MarkSet:
            popIn(op->indexA, colorFor(op->mark));
            break;
        case sortrace::OperationType::MarkClear:
            fadeOut(op->mark);
            break;
        default:
            break;
    }
}
```

`indexA` and `valueA` describe the marked element; `mark` carries the `MarkId`.

</details>

<details>
<summary>Ignore marks entirely</summary>

Nothing requires a renderer to look at marks. Skip `getMarks()` and everything else keeps working: the data, the statistics, `isSettled()` and playback control are independent of them.

</details>

## Behavior reference

| Situation                                | What happens to the mark                                                                     |
| :--------------------------------------- | :------------------------------------------------------------------------------------------- |
| `swap(i, j)`                             | It **follows its element** to the new index.                                                 |
| `overwrite(i, v)`                        | It **stays at index `i`**. Marks track elements moved by swaps, not values written in place. |
| `mark(id, i)` on an id already set       | It moves to `i`. No `clearMark` is needed first.                                             |
| `clearMark(id)` on an id that is not set | Nothing. It is safe.                                                                         |
| Two different ids on one element         | Allowed. Both are reported.                                                                  |
| Stepping backward                        | Each mark returns to its earlier index, or disappears if it did not exist yet.               |
| `stop()` or `clear()` on the playback    | All marks are removed.                                                                       |
| The run ends (`Sorted`)                  | Marks are **not** cleared automatically. Algorithms must clear their own.                    |

Marks cost one operation each: they add to `operationCount` and to nothing else, never modify the data, and have their indices bounds-checked both when the step is yielded and when a recording is loaded.

---

<div align="center">

[← Incremental execution](03-session.md) &nbsp;•&nbsp; [Your own types →](05-custom-types.md)

</div>
