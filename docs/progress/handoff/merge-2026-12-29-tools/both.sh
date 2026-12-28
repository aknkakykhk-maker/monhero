#!/bin/bash
# both.sh <sha> <名前> : 手元の検査と CI を同時に回し、両方の結果を出す
cd /home/user/monhero; S=${MERGE_DIR:?先に export MERGE_DIR=<作業用の場所>}
node tools/build.js --check >/dev/null 2>&1 || { echo "配信物が古い: 先に node tools/build.js"; exit 9; }
(sleep 90; $S/waitci.sh $1; echo "CI rc=$?") > $S/$2.ci.log 2>&1 &
node tools/run-checks.js --changed --parallel 4 > $S/$2.log 2>&1; echo "手元 rc=$? $(git rev-parse --short HEAD)"; grep -E '\] (NG|TIMEOUT)|合計' $S/$2.log; grep -A8 -E '^--- (NG|TIMEOUT)' $S/$2.log | cut -c1-400
wait; grep -v skipped $S/$2.ci.log
