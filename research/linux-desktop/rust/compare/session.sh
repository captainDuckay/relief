#!/bin/sh
# Plays the same minutes of use to any desktop and writes what they cost. usage: session.sh <name> <out dir> <command…>
# Runs in `cage` without a monitor. Needs grim, wlr-randr, and `hand` on the PATH.
# With REAL=<process> it plays to a desktop that already has the real screen. See `../angular/screen.sh`.
name=$1 out=$2; shift 2
mkdir -p "$out"
log="$out/$name.log" table="$out/$name.txt"
: >"$table"
if [ -n "$REAL" ]; then
  root=$REAL
else
  mkdir -p "$XDG_RUNTIME_DIR"; chmod 700 "$XDG_RUNTIME_DIR"
  : >"$log"
  export WLR_BACKENDS=headless WLR_LIBINPUT_NO_DEVICES=1 DESK_STATS=1
  if [ -n "$GPU" ]; then export WLR_RENDERER=gles2 WLR_RENDER_DRM_DEVICE=/dev/dri/renderD128
  else export WLR_RENDERER=pixman LIBGL_ALWAYS_SOFTWARE=1; fi
  cage -s -- sleep 1000 2>/tmp/cage.log &
  for _ in $(seq 40); do [ -S "$XDG_RUNTIME_DIR/wayland-0" ] && break; sleep 0.1; done
  export WAYLAND_DISPLAY=wayland-0
  wlr-randr --output HEADLESS-1 --custom-mode "${MODE:-2560x1600}" --scale "${DENSITY:-1}"
  sleep 1
  "$@" >>"$log" 2>&1 &
  root=$!
  sleep "${WARM:-5}"
fi

# The program with every process it started, except what runs in a terminal.
family() { ps -eo pid=,ppid=,comm= | awk -v root=$root '
  { up[$1] = $2; is[$1] = $3 }
  END { for (p in up) { q = p; ours = 1
    while (q != root && q > 1) { if (is[q] == "foot") ours = 0; q = up[q] }
    if (q == root && ours) print p } }'; }
memory() { for p in $(family); do cat "/proc/$p/smaps_rollup"; done 2>/dev/null | awk '/^Pss:/{n += $2} END{printf "%.1f", n / 1024}'; }
ticks() { for p in $(family); do cat "/proc/$p/stat"; done 2>/dev/null | sed 's/.*) //' | awk '{n += $12 + $13} END{print n + 0}'; }
say() { echo "$1	$2" | tee -a "$table"; }
shot() { sleep 0.7; if [ -n "$REAL" ]; then hand print; else grim "$out/$name-$1.png"; fi; }
# cost <what> <hand arguments…>: processor time and frames of one movement
cost() {
  what=$1; shift
  echo "begin $what" >>"$log"; from=$(ticks)
  hand "$@"; sleep 0.5
  say "$what: processor ms" $((($(ticks) - from) * 10)); echo "end $what" >>"$log"
}

say "processes" "$(family | wc -l)"
say "memory at the lock screen, MB" "$(memory)"; shot lock
from=$(ticks); sleep 10; say "asleep: processor ms in 10 s" $((($(ticks) - from) * 10))
hand 358,486 click 1500 '=ada' 640,400; sleep 2; shot desktop
if [ -z "$NO_PROGRAMS" ]; then
  hand 973,710 click 640,300 2500 '=uname -sr; ls /; echo this is a real terminal' 500
  say "memory with a terminal, MB" "$(memory)"; shot terminal
fi
[ -n "$GRAB" ] || GRAB=400,140
x=${GRAB%,*} y=${GRAB#*,}
cost "drag a window" "$GRAB" down $((x + 300)),$((y + 160))~60 $x,$((y + 60))~60 up; shot dragged
cost "cross the dock" 973,710 200 300,710~60 973,710~60; shot dock
hand 640,300 300 100,40 click 700; shot menu
cost "walk through a menu" 100,60 100,240~40 100,60~40
hand 100,40 click 500
say "memory at the end, MB" "$(memory)"
awk '
  $1 == "begin" { what = substr($0, 7); n = 0; draw = think = late = last = shown = 0; next }
  $1 == "end" { if (n) { k = int(n * .95); if (k < 1) k = 1
      printf "%s: frames\t%d\n%s: drawing, ms per frame\t%.2f\n%s: thinking, ms per frame\t%.2f\n", what, n, what, draw / n, what, think / n
      if (shown) printf "%s: frames that came a refresh or more late\t%d\n", what, late }
    what = ""; next }
  # A gap of more than a few refreshes is a pause in the movement, not a late frame.
  $1 == "shown" { if (what && last && $2 - last > 1 && $2 - last < 7) late++; last = $2; shown++; next }
  $1 == "frame" { if (!first++) printf "first frame, ms\t%d\n", $3; n++; draw += $5; think += $7 }
' "$log" | tee -a "$table"
[ -n "$REAL" ] || kill $root 2>/dev/null
