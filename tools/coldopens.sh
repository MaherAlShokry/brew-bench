#!/bin/sh
# Ten first openings of the app on the emulator (#476: now and then it stopped responding as it opened on Android 12).
# Prints how long the main thread was stuck in each (Android's own "Skipped N frames"), and when Android gives up on the
# app, what its main, drawing and page threads were doing. Used by .github/workflows/widgets.yml.
P=io.github.maheralshokry.brewbench
adb root; sleep 3; adb wait-for-device
adb shell 'rm -f /data/anr/*'
for k in window_animation_scale transition_animation_scale animator_duration_scale; do adb shell settings put global $k 1; done
for i in 1 2 3 4 5 6 7 8 9 10; do
  adb shell pm clear $P > /dev/null
  adb shell am start -W -n $P/.MainActivity | grep TotalTime | sed "s/^/open $i: /"
  sleep 7
  adb logcat -d --pid="$(adb shell pidof -s $P)" | grep -E 'Skipped [0-9]+ frames|Davey|tile memory' | cut -c1-200 | sort | uniq -c -f 6 | sort -rn | head -4
done
adb logcat -d | grep -A 14 "ANR in $P" | cut -c1-220
for f in $(adb shell ls /data/anr); do
  echo "== $f"; adb shell cat "/data/anr/$f" | tr -d '\r' | awk 'BEGIN{RS=""} /^----- pid/{n++} n<2 && /^"(main|RenderThread|Chrome_InProcGp|JavaBridge)/' | cut -c1-200 | head -160
done
for k in window_animation_scale transition_animation_scale animator_duration_scale; do adb shell settings put global $k 0; done
