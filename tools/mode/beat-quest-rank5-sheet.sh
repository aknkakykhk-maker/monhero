#!/bin/bash
# 武器の熟練のランク5の動きを、何本かまとめて撮って1枚に並べる(作っている途中の見比べ用)。data だけの直しはビルドしなくてよい
#   tools/mode/beat-quest-rank5-sheet.sh <出力.png> <390x844|844x390> [--ko|--bare …] -- Tiger:jk-spear=-400,0,300 Mocchi:jk-sword=-100,60,600 …
#     1行 = 1技。「=」の後は、見る時刻(当たり = 0・ミリ秒)
set -u; cd "$(dirname "$0")/../.."; out=$1; z=$2; shift 2; ex=(); while [ "$1" != "--" ]; do ex+=("$1"); shift; done; shift; T=$(mktemp -d); i=0
for a in "$@"; do (node tools/mode/beat-quest-arm-all-shots.js --list "${a%%=*}:5" --size "$z" --at "${a#*=}" --out "$T/$i" "${ex[@]}" 2>&1 | grep -v '^1技$' | sed "s/^/${a%%=*} /") & i=$((i+1)); [ $((i%4)) = 0 ] && wait; done; wait
python3 -I - "$T" "$z" "$out" "$@" <<'P'
import sys, glob
from PIL import Image
d, z, out, *a = sys.argv[1:]; W, H = map(int, z.split('x')); s = (190 if W < H else 400) / W; R = []
for i, x in enumerate(a):
    k = len(x.split('=')[1].split(',')); f = glob.glob(f'{d}/{i}/*.jpg')
    if f: R.append(Image.open(f[0]).resize((int(W * s) * k, int(H * s))))
o = Image.new('RGB', (max(r.width for r in R), sum(r.height for r in R))); y = 0
for r in R: o.paste(r, (0, y)); y += r.height
o.save(out); print(out, o.size)
P
rm -rf "$T"
