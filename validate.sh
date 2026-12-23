#!/bin/sh
# Every CI check. Needs `blood`, `wasmtime`, and `wasm-ld`.
set -eu
cd "$(dirname "$0")"

blood build rossetto.compiler.main -o build/rossetto
for config in example/rossetto.json conformance/messages.json conformance/languages.json conformance/numbers.json; do
  ./build/rossetto "$config"
done

blood check
blood lint
blood test

blood build rossetto.conformance --target wasm32-unknown-unknown --emit cdylib -o build/conformance.wasm
mismatches=$(wasmtime run --invoke mismatch_count build/conformance.wasm)
echo "wasm: $mismatches outputs differ from JavaScript's"
[ "$mismatches" = 0 ]
