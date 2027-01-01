#!/bin/bash
# The emulator's recording of every move (AppFlowsTest "moves recorded"), as frames, from a "Widget pictures" job's log
# (CI prints them there because the run's artifacts can't be downloaded everywhere).
# Usage: tools/ciframes.sh JOB_ID OUT_DIR   (job id from: gh api repos/MaherAlShokry/brew-bench/commits/SHA/check-runs)
# Leaves OUT_DIR/fr/NNNN.jpg (changed frames only), fr/times.txt (each frame's time) and moves.txt (each move's time).
set -e; J=$1; O=$2; mkdir -p "$O"; cd "$O"
gh api "repos/MaherAlShokry/brew-bench/actions/jobs/$J/logs" > job.log
# (GitHub also drops a byte mark and a time inside long lines: left in, they cut the film short.)
LC_ALL=C sed -E 's/\xEF\xBB\xBF//g;s/[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:.]+Z //g' job.log > clean.log
awk '/^BEGIN-TGZ/{f=1;next}/^END-TGZ/{f=0}f' clean.log | LC_ALL=C tr -cd 'A-Za-z0-9+/=' | base64 -d > frames.tgz
tar xzf frames.tgz
grep -o 'move at [0-9]* ms: .*' clean.log > moves.txt || true
echo "$(ls fr/*.jpg | wc -l) frames in $O/fr"; cat moves.txt
