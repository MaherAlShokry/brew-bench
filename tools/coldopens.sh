#!/bin/sh
# First openings on the emulator (#476: now and then the app stopped responding as it opened on Android 12). Prints how
# long the main thread was stuck in each (Android's own "Skipped N frames", 60 a second), for the app with and without
# its opening scene, and for single pages in a plain web view (PageActivity.java, in the test's own package): a blank
# one, ours, and ours with something taken out. What a blank page takes is the emulator, not the app. When Android gives
# up on the app, also what its main, drawing and page threads were doing. Used by .github/workflows/widgets.yml.
P=io.github.maheralshokry.brewbench; V='<meta name="viewport" content="width=device-width">'
adb root; sleep 3; adb wait-for-device
adb shell 'rm -f /data/anr/*'
page() { { cat www/index.html; echo "<style>$2</style>"; } > "www/$1.html"; }
echo "$V<h1>Hello</h1>" > www/blank.html
page ours ''
page ours-unseen 'body>*{visibility:hidden!important}'
page ours-no-drawings 'svg{visibility:hidden!important}'
page ours-no-shadows '*,*::before,*::after{box-shadow:none!important;text-shadow:none!important;filter:none!important;backdrop-filter:none!important}'
python3 -m http.server 8123 --directory www > /dev/null 2>&1 & S=$!
sleep 1; adb reverse tcp:8123 tcp:8123
anim() { for k in window_animation_scale transition_animation_scale animator_duration_scale; do adb shell settings put global $k $1; done; }
open() { # label, package, activity, page
  adb shell pm clear $2 > /dev/null
  t=$(adb shell am start -W -n "$2/$P.$3" ${4:+-d "$4"} | tr -d '\r' | sed -n 's/^TotalTime: //p'); sleep 7
  adb logcat -d --pid="$(adb shell pidof -s $2 | tr -d '\r')" > one.txt
  echo "$1: opened in $t ms, main thread stuck for $(sed -n 's/.*Skipped \([0-9]*\) frames.*/\1/p' one.txt | sort -rn | head -3 | awk '{printf "%d ms ", $1*16.7}'), slowest frame $(sed -n 's/.*Davey! duration=\([0-9]*\)ms.*/\1/p' one.txt | sort -rn | head -1) ms"
}
for i in 1 2 3; do
  anim 1; open "app $i" $P MainActivity
  anim 0; open "app without its opening $i" $P MainActivity
  for p in blank ours ours-unseen ours-no-drawings ours-no-shadows; do open "page $p $i" $P.test PageActivity "http://localhost:8123/$p.html"; done
done
kill $S
adb logcat -d | grep -A 14 "ANR in $P" | cut -c1-220
for f in $(adb shell ls /data/anr | tr -d '\r'); do
  echo "== $f"; adb shell cat "/data/anr/$f" | tr -d '\r' | awk 'BEGIN{RS=""} /^----- pid/{n++} n<2 && /^"(main|RenderThread|Chrome_InProcGp|JavaBridge)/' | cut -c1-200 | head -160
done
