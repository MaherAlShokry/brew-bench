#!/bin/sh
# First openings on the emulator (#476: now and then the app stopped responding as it opened on Android 12). Prints how
# long the main thread was stuck in each (Android's own "Skipped N frames", 60 a second), for the app and for single
# pages in a plain web view (PageActivity.java, in the test's own package): a blank one, ours, and ours with something
# taken out (coldpages.py). Used by .github/workflows/widgets.yml.
P=io.github.maheralshokry.brewbench; T=$P.test
adb root; sleep 3; adb wait-for-device
python3 tools/coldpages.py www
python3 -m http.server 8123 --directory www > /dev/null 2>&1 & S=$!
sleep 1; adb reverse tcp:8123 tcp:8123
for k in window_animation_scale transition_animation_scale animator_duration_scale; do adb shell settings put global $k 0; done
start() { adb shell pm clear $1 > /dev/null; adb shell am start -W -n "$1/$P.$2" ${3:+-d "http://localhost:8123/$3.html"} > /dev/null; }
open() { # label, package, activity, page
  start $2 $3 $4; sleep 7
  adb logcat -d --pid="$(adb shell pidof -s $2 | tr -d '\r')" > one.txt
  echo "$1: main thread stuck for $(sed -n 's/.*Skipped \([0-9]*\) frames.*/\1/p' one.txt | sort -rn | head -4 | awk '{printf "%d ms ", $1*16.7}')"
}
for i in 1 2; do
  open "app $i" $P MainActivity
  for p in blank ours unseen no-bar-shadow no-shadows no-drawings bar-and-drawings no-shadows-or-drawings; do open "page $p $i" $T PageActivity $p; done
done
kill $S
adb logcat -d | grep -A 14 "ANR in $P" | cut -c1-220
