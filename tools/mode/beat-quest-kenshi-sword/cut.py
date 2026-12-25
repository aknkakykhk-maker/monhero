# 剣士モッチーの二刀 1/3: いつもの立ち絵から、背中の2本を縦に立てて切り出す(元の絵は読むだけ)
# 使い方: python3 cut.py <作業フォルダ> → node draw.js <作業フォルダ> → python3 bake.py <作業フォルダ> monster-hero/images/beat-quest-scene
import numpy as np
from math import atan2,degrees
from PIL import Image, ImageDraw
import os,sys
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../monster-hero/images/monsters/'); S=sys.argv[1]+'/'; K=4
a=Image.open(R+'kenshi-mocchi.png').convert('RGBA')
al=np.array(a.getchannel('A'))
def runs(row):
    x=np.nonzero(row>128)[0]; return [] if not len(x) else [r for r in np.split(x,np.nonzero(np.diff(x)>1)[0]+1)]
out=[]
for n,x0,x1 in (('l',150,372),('r',880,1110)):
    p=[]
    for y in range(158,236,2):
        rs=runs(al[y,x0:x1]); r=max(rs,key=len); p.append((r[0]+x0,r[-1]+x0,y))
    p=np.array(p); kl=np.polyfit(p[:,2],p[:,0],1); kr=np.polyfit(p[:,2],p[:,1],1); print(n,'左',kl,'右',kr)
    k=(kl+kr)/2; ang=degrees(atan2(k[0],1)); c=(float(np.polyval(k,300)),300.)
    if n=='l': c=(float(np.polyval(k,296)),296.)
    print(ang,c)
    W,H=300,560 # 縦に立てた絵。中心(軸) x=150・y=300 が c
    f=np.radians(180-ang); 
    # 出力(X,Y)/K → 元: 回転
    co,si=np.cos(np.radians(ang)),np.sin(np.radians(ang))
    # 剣先方向(元の絵) = (sin ang, cos ang) 出力の上向き(-Y)
    ux,uy=si,co; vx,vy=-uy*-1,ux*-1  # 右方向(出力+X): 180度回す
    vx,vy=-co,si
    A=(vx/K,-ux/K, c[0]-vx*150+ux*300, vy/K,-uy/K, c[1]-vy*150+uy*300)
    src=a.convert('RGBa'); r=src.transform((W*K,H*K),Image.AFFINE,A,Image.BICUBIC).convert('RGBA'); r.save(S+f'up-{n}.png')
