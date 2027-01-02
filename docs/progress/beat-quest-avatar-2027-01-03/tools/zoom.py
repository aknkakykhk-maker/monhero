#!/usr/bin/env python3
# film.js --keep --scale 5 の止め絵から、持つ所を5倍で切り出して並べる:  python3 zoom.py <出力.jpg> <列の数> '<絵>|左,上|<見出し>' …(左上は画面の点。120四方を切る)
import sys
from PIL import Image,ImageDraw,ImageFont
F=ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',26);out,n=sys.argv[1],int(sys.argv[2]);L=[a.split('|') for a in sys.argv[3:]];W,H=600,644
O=Image.new('RGB',(W*n,H*((len(L)+n-1)//n)),'#20160f');d=ImageDraw.Draw(O)
for i,(p,b,t) in enumerate(L):
    im=Image.open(p);k=im.width/390;x,y=map(float,b.split(','));c=im.crop((int(x*k),int(y*k),int((x+118)*k),int((y+118)*k))).resize((W-6,W-6),Image.LANCZOS);X,Y=i%n*W,i//n*H;O.paste(c,(X+3,Y+44));d.text((X+12,Y+8),t,font=F,fill='#ffe9a8')
O.save(out,quality=88)
