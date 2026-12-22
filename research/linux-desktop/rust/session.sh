#!/bin/sh
# Runs the desktop inside `cage` without a monitor, as a person would use it. usage: session.sh <dir with desk and hand> <out dir>
bin=$1 out=$2
mkdir -p "$XDG_RUNTIME_DIR"; chmod 700 "$XDG_RUNTIME_DIR"
export WLR_BACKENDS=headless WLR_LIBINPUT_NO_DEVICES=1 WLR_RENDERER=pixman LIBGL_ALWAYS_SOFTWARE=1
cage -- sh -c "sleep 1; exec $bin/desk" >/tmp/desk.log 2>&1 &
for _ in $(seq 40); do [ -S "$XDG_RUNTIME_DIR/wayland-0" ] && break; sleep 0.1; done
export WAYLAND_DISPLAY=wayland-0
wlr-randr --output HEADLESS-1 --custom-mode "${MODE:-2560x1600}"
sleep 3
pid=$(pgrep -x desk)
memory() { awk -v at="$1" '/^Pss:/{printf "%s: %.1f MB\n", at, $2/1024}' "/proc/$pid/smaps_rollup"; }
ticks() { awk '{print $14 + $15}' "/proc/$pid/stat"; }
shot() { sleep 0.5; grim "$out/$1.png"; }
hand() { "$bin/hand" "$@"; }

memory lock; shot rs-lock
from=$(ticks); sleep 10; echo "asleep at the lock screen: $(($(ticks) - from)) of 1000 ticks"
hand 358,486 click 640,400; shot rs-desktop
hand 973,710 click 640,300 2000 '=uname -sr; ps -eo comm,rss --sort=-rss | head -6' 500
memory terminal; shot rs-terminal
echo "dragging a window:" >>/tmp/desk.log
hand 400,140 down 700,300~60 400,200~60 up; shot rs-dragged
hand 747,563 down 847,443~20 up 640,300 300; shot rs-resized
hand 973,710 500; shot rs-dock
hand 973,710 click 100,40; sleep 2; hand 100,40 click 140,100; shot rs-menu
hand 140,219 click 640,400; shot rs-lock-again
memory end
cat /tmp/desk.log
