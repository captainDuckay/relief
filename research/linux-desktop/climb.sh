#!/bin/sh
# Builds the stage and scores it against Chromium. The reference pictures are made once:
#   npx ng build --output-path "$PWD/dist/ng-dist" && node score/chromium.mjs dist/ng-dist/browser dist/ref
# HASH=1, CHECK=1, FULL=1 and KERNELS=<library> are explained in score/stage.mjs.
cd "$(dirname "$0")" || exit 1
WORK=${WORK:-./dist}
mkdir -p "$WORK"
node build.mjs "$WORK/desk" > "$WORK/build.log" 2>&1 || { tail -20 "$WORK/build.log"; exit 1; }
node score/stage.mjs "$WORK/desk/desk.js" "$WORK/ref${DPR:+$DPR}" "$WORK/out" $DPR 2>&1 | tail -"${TAIL:-50}"
