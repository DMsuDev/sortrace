<p align="center">
  <a href="../../README.md">Home</a> •
  <a href="README.md">Guide</a> •
  <b>Your own algorithms</b>
</p>

# Your own algorithms

You can write an algorithm in your own project and record it like a built-in one, without editing the library. To add one to Sortrace itself, so that it appears in `algorithms()` and `make()`, follow [Extending](../EXTENDING.md#add-a-sorting-algorithm).

## Behaviour

Derive from `GeneratorSort<T>` and override `run()`. It is a coroutine that describes what it wants with `co_yield`, and the base class applies each step and records it.

| Step                  | Records                                       |
| :-------------------- | :-------------------------------------------- |
| `S::compare(i, j)`    | A comparison of two elements.                 |
| `S::compareAux(i, j)` | A comparison in the scratch buffer `m_Aux`.   |
| `S::swap(i, j)`       | An exchange.                                  |
| `S::overwrite(i, v)`  | A write of `v` into slot `i`.                 |
| `S::mark(id, i)`      | A [mark](04-marks.md) on an element.          |
| `S::clearMark(id)`    | The removal of a mark.                        |

The rules that keep replay correct:

- Change `m_Data` only through `co_yield`. Reading it is free.
- Yield a `compare` before each decision between two elements, and decide with `this->less()`.
- Do not recurse across `co_yield`. Use an explicit stack.
- Do not yield `Sorted`. The base class adds it.

A step with an index out of range throws `std::out_of_range`. [Extending](../EXTENDING.md#rules-for-algorithms) has the full list.

## Complete example

Gnome Sort, with a custom mark that shows where it is looking.

```cpp
#include <sortrace/sortrace.hpp>

#include <cstddef>
#include <iostream>
#include <memory>
#include <utility>
#include <vector>

using namespace sortrace;

inline constexpr MarkId kGnome = MarkId::custom_id(1);

template <SortableValue T>
class GnomeSort final : public GeneratorSort<T>
{
public:
    explicit GnomeSort(Less<T> less)
        : GeneratorSort<T>({ "Gnome Sort", "O(n^2)", "Steps back after every swap." }, std::move(less)) {}

protected:
    bool usesAux() const override { return false; }

    StepGenerator<T> run() override
    {
        using S = Step<T>;
        auto& d = this->m_Data;

        std::size_t i = 1;
        while (i < d.size())
        {
            co_yield S::mark(kGnome, i);
            co_yield S::compare(i - 1, i);
            if (!this->less(d[i], d[i - 1]))
            {
                ++i;
            }
            else
            {
                co_yield S::swap(i - 1, i);
                i = (i > 1) ? i - 1 : i + 1;
            }
        }
        co_yield S::clearMark(kGnome);
    }
};

int main()
{
    const std::vector<int> data = { 3, 1, 2 };

    // Blocking.
    GnomeSort<int> gnome{ defaultLess<int>() };
    const auto     recording = record<int>(gnome, data);
    std::cout << recording.algorithm << ": " << recording.statistics.comparisons << " comparisons, "
              << recording.statistics.swaps << " swaps\n";

    // Incremental.
    Session<int> session;
    session.setAlgorithm(std::make_unique<GnomeSort<int>>(defaultLess<int>()));
    session.setData(data);
    if (!session.compute())
        return 1;

    Playback<int> playback;
    if (!playback.load(session.getRecording()))
        return 1;
    while (const auto* next = playback.getCurrentOperation())
    {
        std::cout << toString(next->type) << ':';
        playback.stepForward();
        for (const int value : playback.getData())
            std::cout << ' ' << value;
        if (const int slot = playback.getMarkIndex(kGnome); slot >= 0)
            std::cout << "  gnome at " << slot;
        std::cout << '\n';
    }
}
```

Output:

```text
Gnome Sort: 4 comparisons, 2 swaps
MarkSet: 3 1 2  gnome at 1
Compare: 3 1 2  gnome at 1
Swap: 1 3 2  gnome at 0
MarkSet: 1 3 2  gnome at 2
Compare: 1 3 2  gnome at 2
Swap: 1 2 3  gnome at 1
MarkSet: 1 2 3  gnome at 1
Compare: 1 2 3  gnome at 1
MarkSet: 1 2 3  gnome at 2
Compare: 1 2 3  gnome at 2
MarkClear: 1 2 3
Sorted: 1 2 3
```

## Step by step

> `inline constexpr MarkId kGnome = MarkId::custom_id(1);`

An identity for your own mark. The algorithm sets it and the renderer asks for it.

> `class GnomeSort final : public GeneratorSort<T>`

`GeneratorSort` does the bookkeeping: bounds checks, recording, statistics and the final `Sorted`.

> `: GeneratorSort<T>({ "Gnome Sort", "O(n^2)", "Steps back after every swap." }, std::move(less)) {}`

Name, average complexity, description and comparator. The three texts are kept as `std::string_view`, so use string literals.

> `bool usesAux() const override { return false; }`

This algorithm never reads `m_Aux`, so the base class skips copying the data into it. Leaving this out is correct, only slower.

> `StepGenerator<T> run() override`

The algorithm itself. Execution pauses at each `co_yield` and resumes after the step has been applied.

> `co_yield S::mark(kGnome, i);`

Points the mark at the element in slot `i`.

> `co_yield S::compare(i - 1, i);`

Records the comparison. Without this line the sort still works, but the statistics undercount and the replay shows nothing being compared.

> `if (!this->less(d[i], d[i - 1]))`

The decision, using the caller's comparator. The `this->` is required inside a class template.

> `co_yield S::swap(i - 1, i);`

The only way the data changes. The mark travels with its element, which is why the output shows the gnome one slot earlier after each swap.

> `co_yield S::clearMark(kGnome);`

Marks are not removed when a run ends, so the algorithm removes its own.

> `const auto     recording = record<int>(gnome, data);`

`record()` also takes an algorithm object. It must be a variable, not a temporary, and `<int>` is required.

> `session.setAlgorithm(std::make_unique<GnomeSort<int>>(defaultLess<int>()));`

The same class works with `Session`, which takes ownership of it.

---

<div align="center">

[← Your own types](05-custom-types.md) &nbsp;•&nbsp; [Errors and logging →](07-errors-logging.md)

</div>
