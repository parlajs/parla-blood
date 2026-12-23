#!/bin/sh
# Every CI check. Needs `blood`, `wasmtime`, and `wasm-ld`, by default the one in a Rust toolchain.
set -eu
cd "$(dirname "$0")"

blood build vena.compiler.main -o build/vena
for config in example/vena.json conformance/messages.json conformance/languages.json conformance/numbers.json; do
  ./build/vena "$config"
done

blood check
blood lint
blood test

: "${BLOOD_WASM_LD:=$(rustc --print target-libdir)/../bin/gcc-ld/wasm-ld}"
export BLOOD_WASM_LD
blood build vena.conformance --target wasm32-unknown-unknown --emit cdylib -o build/conformance.wasm
mismatches=$(wasmtime run --invoke mismatch_count build/conformance.wasm)
echo "wasm: $mismatches outputs differ from JavaScript's"
[ "$mismatches" = 0 ]
