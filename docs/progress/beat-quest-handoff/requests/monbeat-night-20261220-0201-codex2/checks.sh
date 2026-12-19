#!/bin/bash
set -u
u=$(cd "$(dirname "$0")" && pwd)
p=0
for test in judgment-rules-lock released-chart-lock released-play-notes-lock sky-flick-mark sky-note-look canvas-geometry mode-sublane-projection mode-slide-sublane node-band mode-lane-feedback sky-reach-adapt;do
  script=tools/mode/rhythm-$test-check.js
  node "$script" >"$u/test-$test.log" 2>&1
  status=$?
  if test "$status" != 0; then p=1;fi
  echo "$status $script"
done
exit "$p"
