#!/bin/sh
# Runs the desktop on the real screen of this machine, plays a session to it, and gives the screen back.
# usage: screen.sh <folder with angular, hand, host.js and libseat.so.1> <out dir>, as root. Needs seatd and foot.
#   PRETEND=HDMI-A-1  a monitor that is not there, on this port, until the test ends
#   SCENES=1          the 13 scenes in place of the session
#   DESK_SCALE, DESK_MODE, DESK_OUTPUT as in the README
# The desktop is a passing user without a home, so it cannot read anybody's files. Every part has a time limit of
# its own, so that the screen comes back even when this script is killed.
set -e
here=$(cd "$(dirname "$0")" && pwd) from=$(cd "$1" && pwd) limit=${LIMIT:-240}
mkdir -p "$2"; out=$(cd "$2" && pwd)
console=8 kept=/var/lib/relief-test card=/sys/class/drm/card0
# The kernel's own setting for the description of a monitor. It also works when the kernel is locked down.
setting=/sys/module/drm/parameters/edid_firmware described=/lib/firmware/edid/relief-test.bin
[ "$(id -u)" = 0 ] || { echo "needs root"; exit 1; }
for unit in relief-desk relief-seat; do
  ! systemctl is-active -q $unit || { echo "$unit still runs"; exit 1; }
done
before=$(sed s/tty// /sys/class/tty/tty0/active)

finish() {
  trap - EXIT INT TERM HUP
  systemctl stop relief-desk relief-seat 2>/dev/null || true
  "$kept/hand" "console:$before" || true
  if [ -n "$PRETEND" ]; then
    # A zero byte makes the setting empty again.
    printf '\0' >"$setting" || true
    rm -f "$described"; [ -z "$folder" ] || rmdir "$folder" || true
    echo detect >"$card-$PRETEND/status" || true
  fi
  rm -rf "$kept"
  echo "back on tty$(sed s/tty// /sys/class/tty/tty0/active)"
}

rm -rf "$kept"; mkdir -m 755 "$kept"; mkdir -m 777 "$kept/shots"
cp "$from/angular" "$from/hand" "$from/host.js" "$from/libseat.so.1" "$kept/"
trap finish EXIT INT TERM HUP
if [ -n "$PRETEND" ]; then
  problem=
  [ "$(cat "$card-$PRETEND/status")" = disconnected ] || problem="$PRETEND is in use"
  [ -w "$setting" ] || problem="this kernel cannot be told about a monitor"
  [ -z "$(cat "$setting" 2>/dev/null)" ] || problem="somebody has described a monitor already"
  [ -z "$problem" ] || { echo "$problem"; PRETEND=; exit 1; }
  folder=; [ -d /lib/firmware/edid ] || { folder=/lib/firmware/edid; mkdir "$folder"; }
  python3 "$here/edid.py" "$described"
  printf %s "$PRETEND:edid/relief-test.bin" >"$setting"
  echo on >"$card-$PRETEND/status"
  sleep 1
  echo "$PRETEND: $(cat "$card-$PRETEND/status"), $(head -1 "$card-$PRETEND/modes")"
fi

# Away from the login prompt, so that nothing typed here gets there.
"$kept/hand" "console:$console"
systemd-run -q --collect --unit=relief-seat -p RuntimeMaxSec=$((limit + 20)) \
  -p ExecStopPost="-$kept/hand console:$before" seatd -g video
sleep 1; port=${DESK_OUTPUT:-$PRETEND}
[ -n "$SCENES" ] && set -- DESK_SCENES || set -- DESK_SHOTS
systemd-run -q --collect --unit=relief-desk -p RuntimeMaxSec=$((limit + 10)) -p DynamicUser=yes -p ProtectHome=yes \
  -p ReadWritePaths=$kept/shots \
  -p SupplementaryGroups="video render" -p RuntimeDirectory=relief-desk -p RuntimeDirectoryMode=0700 \
  -p StandardOutput="append:$kept/log" -p StandardError="append:$kept/errors" \
  -E LD_LIBRARY_PATH=$kept -E XDG_RUNTIME_DIR=/run/relief-desk -E HOME=/run/relief-desk -E SHELL=/bin/bash -E LC_ALL=C.UTF-8 \
  -E LIBSEAT_BACKEND=seatd -E DESK_STATS=1 -E DESK_NOW=1 -E DESK_SECONDS="$limit" -E DESK_SCALE="${DESK_SCALE:-2}" \
  ${DESK_MODE:+-E DESK_MODE="$DESK_MODE"} ${port:+-E DESK_OUTPUT="$port"} -E "$1=$kept/shots" \
  "$kept/angular" "$kept/host.js"
sleep 6
pid=$(systemctl show -P MainPID relief-desk)
if [ "$pid" = 0 ]; then
  echo "the desktop did not start"
elif [ -n "$SCENES" ]; then
  while systemctl is-active -q relief-desk; do sleep 1; done
else
  ln -sf "$kept/log" "$out/screen.log"
  REAL=$pid HAND=kernel PATH="$kept:$PATH" sh "$here/../compare/session.sh" screen "$out" || true
  # And a mouse that says how far it went, not where it is.
  HAND=kernel "$kept/hand" 640,400 +60,-40 +60,-40 500 print 700 || true
  rm -f "$out/screen.log"
fi
cp "$kept/log" "$out/screen.log"; cp "$kept/errors" "$out/screen.errors"
cp "$kept"/shots/*.ppm "$out/" 2>/dev/null || echo "no pictures"
