#!/bin/bash
# 何技もまとめて、1技1段の1枚にする(4技ずつ同時に撮る)。 SP=Tiger bash bout-sheet.sh <出す.jpg> <時刻,時刻,…> <技> <技> …   (よけ・右側などは X="--res evade" のように渡す)
cd "$(dirname "$0")/../../.." || exit 1; o=$1; A=$2; shift 2; T=$(mktemp -d); i=0
for n in "$@"; do i=$((i+1)); (node tools/success/bout-fx/bout-bench.js "$T/$i" "$n" --dev --at "$A" ${SP:+--sp $SP} $X | sed "s/^/$n /") & [ "$(jobs -r | wc -l)" -ge 4 ] && wait -n; done; wait
python3 - "$T" "$o" $i <<'P'
import json,glob,base64,io,sys
from PIL import Image
T,o,n=sys.argv[1:];n=int(n);R=None;w,h=165,222
for r in range(n):
    f=[f for f in glob.glob(f'{T}/{r+1}/*.json') if 'info' not in f][0];J=json.load(open(f))
    if R is None:R=Image.new('RGB',(len(J)*w,n*h))
    for k,x in enumerate(J):R.paste(Image.open(io.BytesIO(base64.b64decode(x))).resize((w-2,h-2)),(k*w,r*h))
R.save(o,quality=86);print(o,R.size)
P
rm -rf "$T"
