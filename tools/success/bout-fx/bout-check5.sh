#!/bin/bash
# 1技を 小さい相手・よけ・ガード・とどめ・攻め手が右 の5通りで撮り、5段の1枚にする。 bash bout-check5.sh <技> <出す.jpg>  (時刻は AT=-500,-60,… で変えられる)
cd "$(dirname "$0")/../../.." || exit 1; T=$(mktemp -d); A=${AT:--500,-60,40,220,420,640,900}; i=0
for r in "--foe Mocchi" "--res evade" "--res guard" "--fin" "--side B"; do i=$((i+1)); timeout 60 node tools/success/bout-fx/bout-bench.js "$T/$i" "$1" --dev --at "$A" $r & done; wait
python3 - "$T" "$2" <<'P'
import json,glob,base64,io,sys
from PIL import Image
T,o=sys.argv[1:];R=None
for r in range(5):
    f=[f for f in glob.glob(f'{T}/{r+1}/*.json') if 'info' not in f][0];J=json.load(open(f))
    if R is None:R=Image.new('RGB',(len(J)*200,5*271))
    for k,x in enumerate(J):R.paste(Image.open(io.BytesIO(base64.b64decode(x))).resize((198,268)),(k*200,r*271))
R.save(o,quality=86);print(o,R.size)
P
rm -rf "$T"
