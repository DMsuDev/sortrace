// Copyright (c) 2026 Dayron Mustelier (@DMsuDev)
// SPDX-License-Identifier: MIT

#pragma once

#include "sortrace/core/concepts.hpp"
#include "sortrace/core/mark.hpp"

#include <cstddef>
#include <utility>

namespace sortrace {

/// One thing an algorithm wants to do next. Describe it with `co_yield Step<T>::...`;
/// GeneratorSort performs it through the Recorder. Build steps with the factories, never by hand.
template <SortableValue T>
struct Step
{
    enum class Kind { Compare, Swap, Overwrite, Mark, ClearMark };

    Kind        kind = Kind::Compare;
    std::size_t a    = 0;
    std::size_t b    = 0;
    T           value{};
    bool        aux  = false; // Compare: read from the auxiliary buffer.
    MarkId      markId{};

    /// Compare data[i] with data[j]. No change.
    static Step compare(std::size_t i, std::size_t j)    { return { .kind = Kind::Compare, .a = i, .b = j }; }
    /// Compare aux[i] with aux[j] (merge-style algorithms). No change.
    static Step compareAux(std::size_t i, std::size_t j) { return { .kind = Kind::Compare, .a = i, .b = j, .aux = true }; }
    /// Swap data[i] and data[j].
    static Step swap(std::size_t i, std::size_t j)       { return { .kind = Kind::Swap, .a = i, .b = j }; }
    /// Write @p newValue into data[i].
    static Step overwrite(std::size_t i, T newValue)     { return { .kind = Kind::Overwrite, .a = i, .value = std::move(newValue) }; }
    /// Point mark @p id at data[i]. The mark follows that element through swaps.
    static Step mark(MarkId id, std::size_t i)           { return { .kind = Kind::Mark, .a = i, .markId = id }; }
    /// Remove mark @p id.
    static Step clearMark(MarkId id)                     { return { .kind = Kind::ClearMark, .markId = id }; }
};

} // namespace sortrace
