#!/bin/sh
# Plays the 13 scenes of the score on the finished program, at double density. Pictures land in dist/scenes.
# Run `compare/run.sh` or `bundle.sh` and a build first.
cd "$(dirname "$0")/../.."
mkdir -p dist/scenes
docker run --rm -e DESK_NOW=1 -e DESK_SCALE=2 -e DESK_SCENES=/dist/scenes -v "$PWD/dist:/dist" relief-rust sh -c '
  mkdir -p "$XDG_RUNTIME_DIR"
  export WLR_BACKENDS=headless WLR_LIBINPUT_NO_DEVICES=1 WLR_RENDERER=pixman LIBGL_ALWAYS_SOFTWARE=1
  exec cage -s -- sh -c "wlr-randr --output HEADLESS-1 --custom-mode 2560x1600; sleep 1; exec /dist/angular /dist/host.js"'
