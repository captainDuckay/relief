#!/bin/sh
# Runs a built desktop without a monitor and plays the scripted session; pictures land in <outdir>.
# `run.sh <outdir> [command]`, for example `run.sh dist 'node --experimental-ffi host.mjs'`.
out=$(cd "$1" && pwd)
docker run --rm -t -v "$out":/out -w /out ${NODE_LINUX:+-v "$NODE_LINUX":/usr/local/bin/node:ro} \
  -e DESK_HEADLESS=1 -e WLR_RENDERER=pixman -e DESK_SCRIPT=1 -e DESK_OUT=/out -e DESK_TERMINAL=973,710 -e DESK_TYPE -e DESK_KERNELS \
  relief-desk sh -c "mkdir -p \$XDG_RUNTIME_DIR; chmod 700 \$XDG_RUNTIME_DIR; timeout 90 ${2:-./relief-desk}; echo exit \$?"
