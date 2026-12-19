#!/usr/bin/env bash
# 閲覧用。画素の検査は縮小前のPNGで行う。
set -eu
cd "$1"
for w in 390 844 320; do
  items=()
  for h in title endings map-open volume-open continue; do
    case "$h" in
      title) scene=表紙;;
      endings) scene=綴じた結末;;
      map-open) scene=分岐図;;
      volume-open) scene=音量;;
      continue) scene=本文;;
    esac
    for k in 0 1; do
      if [ "$k" = 0 ]; then label=変更前; else label=試作; fi
      items+=('(' -set label "$scene　$label" "$w-$k-$h.png" -resize "${w}x" ')')
    done
  done
  magick montage -font Noto-Sans-CJK-JP -fill '#fff5cf' -background '#151620' -pointsize 20 "${items[@]}" -tile 2x5 -geometry +6+6 -quality 91 "$w.webp"
done
