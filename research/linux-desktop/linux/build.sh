#!/bin/sh
# Builds the desktop for Linux: `build.sh <outdir>` on the host, with the compiler in $PORF.
# Leaves libdesk.so and relief-desk (one native program, no JavaScript engine) in <outdir>.
set -e
cd "$(dirname "$0")/.."
out=$(mkdir -p "$1" && cd "$1" && pwd)
node build.mjs "$out" --shell --minify
../../node_modules/.bin/esbuild linux/host.mjs --bundle --format=esm --alias:desk="$out/desk.js" '--external:node:*' \
  --outfile="$out/host.mjs" --target=es2022 --log-level=error
cp linux/desk.c "$out/"
node kernels/compile.mjs kernels/kernels.ts "$out/kernels.c"
docker run --rm -v "$out":/out -v "$PORF":/porf:ro -v relief-porffor-cache:/root/.cache -w /out relief-desk sh -ec '
  protocols=$(pkg-config --variable=pkgdatadir wayland-protocols)
  mkdir -p /tmp/p
  wayland-scanner server-header $protocols/stable/xdg-shell/xdg-shell.xml /tmp/p/xdg-shell-protocol.h
  cc -O3 -ffp-contract=off -shared -fPIC -I/tmp/p desk.c kernels.c -o libdesk.so $(pkg-config --cflags --libs wlroots-0.18 wayland-server xkbcommon libdrm pixman-1) -lm
  /porf host.mjs -o relief-desk
  ls -l relief-desk libdesk.so'
