#!/bin/sh
# Compares the errors of `messages.blood` with `expected.txt`; `--write` writes them.
set -eu
cd "$(dirname "$0")/.."
rm -rf build/refusals
mkdir -p build/refusals
cp -R parla refusals build/refusals/
grep toolchain workspace.blood | sed 's/members: \[[^]]*\]/members: ["parla", "refusals"]/' > build/refusals/workspace.blood
(cd build/refusals && blood check 2>&1 || true) | sed -n 's/.*rejected derive_attr: \(.*\) ([A-Za-z0-9]*_for_\([A-Za-z0-9]*\)).*/\2: \1/p' | LC_ALL=C sort -u > build/refusals/got.txt
if [ "${1:-}" = --write ]; then cp build/refusals/got.txt refusals/expected.txt; fi
diff refusals/expected.txt build/refusals/got.txt
