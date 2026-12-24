<p align="center">
  <a href="../../README.md">Home</a> •
  <a href="README.md">Guide</a> •
  <b>Recording a run</b>
</p>

# Recording a run

`record()` runs an algorithm to the end and hands you everything it did. It blocks until the run finishes, which suits command line tools, tests and small inputs. For a user interface, see [Incremental execution](03-session.md).

## Behaviour

- Your input is copied. The vector you pass is never modified.
- The element type is given explicitly: `record<int>(...)`.
- The result always ends with exactly one `Sorted` operation. An empty input gives a recording whose only operation is that one.
- Failures are exceptions. An unknown `AlgorithmType` throws `std::invalid_argument`, and anything the algorithm or your comparator throws reaches you unchanged.
- There is no size limit. The O(n²) algorithms produce millions of operations for a few thousand elements, and each operation is kept in memory.

There are three ways to call it:

| Call                          | Orders by                                                                                           |
| :---------------------------- | :-------------------------------------------------------------------------------------------------- |
| `record<T>(type, data)`       | `operator<`                                                                                         |
| `record<T>(type, data, less)` | Your comparator, see [Your own types](05-custom-types.md)                                           |
| `record<T>(algorithm, data)`  | The comparator of an algorithm object you built, see [Your own algorithms](06-custom-algorithms.md) |

`recordShared<T>()` accepts the same arguments and returns a `std::shared_ptr<const Recording<T>>`, ready to give to several views.

## What a recording holds

| Field        | Type                        | Content                        |
| :----------- | :-------------------------- | :----------------------------- |
| `algorithm`  | `std::string`               | Name, such as `"Bubble Sort"`. |
| `initial`    | `std::vector<T>`            | The data before the run.       |
| `operations` | `std::vector<Operation<T>>` | Every event, in order.         |
| `statistics` | `Statistics`                | Counters and `computeTimeMs`.  |

An `Operation<T>` has a `type`, two indices and two values. Which ones mean something depends on the type:

| `type`      | `indexA`     | `indexB`    | `valueA`          | `valueB`          |
| :---------- | :----------- | :---------- | :---------------- | :---------------- |
| `Compare`   | First slot   | Second slot | Value compared    | Value compared    |
| `Swap`      | First slot   | Second slot | Value before swap | Value before swap |
| `Overwrite` | Written slot | `-1`        | New value         | Replaced value    |
| `MarkSet`   | Marked slot  | `-1`        | Marked value      | Unused            |
| `MarkClear` | `-1`         | `-1`        | Unused            | Unused            |
| `Sorted`    | `-1`         | `-1`        | Unused            | Unused            |

The mark operations also carry a `mark` field with its [identity](04-marks.md#identity).

## Complete example

```cpp
#include <sortrace/sortrace.hpp>

#include <iostream>
#include <vector>

using namespace sortrace;

int main()
{
    const std::vector<int> data = { 3, 1, 2 };

    const Recording<int> recording = record<int>(AlgorithmType::BubbleSort, data);

    std::cout << recording.algorithm << '\n';
    for (const Operation<int>& op : recording.operations)
    {
        std::cout << "  " << toString(op.type);
        if (op.indexA >= 0)
            std::cout << "  [" << op.indexA << "]=" << op.valueA;
        if (op.indexB >= 0)
            std::cout << "  [" << op.indexB << "]=" << op.valueB;
        std::cout << '\n';
    }

    const Statistics& stats = recording.statistics;
    std::cout << "comparisons " << stats.comparisons << ", swaps " << stats.swaps << ", reads " << stats.reads
              << ", writes " << stats.writes << ", operations " << stats.operationCount << '\n';

    // Pick an algorithm by name, and get a recording that several views can share.
    if (const auto type = parseAlgorithm("heap"))
    {
        const auto shared = recordShared<int>(*type, data);
        std::cout << shared->algorithm << ": " << shared->operations.size() << " operations\n";
    }

    std::cout << "comparisons per algorithm\n";
    for (const AlgorithmInfo& info : algorithms())
        std::cout << "  " << info.meta.name << ": " << record<int>(info.type, data).statistics.comparisons << '\n';
}
```

Output:

```text
Bubble Sort
  Compare  [0]=3  [1]=1
  Swap  [0]=3  [1]=1
  Compare  [1]=3  [2]=2
  Swap  [1]=3  [2]=2
  Compare  [0]=1  [1]=2
  Sorted
comparisons 3, swaps 2, reads 10, writes 4, operations 6
Heap Sort: 6 operations
comparisons per algorithm
  Bubble Sort: 3
  Cocktail Sort: 3
  Selection Sort: 3
  Insertion Sort: 3
  Quick Sort: 5
  Merge Sort: 3
  Heap Sort: 3
  Shell Sort: 3
```

## Step by step

> `const Recording<int> recording = record<int>(AlgorithmType::BubbleSort, data);`

Bubble Sort runs here, from start to finish. After this line the algorithm is gone and `recording` holds the whole run. It owns its data, so it stays valid if `data` is destroyed.

> `for (const Operation<int>& op : recording.operations)`

The run as a list. You can read it without a `Playback`, for example to export it or to count something of your own.

> `std::cout << "  " << toString(op.type);`

`toString()` turns an `OperationType` into its name.

> `if (op.indexA >= 0)`

Fields that do not apply to an operation hold `-1`, so check before using an index. Here `Sorted` is the only one without indices.

> `const Statistics& stats = recording.statistics;`

The counters are filled while the algorithm runs, the same way for every algorithm. A comparison adds two reads, and a swap adds two reads and two writes. [Architecture](../ARCHITECTURE.md#statistics) has the full table.

> `if (const auto type = parseAlgorithm("heap"))`

Turns text into an `AlgorithmType`, returning an empty `std::optional` if nothing matches. `"heap"`, `"Heap Sort"` and `"heap_sort"` are all accepted.

> `const auto shared = recordShared<int>(*type, data);`

The same run as `record()`, wrapped in a `shared_ptr` to a `const` recording. Nobody can change it, and it is freed when its last user lets go.

> `for (const AlgorithmInfo& info : algorithms())`

The list of built-in algorithms. Each entry has its `type` and a `meta` with `name`, `complexity` (average case) and `description`.

## Common mistakes

- Leaving out `<int>`. `record(AlgorithmType::QuickSort, data)` does not compile, because the element type cannot be deduced from a `std::vector`.
- Expecting `data` to be sorted afterwards. Replay the recording and read the result from the `Playback`.

---

<div align="center">

[← Guide](README.md) &nbsp;•&nbsp; [Replaying a run →](02-playback.md)

</div>
