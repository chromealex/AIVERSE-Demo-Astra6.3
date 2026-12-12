#!/bin/bash
set -eo pipefail
cd "$(dirname "$0")"
if ! command -v em++ >/dev/null; then
  for sdk in "${EMSDK_DIR:-$HOME/emsdk}"; do
    if [[ -f "$sdk/emsdk_env.sh" ]]; then
      source "$sdk/emsdk_env.sh" >/dev/null 2>&1
      break
    fi
  done
fi
root="${AIVERSE_ROOT:-$HOME/Projects/AIVERSE}"
em++ hall.cpp -I"$root" -ffile-prefix-map="$root"=AIVERSE -DNDEBUG -std=c++20 -O3 \
  -Wno-c++11-narrowing -sALLOW_MEMORY_GROWTH -sENVIRONMENT=web -sFILESYSTEM=0 \
  -sMODULARIZE -sEXPORT_NAME=Hall -o web/hall.js
