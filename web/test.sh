#!/usr/bin/env bash
# Runs the binding tests against web/dist (build first with web/build.sh), in the same image as the build.
set -euo pipefail
cd "$(dirname "$0")/.."
if command -v emcc > /dev/null; then exec node --test 'web/test/*.test.mjs'; fi
root="$(pwd -W 2> /dev/null || pwd)"
MSYS_NO_PATHCONV=1 exec docker run --rm -v "$root:/src" -w /src emscripten/emsdk:7.0.5 node --test 'web/test/*.test.mjs'
