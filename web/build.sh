#!/usr/bin/env bash
# Builds web/dist/sortrace.js and sortrace.wasm from web/src/bindings.cpp and the headers in include/.
# Uses em++ when it is on PATH, otherwise the pinned Emscripten Docker image.
#
#   bash web/build.sh                 build only (what CI runs)
#   bash web/build.sh --serve [port]  build, then serve web/ on http://localhost:<port>/ (default 8000)
set -euo pipefail
cd "$(dirname "$0")/.."

IMAGE="emscripten/emsdk:7.0.5"
USAGE="usage: bash web/build.sh [--serve [port]]"

serve=false
port=8000
while (($# > 0)); do
    case "$1" in
        --serve)
            serve=true
            if [[ $# -gt 1 && "$2" != --* ]]; then
                port="$2"
                shift
            fi
            ;;
        *)
            echo "$USAGE" >&2
            exit 2
            ;;
    esac
    shift
done
if ! [[ "$port" =~ ^[0-9]{1,5}$ ]] || ((10#$port < 1 || 10#$port > 65535)); then # 10#: "08" is not octal.
    echo "$USAGE (port must be a number from 1 to 65535)" >&2
    exit 2
fi

if command -v em++ > /dev/null; then
    mkdir -p web/dist
    em++ web/src/bindings.cpp -o web/dist/sortrace.js \
        -std=c++23 -O2 -fexceptions \
        -Wall -Wextra -Wpedantic -Wconversion -Wsign-conversion -Werror \
        -I include -lembind \
        -sMODULARIZE -sEXPORT_ES6 -sEXPORT_NAME=createSortrace \
        -sALLOW_MEMORY_GROWTH -sENVIRONMENT=web,node
    echo "Built web/dist/sortrace.js and web/dist/sortrace.wasm"
else
    root="$(pwd -W 2> /dev/null || pwd)" # Docker on Windows wants D:/..., not /d/...
    user=()
    [[ "$(uname -s)" == Linux ]] && user=(-u "$(id -u):$(id -g)") # So dist/ is not owned by root.
    # No exec and no flags forwarded: the container only builds, the host serves afterwards.
    MSYS_NO_PATHCONV=1 docker run --rm "${user[@]}" -v "$root:/src" -w /src "$IMAGE" bash web/build.sh
fi

if [[ "$serve" == true ]]; then
    python=""
    for candidate in python3 python; do
        # On Windows, python3 can be a Store stub that only prints a message, so check that it runs.
        if command -v "$candidate" > /dev/null && "$candidate" -c "" 2> /dev/null; then
            python="$candidate"
            break
        fi
    done
    if [[ -z "$python" ]]; then
        echo "--serve needs Python 3 (python3 or python on PATH)." >&2
        exit 1
    fi
    # Browsers do not load wasm from file://, so the page needs a server.
    echo "Serving web/ on http://localhost:$port/ (Ctrl+C to stop)"
    exec "$python" -m http.server "$port" --bind 127.0.0.1 -d web
fi
