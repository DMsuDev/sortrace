<p align="center">
  <a href="../../README.md">Home</a> •
  <b>Guide</b> •
  <a href="../INSTALL.md">Installation</a> •
  <a href="../ARCHITECTURE.md">Architecture</a> •
  <a href="../EXTENDING.md">Extending</a>
</p>

# Sortrace guide

This guide teaches the library one behaviour at a time. Each page explains what happens, shows a complete program with its output, and then walks through the lines that use Sortrace.

## The idea

Sorting and showing the sort are two separate phases.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../images/pipeline-dark.svg">
    <img src="../images/pipeline-light.svg" alt="From algorithm to playback" width="95%">
  </picture>
</p>

1. Record. An algorithm runs once over your data. Every comparison, swap, write and mark becomes an `Operation`, and the whole list is a `Recording<T>`.
2. Replay. A `Playback<T>` applies those operations to its own copy of the data, forward or backward. The algorithm does not run again.

Everything lives in the `sortrace` namespace, and `<sortrace/sortrace.hpp>` includes all of it.

## Two ways to record

Both give you the same `Recording<T>`. They differ in who waits.

|                  | `record()`                              | `Session<T>`                                              |
| :--------------- | :-------------------------------------- | :-------------------------------------------------------- |
| Runs             | To completion, in one call              | In slices, one `compute()` call at a time                 |
| Returns          | `Recording<T>` by value                 | `shared_ptr<const Recording<T>>` when done                |
| Reports failures | Exceptions                              | `std::expected<Progress, ComputeError>`                   |
| Large inputs     | No limit, the caller just waits         | A blocking call is refused above 4096 elements by default |
| Use it for       | Command line tools, tests, small inputs | UI loops, games, comparing runs                           |

## Pages

| Page                                              | You will learn                                     |
| :------------------------------------------------ | :------------------------------------------------- |
| [1. Recording a run](01-record.md)                | `record()`, operations, statistics.                |
| [2. Replaying a run](02-playback.md)              | Stepping both ways, states, timed playback.        |
| [3. Incremental execution](03-session.md)         | `Session` and time budgets.                        |
| [4. Marks](04-marks.md)                           | Following pivots and minimums through a run.       |
| [5. Your own types](05-custom-types.md)           | Comparators, structs and other orders.             |
| [6. Your own algorithms](06-custom-algorithms.md) | Writing an algorithm without changing the library. |
| [7. Errors and logging](07-errors-logging.md)     | What can fail and how you find out.                |
| [8. Test datasets](08-datasets.md)                | `DataSetBuilder` for sample inputs.                |

Read 1, 2 and 3 in order. The rest stand on their own.

## Running the programs

Every complete program in this guide uses only Sortrace and the standard library. To run one, save it as a `.cpp` file and link it with `sortrace::sortrace` (see [Installation](../INSTALL.md)).

The version of the library is available as `sortrace::kVersionMajor`, `kVersionMinor` and `kVersionPatch`.

---

<div align="center">

[Home](../../README.md) &nbsp;•&nbsp; [Recording a run →](01-record.md)

</div>
