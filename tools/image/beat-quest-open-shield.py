#!/usr/bin/env python3
# ビートクエストの「割れた盾」の印(大技を受け止められて、ボスの体勢が崩れた時)。味方の盾の絵 cover-shield.webp を赤銅の色に替え、ぎざぎざに割って作る
#   python3 tools/image/beat-quest-open-shield.py
import colorsys,os
from PIL import Image,ImageDraw,ImageFilter,ImageChops
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../monster-hero/images/ui/beat-quest-fx/')
S=Image.open(D+'cover-shield.webp').convert('RGBA');W,H=S.size;Z=3
def red(p):
    r,g,b,a=p;h,s,v=colorsys.rgb_to_hsv(r/255,g/255,b/255)
    if s>.25 and .5<h<.75: h,s,v=.99,min(1,s*.95),v*.92
    return (*[int(c*255) for c in colorsys.hsv_to_rgb(h,s,v)],a)
T=Image.new('RGBA',S.size);T.putdata([red(p) for p in S.getdata()]);A=T.split()[3]
LINE=[(W*.62,-10),(W*.50,H*.13),(W*.66,H*.27),(W*.40,H*.44),(W*.60,H*.58),(W*.42,H*.74),(W*.54,H*.86),(W*.46,H+10)]
flat=lambda size,rgb,a:Image.merge('RGBA',[Image.new('L',size,c) for c in rgb]+[a])
def side(line,left):
    m=Image.new('L',(W*Z,H*Z),0);x=-9 if left else W*Z+9
    ImageDraw.Draw(m).polygon([(x,-30)]+[(a*Z,b*Z) for a,b in line]+[(x,H*Z+30)],fill=255);return m.resize((W,H),Image.LANCZOS)
C=Image.new('RGBA',(W+150,H+90),(0,0,0,0))
for left in (True,False):
    m=side(LINE,left);cut=side([(x+(-9 if left else 9),y) for x,y in LINE],left);p=T.copy();p.putalpha(ImageChops.multiply(A,m))
    p=Image.alpha_composite(p,flat((W,H),(255,226,150),ImageChops.multiply(ImageChops.subtract(m,cut),A)));p.putalpha(ImageChops.multiply(A,m)) # 割れ口の明るいふち
    q=Image.new('RGBA',C.size,(0,0,0,0));q.paste(p,(38 if left else 102,30 if left else 52));q=q.rotate(7 if left else -9,resample=Image.BICUBIC,center=(C.width/2,H*.95))
    C=Image.alpha_composite(Image.alpha_composite(C,flat(C.size,(42,16,12),q.split()[3].filter(ImageFilter.MaxFilter(9)))),q)
C=C.crop(C.getbbox());C.thumbnail((200,240),Image.LANCZOS);C.save(D+'open-shield.webp',quality=88,method=6);print(C.size)
