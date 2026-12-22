#!/bin/sh
# Measures the options on the graphics card of a Linux machine that has only Docker. It takes no screen, and
# leaves nothing outside Docker and this repository. usage: machine.sh, as someone who may use Docker.
# Pictures and logs land in dist/. After it, `table.mjs dist/compare angular rewrite …` prints the medians.
set -e
cd "$(dirname "$0")/../../../.."
docker run --rm -v "$PWD:/repo" -w /repo -e NG_CLI_ANALYTICS=false node:26-trixie-slim sh -ec '
  npm ci --no-audit --no-fund --loglevel=error
  npx ng build
  cd research/linux-desktop; mkdir -p dist; sh rust/angular/bundle.sh dist/host.js'
cd research/linux-desktop
GPU=1 BUNDLED=1 sh rust/compare/run.sh ../../dist/relief/browser
GPU=1 OUT=scenes-gpu sh rust/angular/scenes.sh
OUT=scenes-cpu sh rust/angular/scenes.sh
docker run --rm -v "$PWD:/desk:ro" -w /desk node:26-trixie-slim sh -c '
  node rust/compare/table.mjs dist/compare angular rewrite angular-page browser-page angular-normal
  node score/pictures.mjs dist/scenes-cpu dist/scenes-gpu'
grep -h "drawn by" dist/compare/*.log | sort | uniq -c
