# 12種類のかけらの下絵(案)。武器 = 今のかけらの絵(刃の形)・防具 = 盾の形・アクセ = 丸い宝石。色はレア度
import math,random
from PIL import Image,ImageDraw,ImageFilter,ImageChops
import numpy as np
import os
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../')
os.makedirs('art',exist_ok=True)
SRC=Image.open(ROOT+'monster-hero/images/beat-quest-materials/bq_item_shard.webp').convert('RGBA'); Z=4; S=256*Z
COL={'N':[(38,42,52),(132,140,152),(236,240,246)],'U':[(10,30,88),(44,120,232),(190,228,255)],'R':[(44,14,86),(150,80,226),(238,212,255)],'L':[(96,38,4),(240,160,28),(255,244,186)]}
def ramp(l,c):
    a,b,d=[np.array(x,float) for x in COL[c]]; l=l[...,None]; return np.where(l<.5,a+(b-a)*l*2,b+(d-b)*(l-.5)*2)
def tint(im,c):
    x=np.asarray(im).astype(float); l=(x[...,:3]@[.3,.59,.11])/255; l=np.clip((l-.1)/.78,0,1); o=np.dstack([ramp(l,c),x[...,3]]); return Image.fromarray(o.clip(0,255).astype('uint8'),'RGBA')
tex=SRC.crop((70,70,125,200)).convert('RGB').resize((S,S),Image.LANCZOS).convert('L')
def gem(outer,inner,seed,cx,cy):
    random.seed(seed); L=Image.new('L',(S,S),0); d=ImageDraw.Draw(L); n=len(outer); P=lambda p:(p[0]*Z,p[1]*Z)
    for i in range(n):
        a,b,c,e=outer[i],outer[(i+1)%n],inner[(i+1)%n],inner[i]; mx,my=(a[0]+b[0])/2-cx,(a[1]+b[1])/2-cy; r=math.hypot(mx,my); k=-(mx*.62+my*.78)/r
        m=((c[0]+e[0])/2,(c[1]+e[1])/2); base=118+k*78
        for tri,j in (((a,b,m),0),((a,m,e),12),((b,c,m),-14)): d.polygon([P(p) for p in tri],fill=int(max(20,min(245,base+j+random.uniform(-9,9)))))
    mid=(cx-6,cy-8)
    for i in range(n):
        a,b=inner[i],inner[(i+1)%n]; mx,my=(a[0]+b[0])/2-cx,(a[1]+b[1])/2-cy; r=math.hypot(mx,my); k=-(mx*.62+my*.78)/r; d.polygon([P(a),P(b),P(mid)],fill=int(150+k*52+random.uniform(-12,12)))
    for pts,w in ((outer,0),(inner,5)):
        if w: d.line([P(p) for p in pts+[pts[0]]],fill=226,width=w)
    for i in range(n): d.line([P(outer[i]),P(inner[i])],fill=205,width=4)
    t=ImageChops.subtract(tex,Image.new('L',(S,S),118)); u=ImageChops.subtract(Image.new('L',(S,S),118),tex); L=ImageChops.subtract(ImageChops.add(L,t.point(lambda v:int(v*.45))),u.point(lambda v:int(v*.4)))
    M=Image.new('L',(S,S),0); ImageDraw.Draw(M).polygon([P(p) for p in outer],fill=255); rim=Image.new('L',(S,S),0); ImageDraw.Draw(rim).line([P(p) for p in outer+[outer[0]]],fill=255,width=14,joint='curve')
    L=Image.composite(Image.new('L',(S,S),18),L,rim.point(lambda v:int(v*.8)))
    o=Image.merge('RGBA',(L,L,L,ImageChops.lighter(M,rim.filter(ImageFilter.GaussianBlur(1))))); return o.resize((256,256),Image.LANCZOS)
def grow(pts,k,cx,cy,dx=0,dy=0): return [((x-cx)*k+cx+dx,(y-cy)*k+cy+dy) for x,y in pts]
shield=[(128,18),(176,40),(224,44),(220,122),(190,186),(128,238),(66,186),(36,122),(32,44),(80,40)]
ring=[(128+104*math.cos(math.radians(a)),128+104*math.sin(math.radians(a))) for a in range(-112,248,36)]
B={'arm':SRC,'armor':gem(shield,grow(shield,.6,128,118,-2,-4),3,128,118),'acc':gem(ring,grow(ring,.56,128,128,-4,-6),5,128,128)}
for k,im in B.items():
    for c in COL:
        if k=='arm': o=tint(im,c)
        else: x=np.asarray(im).astype(float); o=Image.fromarray(np.dstack([ramp(np.clip(x[...,0]/255,0,1),c),x[...,3]]).clip(0,255).astype('uint8'),'RGBA')
        o.save(f'art/{k}-{c}.png')
W=Image.new('RGB',(1000,820),'#2b231a')
for y,k in enumerate(B):
    for x,c in enumerate(COL):
        i=Image.open(f'art/{k}-{c}.png'); b=i.resize((180,180),Image.LANCZOS); W.paste(b,(x*250+5,y*270+10),b); s=i.resize((28,28),Image.LANCZOS); W.paste(s,(x*250+200,y*270+80),s); s=i.resize((18,18),Image.LANCZOS); W.paste(s,(x*250+204,y*270+120),s)
W.save('art.png')
