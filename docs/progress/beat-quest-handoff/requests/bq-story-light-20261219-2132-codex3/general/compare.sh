#!/usr/bin/env bash
# 左が今、右が試作。照合用の原寸は check.py 内で比較し、ここでは閲覧用の写真だけを並べる。
set -eu
cd "$1"
for w in 390 844 320;do
 rows=()
 for i in 0 1 2;do
  test -f "$w-$i-0.png" || continue
  cmp "$w-$i-0.png" "$w-$i-1.png"
  rows+=("(" "$w-$i-0.png" "$w-$i-1.png" +append ")")
 done
 magick "${rows[@]}" -append -define webp:lossless=true "$w.webp"
done
