#!/usr/bin/env bash
# 写真の閲覧用。差の数は縮小する前の画像で測る。
set -eu
cd "$1"
for w in 390 844 320; do
  files=()
  if [ "$w" = 844 ]; then
    for tag in snow winter cut art return; do
      files+=('(' "$w-$tag-0.png" "$w-$tag-1.png" -resize "${w}x" +append ')')
    done
  else
    for k in 0 1; do
      files+=('(')
      for tag in snow winter cut art return; do files+=("$w-$tag-$k.png"); done
      files+=(-resize "${w}x" +append ')')
    done
  fi
  magick "${files[@]}" -append -quality 100 -define webp:lossless=true -define webp:near-lossless=100 -define webp:method=2 "$w.webp"
done
