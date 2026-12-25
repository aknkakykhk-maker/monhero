#!/bin/bash
# 素材を全部撮り直す: SITE=<写し> OUT=<出す先> bash shoot-all.sh [組…]    組 = bg(背景が映る物) ui(背景に関係ない物) play(演奏) boss(ボスの技) arm(武器の技)。何も書かなければ全部
#   2本ずつ並べて走る。1本ずつ <OUT>/log/<名前>.txt に結果。最後に「エラー」と「ERR」を数える。続けて build.py plan.json
cd "$(dirname "$0")" || exit 1; export NODE_PATH=${NODE_PATH:-$(npm root -g)}; : "${SITE:?写しの場所}" "${OUT:?出す先}"; mkdir -p "$OUT/log"; W=${*:-bg ui play boss arm}; L=()
V=432x768; Y=844x390; I=640x480 # I … タブレットの横画面(4対3)。演奏はこれで撮る。縦の動画の幅いっぱいに置くと、高さが 844x390 の約1.6倍になる
for w in $W; do case $w in
  bg)   L+=("gattai-t01|g|VIEW=$V EP=4|combo.js t01" "gattai-d01|g|VIEW=$V EP=5|combo.js d01" "gattai-d02|g|VIEW=$V EP=7|combo.js d02" "gattai-d05|g|VIEW=$V EP=6|combo.js d05" "map|u|VIEW=$V DONE=3|ui.js map");;
  ui)   L+=("story-bell|s|VIEW=$V LEAD=0|story.js story-bell bq_ch1_ep1_prologue 5 4" "story-king|s|VIEW=$V LEAD=0|story.js story-king bq_ch1_ep1_mid 3 4" "story-field|s|VIEW=$V LEAD=0|story.js story-field bq_ch1_ep2_start 1 4" "starter|u|VIEW=$V DONE=3|ui.js starter" "gear|u|VIEW=$V DONE=9 GEAR=full EXP=5000|ui.js gear" "forge|u|VIEW=$V DONE=9 GEAR=full EXP=5000|ui.js forge");;
  # 演奏の相手: 第2話=Monster Hero / 第3話=Emerald Rush / 第6話=Glass Crown / 第9話=Rebellion(窓口 12/25)。TAKE=曲:流れる所:譜面の並び(所の一覧は secs.js)
  # 1つの演奏につき、t = 上の演奏(叩き終わりの後も続く写し)/ w = 下の技 / k = 下の構え / g = ゲージが満タンになる画面。kumu.py が、1つの縦の画面に組む(社長 r1223-871 案2)
  play) [ -d "$SITE-n" ] || { cp -rl "$SITE" "$SITE-n" && python3 nagaku.py "$SITE-n"; } || exit 1
    M1="2 0 枝垂ざくら" M2="3 1 落雷共鳴" M3="6 2 防御" M4="9 2 熱視線" M5="7 0 超ガッチョ" # M4 は TECHS を書かない(メインに持たせた杖の技になる)
    E1="EXP=5000 TECHS=0:枝垂ざくら TAKE=monster_hero:8:7" E2="EXP=5000 TECHS=1:落雷共鳴 TAKE=emerald_rush:3:7" E3="EXP=5000 FOETECH=怪盗・髑髏おどし TAKE=glass_crown:10:7" E4="EXP=5000 TAKE=rebellion:5:7" E5="EXP=5000 TECHS=0:超ガッチョ XS=88,100,100 TAKE=zenbu_hissatsuwaza:8:7"
    for q in 1 2 3 4 5; do m=M$q x=E$q; n=play$q
      L+=("t-$n|t|VIEW=$I SITE=$SITE-n SEC=9.5 KESU=t ${!x}|play.js $n ${!m}" "w-$n|w|VIEW=$I LATE=1 SEC=5 KESU=w ${!x}|play.js $n ${!m}"); done
    L+=("k-play1|k|VIEW=$V EXP=5000 KESU=k|kamae.js play1 2 0 枝垂ざくら 7" "k-play2|k|VIEW=$V EXP=5000 KESU=k|kamae.js play2 3 1 落雷共鳴 7" "k-play3|k|VIEW=$V EXP=5000 FOETECH=怪盗・髑髏おどし KESU=k|kamae.js play3 6 防御 防御 7" "k-play4|k|VIEW=$V EXP=5000 KESU=k|kamae.js play4 9 2 - 7" "k-play5|k|VIEW=$V EXP=5000 XS=88,100,100 KESU=k|kamae.js play5 7 0 超ガッチョ 7" "g-play5|g2|VIEW=$V LATE=1 SEC=7 TAIL=75 KESU=k $E5|play.js play5 $M5");;
  boss) L+=("boss-in|p|VIEW=$V|scene.js boss-in 7 intro" "boss-tech|p|VIEW=$V|scene.js boss-tech 7 foe 0 百雷・乱れ打ち" "boss-tech2|p|VIEW=$V|scene.js boss-tech2 4 foe 0 スカーレットノヴァ");;
  arm)  L+=("arm1|p|VIEW=$V ARMS=Mocchi:axe:R,Tiger:sword:R,Suezo:fan:R|scene.js arm1 2 ally 0 武器" "arm2|p|VIEW=$V ARMS=Mocchi:axe:R,Tiger:sword:R,Suezo:fan:R|scene.js arm2 2 ally 1 武器" "arm3|p|VIEW=$V ARMS=Mocchi:axe:R,Tiger:sword:R,Suezo:fan:R|scene.js arm3 2 ally 2 武器" "tate|p|VIEW=$V|scene.js tate 2 ally 1 空中回転アタック" "yoko|p|VIEW=$Y|scene.js yoko 2 ally 1 空中回転アタック");;
esac; done
export LOG="$OUT/log" TOP="$OUT"
one(){ IFS='|' read -r n d e c <<< "$1"; (export $e OUT="$TOP/$d"; timeout 900 node $c) > "$LOG/$n.txt" 2>&1; echo "$n コード$? $(tail -1 "$LOG/$n.txt" | cut -c1-150)"; }; export -f one
printf '%s\n' "${L[@]}" | xargs -d '\n' -P "${JOBS:-2}" -I{} bash -c 'one "{}"'; echo "ERR の数: $(grep -l '^ERR' "$OUT"/log/*.txt 2>/dev/null | wc -l)"
