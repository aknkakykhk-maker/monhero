#!/bin/bash
# 素材を全部撮り直す: SITE=<写し> OUT=<出す先> bash shoot-all.sh [組…]    組 = bg(背景が映る物) ui(背景に関係ない物) play(演奏) boss(ボスの技) arm(武器の技)。何も書かなければ全部
#   2本ずつ並べて走る。1本ずつ <OUT>/log/<名前>.txt に結果。最後に「エラー」と「ERR」を数える。続けて build.py plan.json
cd "$(dirname "$0")" || exit 1; export NODE_PATH=${NODE_PATH:-$(npm root -g)}; : "${SITE:?写しの場所}" "${OUT:?出す先}"; mkdir -p "$OUT/log"; W=${*:-bg ui play boss arm}; L=()
V=432x768; Y=844x390
for w in $W; do case $w in
  bg)   L+=("gattai-t01|g|VIEW=$V EP=4|combo.js t01" "gattai-d01|g|VIEW=$V EP=5|combo.js d01" "gattai-d02|g|VIEW=$V EP=7|combo.js d02" "map|u|VIEW=$V DONE=3|ui.js map");;
  ui)   L+=("story-bell|s|VIEW=$V LEAD=0|story.js story-bell bq_ch1_ep1_prologue 5 4" "story-king|s|VIEW=$V LEAD=0|story.js story-king bq_ch1_ep1_mid 3 4" "story-field|s|VIEW=$V LEAD=0|story.js story-field bq_ch1_ep2_start 1 4" "starter|u|VIEW=$V DONE=3|ui.js starter" "gear|u|VIEW=$V DONE=9 GEAR=full EXP=5000|ui.js gear" "forge|u|VIEW=$V DONE=9 GEAR=full EXP=5000|ui.js forge");;
  # 演奏の相手: 第2話=Monster Hero / 第3話=Emerald Rush / 第6話=Glass Crown / 第9話=Rebellion(窓口 12/25)。技と5番目の相手は、曲が動く枝で決めて、ここを直す
  play) L+=("play1|p|VIEW=$Y|play.js play1 2 1 ひっかき" "play2|p|VIEW=$Y EXP=2600|play.js play2 3 1 雷撃" "guard|p|VIEW=$Y|play.js guard 6 2 防御" "play4|p|VIEW=$Y EXP=5000|play.js play4 9 1 影撃" "play5|p|VIEW=$Y EXP=2600 XS=88,100,100 TAIL=60|play.js play5 9 0 ガッチョ");;
  boss|arm) echo "まだ書いていない組: $w(技の直しが全部入ってから、撮る技を決める)";;
esac; done
export LOG="$OUT/log" TOP="$OUT"
one(){ IFS='|' read -r n d e c <<< "$1"; (export $e OUT="$TOP/$d"; timeout 900 node $c) > "$LOG/$n.txt" 2>&1; echo "$n コード$? $(tail -1 "$LOG/$n.txt" | cut -c1-150)"; }; export -f one
printf '%s\n' "${L[@]}" | xargs -d '\n' -P "${JOBS:-2}" -I{} bash -c 'one "{}"'; echo "ERR の数: $(grep -l '^ERR' "$OUT"/log/*.txt 2>/dev/null | wc -l)"
