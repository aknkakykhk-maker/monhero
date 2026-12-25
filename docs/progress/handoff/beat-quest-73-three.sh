# three.sh <組> <前の時刻6つ> <今の時刻6つ> <題> : 前・今・物差しの3段
cd /home/user/monhero; S=/tmp/claude-0/s/589761684859/scratchpad; F=monster-hero/src/parts/39-beat-quest-combo-s-$1.jsx
R=$S/oldroot; rm -rf $R; mkdir -p $R/monster-hero/src; for x in monster-hero/*; do [ $x = monster-hero/src ] || ln -s $PWD/$x $R/$x; done; ln -s $PWD/tools $R/tools; cp -r monster-hero/src/parts $R/monster-hero/src/parts; git show origin/claude/beat-quest-combo-intro-20261225:$F > $R/$F
BQ_ROOT=$R node tools/mode/beat-quest-scene-preview.js $1 $2 --out $S/a.jpg --foe golem 2>&1 | grep -v 404 & node tools/mode/beat-quest-scene-preview.js $1 $3 --out $S/b.jpg --foe golem 2>&1 | grep -v 404 & wait
python3 - "$1" "$4" <<'E'
import sys,glob
from PIL import Image,ImageDraw,ImageFont
S='/tmp/claude-0/s/589761684859/scratchpad/';f=[x for x in glob.glob('/usr/share/fonts/**/*',recursive=True) if 'CJK' in x or 'ipag' in x.lower() or 'Gothic' in x];F=ImageFont.truetype(sorted(f)[0],30)
L=[('前: '+sys.argv[2],Image.open(S+'a.jpg')),('今: '+sys.argv[2],Image.open(S+'b.jpg')),('物差し: d05 ビビりとビリビリ',Image.open(S+'ref/kijun-d05.jpg').crop((0,0,1799,642)))]
L=[(t,i.resize((1800,int(i.height*1800/i.width)))) for t,i in L];o=Image.new('RGB',(1800,sum(i.height+50 for _,i in L)),(22,22,28));d=ImageDraw.Draw(o);y=0
for t,i in L:d.text((12,y+6),t,font=F,fill='#ffd860' if t[0]=='今' else 'white');o.paste(i,(0,y+50));y+=i.height+50
o.save(S+sys.argv[1]+'-narabe.jpg',quality=86)
E
