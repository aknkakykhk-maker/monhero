#!/bin/bash
# 1なかまの技を、小さい相手・よけ・ガード・とどめの4通りで1度に撮り、横に並べる。 bash bout-check4.sh <種> <出す先の場所>
cd "$(dirname "$0")/../../.." || exit 1; sp=$1; o=$2; mkdir -p "$o"; A=${AT:--250,40,200,420,700,1000}
run() { rm -rf "${o:?}/$1"; timeout 115 node tools/success/bout-fx/bout-bench.js "$o/$1" --species "$sp" --dev --at "$A" "${@:2}"; }
run foe --foe "${FOE:-Mocchi}" & run evade --res evade & run guard --res guard & run fin --fin & wait
for k in foe evade guard fin; do python3 tools/success/bout-fx/bout-strip.py "$o/$k" "$o/$k.jpg" 104 > /dev/null; done
python3 -c "
from PIL import Image
I=[Image.open('$o/%s.jpg'%k) for k in ('foe','evade','guard','fin')];r=Image.new('RGB',(sum(i.width for i in I)+30,I[0].height));x=0
for i in I:r.paste(i,(x,0));x+=i.width+10
r.save('$o/all.jpg',quality=88);print('$o/all.jpg',r.size)"
