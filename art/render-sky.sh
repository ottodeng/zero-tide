#!/bin/sh
# Optional: regenerate the packaged sky with a C++17 compiler and Python Pillow.
set -eu
cd "$(dirname "$0")"
mkdir -p tmp
${CXX:-c++} -O3 -ffast-math -std=c++17 -pthread sky.cpp -o tmp/sky
tmp/sky 6144 > tmp/sky.ppm
python3 - <<'PY'
from PIL import Image
Image.open('tmp/sky.ppm').save('panorama.webp',quality=94,method=5)
PY
