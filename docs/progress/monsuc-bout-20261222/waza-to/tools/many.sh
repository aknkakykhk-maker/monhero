#!/bin/bash
# いくつかの技を同時に撮って、縦に並べた1枚にする。 WAZA_TMP=<出す場所> bash many.sh <種> <組の名> <番号(0から):技の len:時刻14個> …   出る絵 = <出す場所>/<組の名>-all.jpg
export WAZA_TMP=${WAZA_TMP:?出す先を WAZA_TMP に入れる} W=${W:-190} X=$(cd "$(dirname "$0")" && pwd) SP=$1 N=$2; shift 2
printf '%s\n' "$@" | xargs -P 5 -I{} bash -c 'IFS=: read i l t <<< "{}"; o=$(bash "$X/shot.sh" "$N-$i" "$SP:$i" "$l" "$t" 2>&1); echo "$i $(echo "$o" | head -3 | tr "\n" " " | cut -c1-300)"'
python3 - "$WAZA_TMP/$N" "$@" <<'P'
import sys
from PIL import Image
R=[Image.open(f"{sys.argv[1]}-{a.split(':')[0]}.jpg") for a in sys.argv[2:]];O=Image.new('RGB',(max(i.width for i in R),sum(i.height+4 for i in R)));y=0
for i in R:O.paste(i,(0,y));y+=i.height+4
O.save(sys.argv[1]+'-all.jpg',quality=88);print(sys.argv[1]+'-all.jpg')
P
