#!/bin/bash
# film.sh <親> <種> <出す.mp4>: list.txt の技を4つずつ同時に撮って1本に
V=$1; i=0; while IFS='|' read -r n t; do i=$((i+1)); [ -f $V/$i/info-1.json ] && continue; node tools/success/bout-fx/bout-bench.js $V/$i $n --species $2 --video --dev < /dev/null | sed "s/^/$n /" & [ $(jobs -r | wc -l) -ge 4 ] && wait -n; done < $V/list.txt; wait
python3 - $V <<'P'
import sys,json
V=sys.argv[1];json.dump([[str(i+1),l.rstrip('\n').split('|')[1]] for i,l in enumerate(open(V+'/list.txt'))],open(V+'/cap.json','w'))
P
