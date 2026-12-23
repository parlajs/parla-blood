#!/bin/sh
# Every CI check but the site's. Needs `blood`, `wasmtime`, and `wasm-ld`.
set -eu
cd "$(dirname "$0")"

blood check
blood lint
blood test
./refusals/check.sh

blood build parla.conformance --target wasm32-unknown-unknown --emit cdylib -o build/conformance.wasm
mismatches=$(wasmtime run --invoke mismatch_count build/conformance.wasm)
echo "wasm: $mismatches outputs differ from JavaScript's"
[ "$mismatches" = 0 ]
