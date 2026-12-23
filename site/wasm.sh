#!/bin/sh
# Compiles the demo's messages for the browser. Needs `blood` and `wasm-ld`.
set -eu
cd "$(dirname "$0")/.."
blood build demo --target wasm32-unknown-unknown --emit cdylib -o site/public/demo.wasm
