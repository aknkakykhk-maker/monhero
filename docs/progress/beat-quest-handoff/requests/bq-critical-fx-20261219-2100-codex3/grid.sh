#!/usr/bin/env bash
# 確認用に計測後の画面を並べる。画素の比較は縮小前の PNG で実施済み。
set -eu
cd "$1"
for w in 390 844; do
  if [ "$w" = 390 ]; then columns=4; else columns=2; fi
  files=()
  for kind in 0 1; do
    if [ "$kind" = 0 ]; then kindname=会心; else kindname=超会心; fi
    for version in 0 1; do
      if [ "$version" = 0 ]; then timing=変更前; else timing=試作; fi
      files+=('(' -set label "$kindname　$timing" "$w-$kind-$version.png" -resize "${w}x" ')')
    done
  done
  magick montage -font Noto-Sans-CJK-JP -fill '#f7f8fb' -background '#1b1e29' -pointsize 21 "${files[@]}" -tile "${columns}x" -geometry +5+6 -quality 88 "$w.webp"
done
