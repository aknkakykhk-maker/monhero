#!/bin/bash
# five.sh <種> <出す.jpg> <時刻> <技…>: 1行1技で、小さい相手・よけ・ガード・とどめ・右側を4コマずつ
sp=$1; o=$2; A=$3; shift 3; T=$(mktemp -d); L=$(printf '%s、' "$@" | sed 's/、$//'); i=0
for r in "--foe Mocchi" "--res evade" "--res guard" "--fin" "--side B"; do i=$((i+1)); node tools/success/bout-fx/bout-bench.js $T/$i "$L" --species $sp --dev --at "$A" $r | sed "s/^/$r /" & [ $(jobs -r | wc -l) -ge 4 ] && wait -n; done; wait
python3 - $T $o <<'P'
import json,glob,base64,io,sys,os
from PIL import Image
T,o=sys.argv[1:];F=sorted(os.path.basename(f) for f in glob.glob(T+'/1/*.json') if 'info' not in f);w,h=104,140;R=None
for r,n in enumerate(F):
    x=0
    for i in range(1,6):
        for b in json.load(open(f'{T}/{i}/{n}')):
            if R is None:R=Image.new('RGB',(5*(w*len(json.load(open(f'{T}/{i}/{n}')))+6),len(F)*h))
            R.paste(Image.open(io.BytesIO(base64.b64decode(b))).resize((w-1,h-1)),(x,r*h));x+=w
        x+=6
R.save(o,quality=88);print(R.size,F)
P
rm -rf $T
