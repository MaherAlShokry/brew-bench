#!/bin/sh
# First openings on the emulator (#476: now and then the app stopped responding as it opened on Android 12). Prints how
# long the main thread was stuck in each (Android's own "Skipped N frames", 60 a second), for the app, the app without
# its opening scene (system animations off), and a bare page in Android's own web view tester: what's left there is the
# emulator, not the app. When Android gives up on the app, also what its main, drawing and page threads were doing.
# Used by .github/workflows/widgets.yml.
P=io.github.maheralshokry.brewbench; W=org.chromium.webview_shell
adb root; sleep 3; adb wait-for-device
adb shell 'rm -f /data/anr/*'
anim() { for k in window_animation_scale transition_animation_scale animator_duration_scale; do adb shell settings put global $k $1; done; }
open() { # label, package, am start arguments
  l=$1; p=$2; shift 2
  adb shell pm clear $p > /dev/null
  t=$(adb shell am start -W "$@" | tr -d '\r' | sed -n 's/^TotalTime: //p'); sleep 7
  adb logcat -d --pid="$(adb shell pidof -s $p | tr -d '\r')" > one.txt
  echo "$l: opened in $t ms, main thread stuck for $(sed -n 's/.*Skipped \([0-9]*\) frames.*/\1/p' one.txt | sort -rn | head -3 | awk '{printf "%d ms ", $1*16.7}'), slowest frame $(sed -n 's/.*Davey! duration=\([0-9]*\)ms.*/\1/p' one.txt | sort -rn | head -1) ms"
}
for i in 1 2 3 4; do
  anim 1; open "app $i" $P -n $P/.MainActivity
  anim 0; open "app without its opening $i" $P -n $P/.MainActivity
  open "bare page $i" $W -a android.intent.action.VIEW -d 'data:text/html,%3Ch1%3EHello%3C/h1%3E' -n $W/.WebViewBrowserActivity
done
adb logcat -d | grep -A 14 "ANR in $P" | cut -c1-220
for f in $(adb shell ls /data/anr | tr -d '\r'); do
  echo "== $f"; adb shell cat "/data/anr/$f" | tr -d '\r' | awk 'BEGIN{RS=""} /^----- pid/{n++} n<2 && /^"(main|RenderThread|Chrome_InProcGp|JavaBridge)/' | cut -c1-200 | head -160
done
