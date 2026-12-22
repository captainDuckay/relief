#!/bin/sh
# Compiles the whole desktop to one native program with Porffor ($PORF), and runs it beside Node and QuickJS ($QJS).
# All three should print the same hash per scene; QuickJS writes dates differently, for lack of Intl.
set -e
cd "$(dirname "$0")/.."
WORK=${WORK:-./dist}
mkdir -p "$WORK/aot"
WORK=$(cd "$WORK" && pwd)
node build.mjs "$WORK/desk" --minify > /dev/null
../../node_modules/.bin/esbuild aot/whole.mjs --bundle --format=iife --alias:desk="$WORK/desk/desk.js" \
  --outfile="$WORK/aot/whole.js" --target=es2022 --log-level=error
node aot/freeze.mjs "$WORK/aot/whole.js"
echo node; node "$WORK/aot/whole.js"
if [ -n "$QJS" ]; then echo quickjs; "$QJS" "$WORK/aot/whole.js"; fi
if [ -n "$PORF" ]; then echo porffor; "$PORF" "$WORK/aot/whole.js" -o "$WORK/aot/whole"; "$WORK/aot/whole"; fi
