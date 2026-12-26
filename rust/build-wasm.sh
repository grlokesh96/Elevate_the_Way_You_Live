#!/usr/bin/env bash
# Builds the browser WASM module and the optional 3D widget bundle.
#
# Usage: bash rust/build-wasm.sh   (requires the wasm32-unknown-unknown target)
set -euo pipefail
cd "$(dirname "$0")"

OUT=crates/elevora-web/static/wasm
mkdir -p "$OUT"

cargo build --offline --release --target wasm32-unknown-unknown -p elevora-wasm
cp target/wasm32-unknown-unknown/release/elevora_wasm.wasm "$OUT/elevora_core.wasm"

node web/build-css.mjs
node web/build-js.mjs

ls -l "$OUT/elevora_core.wasm" crates/elevora-web/static/elevora.css crates/elevora-web/static/elevora-3d.js
