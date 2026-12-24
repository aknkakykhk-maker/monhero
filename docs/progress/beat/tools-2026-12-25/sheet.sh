#!/bin/bash
# sheet.sh <見回りのフォルダ> <出力の頭> <列> <行> <1枚の幅> : 写真に名前を付けて並べる
D=$1; O=$2; C=$3; R=$4; W=$5; N=$((C*R)); i=0; k=0; L=()
for f in "$D"/*.png; do n=$(basename "$f" .png); convert "$f" -resize ${W}x -background '#222' -fill white -font "$(fc-match -f '%{file}' 'Noto Sans CJK JP')" -pointsize 13 -gravity NorthWest -splice 0x18 -annotate +4+2 "$n" /tmp/claude-0/s/895607119046/scratchpad/dual/_t_$i.png; L+=(/tmp/claude-0/s/895607119046/scratchpad/dual/_t_$i.png); i=$((i+1)); if [ $((i%N)) = 0 ]; then montage "${L[@]}" -tile ${C}x${R} -geometry +4+4 -background '#000' "$O-$k.png"; k=$((k+1)); rm -f "${L[@]}"; L=(); fi; done
[ ${#L[@]} -gt 0 ] && montage "${L[@]}" -tile ${C}x${R} -geometry +4+4 -background '#000' "$O-$k.png" && rm -f "${L[@]}"; ls "$O"-*.png | wc -l
