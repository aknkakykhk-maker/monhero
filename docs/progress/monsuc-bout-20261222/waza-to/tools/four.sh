#!/bin/bash
# 1なかまの全部の技を、小さい相手・よけ・ガード・とどめで同時に撮って横に並べる。四角が 700 を超えた技も出す。 WAZA_TMP=<出す場所> bash four.sh <種>
S=${WAZA_TMP:?出す先を WAZA_TMP に入れる}; X=$(cd "$(dirname "$0")" && pwd); cd "$X/../../../../.." || exit 1; P=$1; A=-150,40,170,330,520,760,1050
r() { rm -rf "${S:?}/f-$1"; timeout 115 node tools/success/bout-fx/bout-bench.js "$S/f-$1" --species "$P" --dev --at $A "${@:2}" | grep -E 'ERR|四角'; python3 docs/progress/monsuc-bout-20261222/waza-mi/tools/strip2.py "$S/f-$1" "$S/f-$1.jpg" 100 > /dev/null; }
r foe --foe Mocchi & r evade --res evade & r guard --res guard & r fin --fin & wait
python3 -c "
from PIL import Image
I=[Image.open('$S/f-%s.jpg'%k) for k in ('foe','evade','guard','fin')];R=Image.new('RGB',(sum(i.width+8 for i in I),I[0].height));x=0
for i in I:R.paste(i,(x,0));x+=i.width+8
R.save('$S/four-$P.jpg',quality=86);print('$S/four-$P.jpg')"
node -e "const fs=require('fs');for(const k of ['foe','evade','guard','fin'])for(const x of JSON.parse(fs.readFileSync('$S/f-'+k+'/info-1.json')))if(x.q[0]>700)console.log('多い',k,x.name,x.q)"
