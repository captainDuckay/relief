#!/bin/sh
# Plays the 13 scenes of the score on the finished program. Pictures land in dist/scenes.
# usage: scenes.sh [density]. At 1 a tile is 4 pixels in place of 3, so the same desktop needs a larger window.
# Run `compare/run.sh` or `bundle.sh` and a build first.
cd "$(dirname "$0")/../.."
density=${1:-2}
[ "$density" = 1 ] && mode=1707x1067 || mode=2560x1600
mkdir -p dist/scenes
docker run --rm -e DESK_NOW=1 -e DESK_SCALE=$density -e MODE=$mode -e DESK_SCENES=/dist/scenes -v "$PWD/dist:/dist" relief-rust sh -c '
  mkdir -p "$XDG_RUNTIME_DIR"
  export WLR_BACKENDS=headless WLR_LIBINPUT_NO_DEVICES=1 WLR_RENDERER=pixman LIBGL_ALWAYS_SOFTWARE=1
  exec cage -s -- sh -c "wlr-randr --output HEADLESS-1 --custom-mode $MODE; sleep 1; exec /dist/angular /dist/host.js"'
