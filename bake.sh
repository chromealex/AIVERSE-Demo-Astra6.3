#!/bin/bash
set -e
cd "$(dirname "$0")"
clang++ -O3 -std=c++20 -ffp-contract=fast -Wno-c++11-narrowing -I"${AIVERSE_ROOT:-$HOME/Projects/AIVERSE}" bake.cpp -o /tmp/depot-bake
time /tmp/depot-bake
"${PYTHON:-python3}" -c 'from PIL import Image;Image.frombytes("RGBA",(2048,2048),open("lightmap.raw","rb").read()).save("web/assets/light.png")'
