#!/bin/sh
# Plays the same session to every way of making the desktop, three times each, and prints the medians.
# usage: run.sh <ng build of the showcase>. Needs Docker, and Node for the bundle and the table.
# GPU=1 draws with the machine's graphics card, not on the processor. It needs no screen. See `machine.sh`.
set -e
cd "$(dirname "$0")/../.."
page=$(cd "$1" && pwd) out=dist/compare
mkdir -p $out
[ -n "$BUNDLED" ] || sh rust/angular/bundle.sh dist/host.js
[ -z "$GPU" ] || card='--device /dev/dri/renderD128 -e GPU=1'
docker build -t relief-rust rust
docker build -t relief-chromium rust/compare
docker run --rm -v "$PWD/rust:/src" -v "$PWD/dist:/dist" -v relief-rust-target:/target \
  -v relief-rust-registry:/root/.cargo/registry relief-rust sh -ec '
    for p in desk hand angular; do (cd /src/$p && cargo build --release); cp /target/release/$p /dist/; done'

# play <name> <image> <docker options> <command…>
play() {
  name=$1 image=$2 options=$3; shift 3
  for i in ${RUNS:-1 2 3}; do
    docker run --rm --shm-size=1g -e DESK_NOW=1 $card $options -v "$PWD/rust/compare:/compare:ro" -v "$PWD/dist:/dist" \
      -v "$page:/page:ro" $image sh -c '
        # Not from the shared folder, which would slow the first start.
        mkdir /tmp/bin; cp /dist/desk /dist/hand /dist/angular /dist/host.js /tmp/bin; PATH=$PATH:/tmp/bin
        (cd /page; exec python3 -m http.server 8000 >/dev/null 2>&1) &
        exec sh /compare/session.sh "$@"' - "$name-$i" /dist/compare "$@" >/dev/null
  done
}
# With a real terminal, and then with only what the page itself has, since a browser cannot host a program.
angular='angular /tmp/bin/host.js'
play angular relief-rust '-e DESK_SCALE=2' $angular
play rewrite relief-rust '-e DESK_SCALE=2' desk
play angular-page relief-rust '-e DESK_SCALE=2 -e NO_PROGRAMS=1 -e GRAB=373,130' $angular
play browser-page relief-chromium '-e DENSITY=2 -e NO_PROGRAMS=1 -e GRAB=373,130 -e WARM=8' \
  chromium --ozone-platform=wayland --no-sandbox --no-first-run --kiosk --user-data-dir=/tmp/user \
  'http://localhost:8000/?page=os'
# The same desktop on a screen of normal density. A tile has 4 pixels there, so it needs a larger window.
play angular-normal relief-rust '-e DESK_SCALE=1 -e MODE=1707x1067' $angular
[ -n "$BUNDLED" ] || node rust/compare/table.mjs $out angular rewrite angular-page browser-page angular-normal
