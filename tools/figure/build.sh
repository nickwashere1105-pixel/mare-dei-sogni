#!/bin/sh
# builds figure.wasm from figure.c (needs: pip install ziglang). Run it from the root of the repository
python3 -m ziglang cc -target wasm32-freestanding -O3 -ffast-math -mcpu=generic+simd128+bulk_memory -nostdlib -Wl,--no-entry -Wl,--export-memory -Wl,-z,stack-size=262144 -o figure.wasm tools/figure/figure.c
