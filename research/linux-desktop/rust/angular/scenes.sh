#!/bin/sh
# Plays the 13 scenes of the score on the finished program. Pictures land in dist/scenes.
# usage: scenes.sh [density]. At 1 a tile is 4 pixels in place of 3, so the same desktop needs a larger window.
# GPU=1 draws with the graphics card. OUT names another folder in dist.
# Run `compare/run.sh` or `bundle.sh` and a build first.
cd "$(dirname "$0")/../.."
density=${1:-2}
[ "$density" = 1 ] && mode=1707x1067 || mode=2560x1600
out=${OUT:-scenes}
mkdir -p dist/$out
[ -z "$GPU" ] || card='--device /dev/dri/renderD128 -e GPU=1'
docker run --rm $card -e DESK_NOW=1 -e DESK_SCALE=$density -e MODE=$mode -e DESK_SCENES=/dist/$out -v "$PWD/dist:/dist" relief-rust sh -c '
  mkdir -p "$XDG_RUNTIME_DIR"
  export WLR_BACKENDS=headless WLR_LIBINPUT_NO_DEVICES=1
  if [ -n "$GPU" ]; then export WLR_RENDERER=gles2 WLR_RENDER_DRM_DEVICE=/dev/dri/renderD128
  else export WLR_RENDERER=pixman LIBGL_ALWAYS_SOFTWARE=1; fi
  exec cage -s -- sh -c "wlr-randr --output HEADLESS-1 --custom-mode $MODE; sleep 1; exec /dist/angular /dist/host.js"'
