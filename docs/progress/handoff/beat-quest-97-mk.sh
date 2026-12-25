#!/bin/bash
# mk.sh <写しの名前> <枝か版>  … src と tools/mode の写しを作る(ほかはリンク)。そのあと
#   BQ_ROOT=$S/<写し> node $S/<写し>/tools/mode/hi.js d15 0 --size 844x390 --foe golem --frames <フォルダ> --at 1300,1650   … 3倍の細かさの png
#   BQ_ROOT=$S/<写し> node $S/<写し>/tools/mode/pf5.js d15 0 --size 844x390 --foe golem --perf --from 0 --to 5880            … 各コマ5回の最小(CPU 2倍遅く)。単独で回す
S=/tmp/claude-0/s/075899049411/scratchpad; R=/home/user/monhero; mkdir -p $S/$1 && git -C $R archive $2 monster-hero/src tools/mode/beat-quest-scene-preview.js | tar x -C $S/$1
for x in images audio data; do ln -sfn $R/monster-hero/$x $S/$1/monster-hero/$x; done; ln -sfn $R/node_modules $S/$1/node_modules
python3 - $S/$1/tools/mode/ <<'P'
import sys
d=sys.argv[1]; q=open(d+'beat-quest-scene-preview.js',encoding='utf8').read()
h=q.replace("perf?'dpr':1]","perf?'dpr':3]").replace("for(let t=from;t<to;t+=Number(opt('--step',1000/30))){fs.w","for(const t of opt('--at','0').split(',').map(Number)){fs.w"); assert h!=q; open(d+'hi.js','w',encoding='utf8').write(h)
p=q.replace("{rate:4}","{rate:2}").replace("const o=[];for(let t=a;t<b;t+=50){const s=performance.now();const c=paint(t);c.getContext('2d').getImageData(0,0,1,1);o.push([performance.now()-s,t]);","const o=[];for(let k=0;k<5;k++)for(let t=a,i=0;t<b;t+=50,i++){const s=performance.now();const c=paint(t);c.getContext('2d').getImageData(0,0,1,1);const v=performance.now()-s;if(k)o[i][0]=Math.min(o[i][0],v);else o.push([v,t]);"); assert p!=q; open(d+'pf5.js','w',encoding='utf8').write(p)
P
