// Copyright (c) 2026 Dayron Mustelier (@DMsuDev)
// SPDX-License-Identifier: MIT

// The example views (examples/common) must handle any data the library accepts.

#include "common/format.hpp"
#include "common/heatmap.hpp"
#include "common/render.hpp"

#include <sortrace/sortrace.hpp>

#include <gtest/gtest.h>

#include <algorithm>
#include <string>
#include <vector>

using namespace sortrace;
using namespace sortrace::examples;

namespace {

const RenderOptions kPlain{ .title = "edge", .color = false };

auto frameLines(const Playback<int>& playback)
{
    return std::ranges::count(renderFrame(kPlain, playback), '\n');
}

} // namespace

TEST(ExampleViews, EmptyDataStillDrawsAFullFrame)
{
    Playback<int> playback;
    ASSERT_TRUE(playback.load(recordShared<int>(AlgorithmType::QuickSort, std::vector<int>{})).has_value());

    EXPECT_EQ(frameLines(playback), kFrameLines);
    EXPECT_EQ(renderHeatmap(playback, false), "  \n");
}

TEST(ExampleViews, ValuesOfZeroOrBelowStillDraw)
{
    Playback<int> playback;
    ASSERT_TRUE(playback.load(recordShared<int>(AlgorithmType::InsertionSort, std::vector<int>{ 0, -3, 5, 0 })).has_value());

    do
    {
        EXPECT_EQ(frameLines(playback), kFrameLines);
        EXPECT_FALSE(renderHeatmap(playback, true).empty());
        EXPECT_FALSE(renderHeatmap(playback, false).empty());
    } while (playback.stepForward());
}

TEST(ExampleViews, AnUnknownOperationIsDescribedSafely)
{
    EXPECT_EQ(describe(Operation<int>{ .type = static_cast<OperationType>(99) }), "Unknown operation");
}
