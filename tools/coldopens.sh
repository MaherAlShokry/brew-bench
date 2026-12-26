#!/bin/sh
# First openings on the emulator (#476: now and then the app stopped responding as it opened on Android 12). Prints how
# long the main thread was stuck in each (Android's own "Skipped N frames", 60 a second), for the app and for single
# pages in a plain web view (PageActivity.java, in the test's own package): ours, and ours without the steps that fixed it.
# coldpages.py writes more to compare with (no shadows or drawings, nothing visible). Used by .github/workflows/widgets.yml.
P=io.github.maheralshokry.brewbench; T=$P.test
# (Read first: each opening below clears the log.)
adb logcat -d | grep -A 14 "ANR in $P" | cut -c1-220
adb root; sleep 3; adb wait-for-device
python3 tools/coldpages.py www
python3 -m http.server 8123 --directory www > /dev/null 2>&1 & S=$!
sleep 1; adb reverse tcp:8123 tcp:8123
# Animations on, as on a phone: with them off the web view asks for less motion, and the opening scene isn't played.
for k in window_animation_scale transition_animation_scale animator_duration_scale; do adb shell settings put global $k 1; done
start() { adb shell pm clear $1 > /dev/null; adb logcat -c; adb shell am start -W -n "$1/$P.$2" ${3:+-d "http://localhost:8123/$3.html"} > /dev/null; }
open() { # label, package, activity, page
  start $2 $3 $4; sleep 9
  adb logcat -d -v epoch --pid="$(adb shell pidof -s $2 | tr -d '\r')" > one.txt
  echo "$1: $(awk '/^ *[0-9]+\.[0-9]+ /{t=$1; if(!z) z=t} /Skipped [0-9]+ frames/{match($0,/Skipped [0-9]+/); n=substr($0,RSTART+8,RLENGTH-8); printf "[stuck %d ms to %.1f] ", n*16.7, t-z} /"BB /{match($0,/"BB [0-9]+ [^"]*/); m=substr($0,RSTART+4,RLENGTH-4); sub(/^[0-9]+ /,"",m); printf "%.1f %s; ", t-z, m}' one.txt)"
}
for i in 1 2 3 4; do
  open "app $i" $P MainActivity
  # (The first page after the app was slow to begin, so that's a blank one.)
  for p in blank ours all-at-once; do open "page $p $i" $T PageActivity $p; done
done
kill $S
