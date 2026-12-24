<p align="center">
  <a href="../../README.md">Home</a> •
  <a href="README.md">Guide</a> •
  <b>Test datasets</b>
</p>

# Test datasets

`DataSetBuilder` makes sample inputs for demos and tests. You do not need it for your own data: `record()` and `Session` take any vector.

## Behaviour

`DataSetConfig` describes the dataset:

| Field      | Default | Meaning                    |
| :--------- | ------: | :------------------------- |
| `count`    |     128 | How many values.           |
| `minCount` |       2 | Lower bound for `count`.   |
| `maxCount` |    4096 | Upper bound for `count`.   |
| `maxValue` |     500 | Largest value, at least 1. |

| Function                                        | Result                                            |
| :---------------------------------------------- | :------------------------------------------------ |
| `DataSetBuilder::build<T>(config)`              | Sorted values spread evenly over `[1, maxValue]`. |
| `DataSetBuilder::buildShuffled<T>(config, rng)` | The same values in random order.                  |
| `DataSetBuilder::shuffle(values, rng)`          | Shuffles your vector in place.                    |

`build` and `buildShuffled` work with arithmetic types. The values repeat when `count` is larger than `maxValue` for an integer type.

## Complete example

```cpp
#include <sortrace/sortrace.hpp>

#include <algorithm>
#include <iostream>
#include <random>
#include <vector>

using namespace sortrace;

int main()
{
    const DataSetConfig config{ .count = 8, .maxValue = 100 };

    // Sorted values spread over [1, maxValue]. No randomness.
    const auto ascending = DataSetBuilder::build<int>(config);
    for (const int value : ascending)
        std::cout << value << ' ';
    std::cout << '\n';

    for (const double value : DataSetBuilder::build<double>({ .count = 5, .maxValue = 2 }))
        std::cout << value << ' ';
    std::cout << '\n';

    // You own the generator, so a seed repeats the same order on the same standard library.
    std::mt19937 rng{ 42 };
    auto         shuffled = DataSetBuilder::buildShuffled<int>(config, rng);
    std::cout << std::boolalpha << "same values: " << std::ranges::is_permutation(shuffled, ascending) << '\n';

    // count is clamped to [minCount, maxCount].
    std::cout << DataSetConfig{ .count = 1 }.effectiveCount() << ' ' << DataSetConfig{ .count = 10000 }.effectiveCount() << '\n';

    const auto recording = record<int>(AlgorithmType::QuickSort, shuffled);
    std::cout << "recorded " << recording.initial.size() << " values\n";
}
```

Output:

```text
1 15 29 43 57 71 85 100
1 1.25 1.5 1.75 2
same values: true
2 4096
recorded 8 values
```

## Step by step

> `const DataSetConfig config{ .count = 8, .maxValue = 100 };`

Fields you leave out keep their defaults.

> `const auto ascending = DataSetBuilder::build<int>(config);`

Eight integers from 1 to 100, already sorted. The same config always gives the same vector.

> `for (const double value : DataSetBuilder::build<double>({ .count = 5, .maxValue = 2 }))`

With a floating point type the steps are fractional.

> `auto         shuffled = DataSetBuilder::buildShuffled<int>(config, rng);`

The builder has no random generator of its own. You pass one, so you control the seed. The order for a given seed can differ between standard libraries.

> `std::cout << DataSetConfig{ .count = 1 }.effectiveCount() << ' ' << DataSetConfig{ .count = 10000 }.effectiveCount() << '\n';`

`effectiveCount()` is the number of values that will be built: `count` kept inside `[minCount, maxCount]`. Raise `maxCount` if you need more than 4096.

---

<div align="center">

[← Errors and logging](07-errors-logging.md) &nbsp;•&nbsp; [Guide →](README.md)

</div>
