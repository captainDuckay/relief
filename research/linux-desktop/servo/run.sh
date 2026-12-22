#!/bin/sh
# Inside the container: serves /app, starts Servo without a window and plays the scenes into /out.
cd /app && python3 -I -m http.server 8000 >/tmp/http.log 2>&1 &
cd /servo/servo && ./servoshell --headless --webdriver=7000 --window-size 1280x800 --userscripts=/lab/us $SERVO_ARGS about:blank >/tmp/servo.log 2>&1 &
python3 -I /lab/drive.py /lab/scenes.json /out "http://localhost:8000/?page=os" || tail -20 /tmp/servo.log
for p in $(pgrep servoshell); do awk '/^Pss:/{print "Servo PSS MB", $2/1024}' /proc/$p/smaps_rollup; done
grep -i -m10 'panick\|error' /tmp/servo.log
