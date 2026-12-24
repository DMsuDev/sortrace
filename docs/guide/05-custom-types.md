<p align="center">
  <a href="../../README.md">Home</a> •
  <a href="README.md">Guide</a> •
  <b>Your own types</b>
</p>

# Your own types

The library works with any value type that can be default constructed and copied (the `SortableValue` concept, which is `std::semiregular`). The order comes from a comparator, so your type needs no `operator<`.

## Behaviour

`Less<T>` is a `std::function<bool(const T&, const T&)>` that answers one question: does `a` go before `b`?

- Return `false` for equal elements. `a <= b` is not a valid comparator.
- Without a comparator, `operator<` is used (`defaultLess<T>()`).
- Merge Sort keeps equal elements in their original order.
- Each operation stores copies of the values it touches. For large objects, sort indices or pointers and compare what they refer to.

## Complete example

```cpp
#include <sortrace/sortrace.hpp>

#include <functional>
#include <iostream>
#include <string>
#include <vector>

using namespace sortrace;

struct Player
{
    std::string name;
    int         score = 0;
};

int main()
{
    const std::vector<Player> players = { { "Ada", 70 }, { "Linus", 90 }, { "Grace", 90 }, { "Alan", 50 } };

    // "a goes before b": higher scores first.
    const Less<Player> byScore = [](const Player& a, const Player& b) { return a.score > b.score; };

    Playback<Player> playback;
    if (!playback.load(record<Player>(AlgorithmType::MergeSort, players, byScore)))
        return 1;

    while (playback.stepForward())
    {
    }
    for (const Player& player : playback.getData())
        std::cout << player.name << ' ' << player.score << '\n';

    // Types with operator< need no comparator. Any other order is still one argument away.
    const std::vector<std::string> words = { "pear", "apple", "fig" };
    const auto run = recordShared<std::string>(AlgorithmType::InsertionSort, words, std::greater<std::string>{});

    Playback<std::string> reversed;
    if (!reversed.load(run))
        return 1;
    while (reversed.stepForward())
    {
    }
    for (const std::string& word : reversed.getData())
        std::cout << word << ' ';
    std::cout << "(" << run->statistics.comparisons << " comparisons)\n";
}
```

Output:

```text
Linus 90
Grace 90
Ada 70
Alan 50
pear fig apple (3 comparisons)
```

## Step by step

> `const Less<Player> byScore = [](const Player& a, const Player& b) { return a.score > b.score; };`

"`a` goes before `b` when its score is higher", so the list comes out from best to worst. Linus and Grace both have 90, and Linus was first in the input.

> `if (!playback.load(record<Player>(AlgorithmType::MergeSort, players, byScore)))`

The comparator is the third argument. `Player` has no `operator<`, so leaving it out does not compile.

> `Playback<Player> playback;`

Playback is a template on the same type. `getData()` gives you `Player` objects, and `valueA` and `valueB` of each operation are `Player` too.

> `const auto run = recordShared<std::string>(AlgorithmType::InsertionSort, words, std::greater<std::string>{});`

A standard function object works as a comparator. `std::greater` reverses the alphabetical order.

> `std::cout << "(" << run->statistics.comparisons << " comparisons)\n";`

The statistics count calls to your comparator that drive a decision, whatever the type.

---

<div align="center">

[← Marks](04-marks.md) &nbsp;•&nbsp; [Your own algorithms →](06-custom-algorithms.md)

</div>
