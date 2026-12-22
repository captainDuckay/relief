#!/bin/sh
# Compares what the library and the Rust port draw. Needs Node and Rust.
set -e
cd "$(dirname "$0")"
mkdir -p dist
vpx parity.ts >dist/typescript.txt
characters=$(sed -n 's/^glyph \(.*\) [0-9]*x[0-9]* [0-9]*$/\1/p' dist/typescript.txt | tr -d '\n')
cargo run -q --release --manifest-path relief/Cargo.toml --example parity -- "$characters" >dist/rust.txt
cmp dist/typescript.txt dist/rust.txt && echo "$(wc -l <dist/rust.txt) drawings, all the same"
