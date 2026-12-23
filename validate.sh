#!/bin/sh
# Every CI check. Needs `blood`, `wasmtime`, and `wasm-ld`.
set -eu
cd "$(dirname "$0")"

blood build parla.compiler.main -o build/parla
for config in example/parla.json conformance/messages.json conformance/languages.json conformance/numbers.json; do
  ./build/parla "$config"
done

blood check
blood lint
blood test

blood build parla.conformance --target wasm32-unknown-unknown --emit cdylib -o build/conformance.wasm
mismatches=$(wasmtime run --invoke mismatch_count build/conformance.wasm)
echo "wasm: $mismatches outputs differ from JavaScript's"
[ "$mismatches" = 0 ]
