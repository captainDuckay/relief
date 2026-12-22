#!/bin/sh
# Builds the desktop and plays a session with it, on a screen of double density. Pictures land in rust/dist. Needs Docker.
set -e
cd "$(dirname "$0")"
mkdir -p dist
docker build -t relief-rust .
docker run --rm -v "$PWD:/src" -v relief-rust-target:/target -v relief-rust-registry:/root/.cargo/registry \
  -e DESK_NOW=2026-12-22T10:00:00 -e DESK_STATS=1 -e DESK_SCALE=${DESK_SCALE:-2} -e MODE \
  ${DESK_TILE:+-e DESK_TILE=$DESK_TILE} ${DESK_AMBIENT:+-e DESK_AMBIENT=1} relief-rust sh -ec '
    for p in desk hand; do (cd /src/$p && cargo build --release); cp /target/release/$p /src/dist/; done
    sh /src/session.sh /src/dist /src/dist'
