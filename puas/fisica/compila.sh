#!/bin/sh
# Rehace el núcleo físico. Sólo hace falta si cambias fluido.c (clang + lld, sin nada más).
cd "$(dirname "$0")"
F="--target=wasm32 -O3 -ffast-math -fno-builtin-memcpy -fno-builtin-memset -nostdlib -Wl,--no-entry -Wl,--strip-all -Wl,-z,stack-size=65536"
clang $F -msimd128 -mbulk-memory -o fluido.wasm fluido.c
clang $F -o fluido-basico.wasm fluido.c
ls -l *.wasm
