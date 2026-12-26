#!/bin/sh
# 計算の準備。リポジトリの中で1回だけ動かす:  sh docs/progress/beat-quest-after-trial-design/tools/setup.sh
# 要る物: git・patch・node 22(ほかの部品は要らない)。本体のファイルは書き換えない。/tmp に写しを作る
set -e
BODY=c07b11b3834eca82080c9da1db9f8aed7ff2425f   # 本体(main・2026-12-26 10:08)
PERK=c2a926ff                                  # アビリティの新しい数字(枝 claude/beat-quest-perk-124 の途中)
HERE=$(cd "$(dirname "$0")" && pwd); cd "$(git rev-parse --show-toplevel)"
git cat-file -e $PERK 2>/dev/null || git fetch origin claude/beat-quest-perk-124
mkdir -p /tmp/bq3 /tmp/w3 /tmp/w4
git archive $BODY monster-hero/src/parts monster-hero/data tools/masmon-battle tools/mode | tar -x -C /tmp/bq3
git show $PERK:monster-hero/src/parts/39-beat-quest-talent.jsx > /tmp/bq3/monster-hero/src/parts/39-beat-quest-talent.jsx
(cd /tmp/bq3 && patch -p1 < "$HERE/measure.patch")   # 周回と防具の計算を、道具から呼べるようにする(写しだけ)。防具の新しい育ち方は「入」で計算
cp "$HERE"/w3/* /tmp/w3/; cp "$HERE"/w4/* "$HERE"/out/sc_*.json /tmp/w4/
echo "できた。次は README の「計算をもう一度回す打ち方」へ"
