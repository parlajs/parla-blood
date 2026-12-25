#!/bin/sh
# Compiles the demo's messages for the browser, and copies the images. Needs `blood` and `wasm-ld`.
set -eu
cd "$(dirname "$0")/.."
mkdir -p site/public
cp .github/assets/icon.svg .github/assets/socialImage.png site/public/
blood build demo --target wasm32-unknown-unknown --emit cdylib -o site/public/demo.wasm
