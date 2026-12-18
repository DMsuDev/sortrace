// Copyright (c) 2026 Dayron Mustelier (@DMsuDev)
// SPDX-License-Identifier: MIT

// Text formatting of library values, shared by the examples.
#pragma once

#include <sortrace/sortrace.hpp>

#include <cstdint>
#include <format>
#include <string>

namespace sortrace::examples {

[[nodiscard]] inline std::string thousands(std::uint64_t value)
{
    std::string digits = std::to_string(value);
    for (std::size_t i = digits.size(); i > 3; i -= 3)
        digits.insert(i - 3, ",");
    return digits;
}

// "Quick Sort" -> "QuickSort": the enumerator name, for the code shown to the user.
[[nodiscard]] inline std::string enumName(AlgorithmType type)
{
    std::string name(toString(type));
    std::erase(name, ' ');
    return name;
}

[[nodiscard]] inline std::string markName(MarkId id)
{
    std::string name(toString(id.role));
    return id.role == MarkRole::Custom ? name + "#" + std::to_string(id.custom) : name;
}

// What an operation does, in one line.
[[nodiscard]] inline std::string describe(const Operation<int>& op)
{
    switch (op.type)
    {
        case OperationType::Compare:
            return std::format("Compare    [{}]={}  vs  [{}]={}", op.indexA, op.valueA, op.indexB, op.valueB);
        case OperationType::Swap:
            return std::format("Swap       [{}] <-> [{}]   ({} and {})", op.indexA, op.indexB, op.valueA, op.valueB);
        case OperationType::Overwrite:
            return std::format("Overwrite  [{}] = {}   (was {})", op.indexA, op.valueA, op.valueB);
        case OperationType::MarkSet:
            return std::format("MarkSet    {} -> [{}]", markName(op.mark), op.indexA);
        case OperationType::MarkClear:
            return "MarkClear  " + markName(op.mark);
        case OperationType::Sorted:
            return "Sorted     the run is over";
    }
    return "Unknown operation";
}

} // namespace sortrace::examples
