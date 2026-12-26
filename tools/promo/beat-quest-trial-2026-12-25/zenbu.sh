#!/bin/bash
# 写し(snap.sh)から、撮影 → 組み → 通しの音と場面 → 音の測り → 字 → 表 → 手本 まで全部: SITE=<写し> W=<作業の置き場> LOGO=<ロゴの png> POSTER=<縦のポスターの png> bash zenbu.sh [撮る組…]
#   組は shoot-all.sh と同じ(何も書かなければ全部)。「toranai」と書くと、撮らずに組む所から。できた物は $W/dekiagari。途中で止まったら、そこで終わる
set -eo pipefail; K="$(cd "$(dirname "$0")" && pwd)"; : "${SITE:?}" "${W:?}" "${LOGO:?}" "${POSTER:?}"; export OUT="$W/out" JOBS="${JOBS:-4}" GAME="$SITE/monster-hero"; D="$W/dekiagari"; mkdir -p "$OUT" "$D/ji"
if [ "$1" != toranai ]; then rm -f "$OUT"/log/*.txt; bash "$K/shoot-all.sh" "$@" | tee "$W/shoot.txt"; ! grep -q 'コード[1-9]' "$W/shoot.txt"; fi
! grep -h '取り逃し' "$OUT"/log/[tw]-play*.txt | grep -v '\[\]'; cd "$K"
python3 kumu.py kumu.json "$OUT" "$OUT/e"
python3 - "$K/plan.json" "$W/plan.json" "$OUT" "$GAME/images/story-bg/bq_op_02_windmill.jpg" "$POSTER" <<'PY'
import json, sys
a, b, base, bg, po = sys.argv[1:]; P = json.load(open(a)); P['base'] = base
for s in P['scenes']:
    for c in s['cuts']:
        if 'still' in c: c['still'] = {'BG': bg, 'POSTER': po}[c['still']]
json.dump(P, open(b, 'w'), ensure_ascii=False)
PY
python3 build.py "$W/plan.json" "$D"
A=$(python3 -c "
import json; P=json.load(open('plan.json')); t=0
for s in P['scenes']:
    for c in s['cuts']:
        if c.get('src','').startswith('e/'): print(c['src'][2:]+'=%.4f'%(t/30), end=' ')
        t+=round(c['sec']*30) if 'still' in c else round(c['to']*30)-round(c['from']*30)")
python3 oto-check.py "$OUT/e" "$D/soundtrack.m4a" $A | tee "$W/oto.txt"
python3 ji.py "$D" "$W/ji.mp4" "$LOGO"; cp "$W"/ji.mp4.d/S*.png "$D/ji/"; rm -f "$D/ji/S01.png"
BASE="$OUT" python3 hyou.py "$D"; echo 全部できた
