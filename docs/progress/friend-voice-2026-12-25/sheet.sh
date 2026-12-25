#!/bin/sh
# 写真を1枚に並べる: OUT=<写真の場所> sh sheet.sh
cd "$OUT" || exit 1
for w in 390 320 844; do
  c=4; [ "$w" = 844 ] && c=2
  g=780; [ "$w" = 844 ] && g=1100
  set --
  for x in "ima:今" "mae:案: まだ送っていない" "todoita:案: 声が届いた・1つ送った" "owari:案: 3回送った" "list:案: 一覧の印" "settei:案: 設定" "six:別の案: 6つ"; do
    set -- "$@" -label "${x#*:}" "${x%%:*}-$w.jpg"
  done
  montage -font IPAGothic -pointsize 34 -fill '#ffd96a' -background '#1b1e25' "$@" -tile "${c}x" -geometry "${g}x+14+14" "voice-$w.jpg"
  mogrify -resize '2200x>' -quality 84 "voice-$w.jpg"
done
