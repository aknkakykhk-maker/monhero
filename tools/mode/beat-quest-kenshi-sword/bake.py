# 剣の絵を配信の大きさ(いつもの絵の1.5倍の細かさ)へ。hot … 燃えた時に足す光(加算で重ねる)。ぼかしはここで焼く
import sys,os
from PIL import Image, ImageFilter, ImageChops
import numpy as np
S=sys.argv[1]+'/'; D=sys.argv[2]; os.makedirs(D,exist_ok=True); Q=4; K=1.5; X=132
def fit(a): 
    w=a.width; a=a.crop((w//2-X*Q,0,w//2+X*Q,a.height)); return a.convert('RGBa').resize((int(2*X*K),int(a.height/Q*K)),Image.LANCZOS).convert('RGBA')
for n in 'lr':
    b=fit(Image.open(S+f'blade-{n}.png')); b.save(f'{D}/kenshi-sword-{n}.webp',lossless=True,quality=100,method=6)
    g=np.array(fit(Image.open(S+f'blade-{n}-glow.png')).getchannel('A')).astype(float)/255
    G=Image.fromarray((g*255).astype('uint8')); s=np.array(G.filter(ImageFilter.GaussianBlur(4))).astype(float)/255; w=np.array(G.filter(ImageFilter.GaussianBlur(13))).astype(float)/255
    h,W=g.shape; u=np.abs((np.arange(W)-W/2)/(W/2))[None,:]*2.0; u=np.clip((u-.3)/.55,0,1)[...,None]
    c0,c1=(np.array([214,120,255.]),np.array([255,110,40.])) if n=='l' else (np.array([120,225,255.]),np.array([255,176,84.]))
    col=c0*(1-u)+c1*u; core=np.array([255,236,255.]) if n=='l' else np.array([244,255,255.])
    a=np.clip(g*.75+s*.75+w*1.1,0,1); k=np.clip(g*.7+s*.2,0,1)[...,None]; rgb=col*(1-k)+core*k
    o=Image.fromarray(np.dstack([rgb,a*255]).clip(0,255).astype('uint8'),'RGBA'); o.save(f'{D}/kenshi-sword-{n}-hot.webp',quality=90,method=6)
    print(n,b.size,[os.path.getsize(f'{D}/kenshi-sword-{n}{e}.webp') for e in ('','-hot')])
