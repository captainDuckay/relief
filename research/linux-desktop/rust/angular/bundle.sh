#!/bin/sh
# Bundles the Angular shell and its host for V8. usage: bundle.sh <out.js>
set -e
here=$(cd "$(dirname "$0")" && pwd) desktop=$(cd "$(dirname "$0")/../.." && pwd)
out=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
node "$desktop/build.mjs" "$desktop/dist/shell" --shell --minify
"$desktop/../../node_modules/.bin/esbuild" "$here/host.mjs" --bundle --format=iife --alias:desk="$desktop/dist/shell/desk.js" \
  --banner:js="$(cat "$here/prelude.js")" --outfile="$out" --target=es2022 --minify --log-level=error
