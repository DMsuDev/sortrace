// Copyright (c) 2026 Dayron Mustelier (@DMsuDev)
// SPDX-License-Identifier: MIT

#include <sortrace/sortrace.hpp>

#include <gtest/gtest.h>

#include <format>

// version.hpp is written by hand; CMake's project() version is what packages and releases carry.
TEST(Version, HeaderMatchesTheCMakeProjectVersion)
{
    EXPECT_EQ(std::format("{}.{}.{}", sortrace::kVersionMajor, sortrace::kVersionMinor, sortrace::kVersionPatch),
              SORTRACE_PROJECT_VERSION);
}
