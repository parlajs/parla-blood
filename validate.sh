#!/bin/sh
# Every CI check but the site's. Needs `blood`, `wasmtime`, and `wasm-ld`.
set -eu
cd "$(dirname "$0")"

blood check
lint=$(blood lint 2>&1) || { echo "$lint"; exit 1; }
echo "$lint"
# It exits with 0 where all it has is advice
case $lint in *'lint['*) exit 1 ;; esac
blood test
./refusals/check.sh
./limits/check.sh

blood build parla.conformance --target wasm32-unknown-unknown --emit cdylib -o build/conformance.wasm
mismatches=$(wasmtime run --invoke mismatch_count build/conformance.wasm)
echo "wasm: $mismatches outputs differ from JavaScript's"
[ "$mismatches" = 0 ]
