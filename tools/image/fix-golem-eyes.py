"""ゴーレムの立ち絵の、透けていた目と、肩の下の水色の三角を直す(2026-12-22 社長「ゴーレムの目が透過されてるからなおしたい。本来は白で黒目が小さくある」)。
使い方: python3 tools/image/fix-golem-eyes.py [--out 書き出し先.png]
  出発点は直す前の絵(tools/art-sources/golem-eyes-2026-12-22/golem-before.png)。何度回しても同じ絵になる。
  ・目: 元の絵の下に、白目と黒目を敷く。線・縁の画素は描き直さない(縁の半透明は、下の白が透けて埋まる)
  ・肩: 水色の画素だけを、となりの石の面の色へ置き換える。明るさの差(面の影・粒)は残す
  社長の答え: 黒目は大きめ(半径7.5)・水色の三角は石の色にする"""
import os,sys
import numpy as np
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')+'/'
SRC=R+'tools/art-sources/golem-eyes-2026-12-22/golem-before.png'
a=np.array(Image.open(SRC).convert('RGBA')).astype(float);H,W=a.shape[:2];y,x=np.mgrid[0:H,0:W]
old=a.copy()
# --- 目
EYES=[((455,146,518,190),(491,168)),((540,146,603,190),(567,168))];RAD=7.5
TOP,MID=np.array([196,186,176.]),np.array([246,244,238.]);PUPIL=np.array([34,28,26.])
for (x0,y0,x1,y1),(cx,cy) in EYES:
    k=np.clip((y-156)/9.,0,1)[...,None];under=TOP*(1-k)+MID*k
    d=np.clip(RAD+.5-np.hypot(x-cx,y-cy),0,1)[...,None];under=under*(1-d)+PUPIL*d
    box=(x>=x0)&(x<x1)&(y>=y0)&(y<y1)&(a[...,3]<250) # 石の画素はもともと 252〜254。そこは変えない
    al=a[...,3:]/255.;m=a[...,:3]*al+under*(1-al);a[box,:3]=m[box];a[box,3]=255
# --- 肩の下の水色
r,g,b=old[...,0],old[...,1],old[...,2];lum=lambda q:q[...,0]*.299+q[...,1]*.587+q[...,2]*.114
from PIL import ImageDraw,ImageFilter
# 三角と、そのまわりの光の線を囲む形。中の、石より青みの強い画素(石は 青÷赤 が 0.75 前後)だけを置き換える
im=Image.new('L',(W,H));ImageDraw.Draw(im).polygon([(794,453),(856,391),(876,376),(892,376),(861,449),(850,453),(794,453)],fill=1)
blue=(np.array(im)>0)&(old[...,3]>0)&(b>r*.84)
# 明るさは、水色の面 → すぐ上に続く石の面、光の線 → まわりの石の稜線の光、になるように写す(面の影と粒の差は残る)
L=lum(old[...,:3]);L0=np.median(L[blue]);FACE=old[362:384,871:880,:3].reshape(-1,3).mean(0);EDGE=np.array([222,203,183.]);F0=lum(FACE)
# 絵の外と接する縁(半透明の画素と、その内側1画素)は光の線にしない。明るい点々が残った
out=np.array(Image.fromarray(((old[...,3]<250)*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)))>0
L=np.where(out,L0*.9,L)
k=np.clip((L-L0-8)/(248-L0-8),0,1)[...,None];n=np.where(k>0,FACE*(1-k)+EDGE*k,FACE*np.clip(1+(L[...,None]/L0-1)*.75,0,1.1));a[blue,:3]=np.clip(n,0,255)[blue];ref=FACE
print('目で埋めた画素',int((old[...,3]<250).sum()-(a[...,3]<250).sum()),'肩で変えた画素',int(blue.sum()),'手本の色',ref.round())
ch=np.abs(a-old).max(2)>.5;inside=np.zeros((H,W),bool)
for (x0,y0,x1,y1),_ in EYES:inside[y0:y1,x0:x1]=1
assert not (ch&~inside&~blue).any(),'目と肩のほかが変わった'
out=sys.argv[sys.argv.index('--out')+1] if '--out' in sys.argv else R+'monster-hero/images/monsters/golem.png'
Image.fromarray(np.clip(a.round(),0,255).astype(np.uint8),'RGBA').save(out,optimize=True);print(out,os.path.getsize(out))
