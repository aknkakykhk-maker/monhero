"""アークの立ち絵の、透けていた両耳の中を埋める(2026-12-22 社長「B 少し濃い水色」)。
使い方: python3 tools/image/fix-ark-ears.py
  出発点は直す前の絵(tools/art-sources/ark-ears-2026-12-22/ark-before.png)。何度回しても同じ絵になる。
  穴と、その縁の半透明の画素の下にだけ色を敷く。線・毛先・外の輪郭は描き直さない"""
import os
import numpy as np
from PIL import Image,ImageFilter
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')+'/'
a=np.array(Image.open(R+'tools/art-sources/ark-ears-2026-12-22/ark-before.png').convert('RGBA')).astype(float)
A=a[...,3];H,W=A.shape;y=np.mgrid[0:H,0:W][0];o=a.copy()
TOP,BOTTOM=np.array([48,150,238.]),np.array([66,176,246.]);done=0
for x0,y0,x1,y1 in((603,324,642,388),(385,324,423,388)):
    core=np.zeros((H,W),bool);core[y0:y1,x0:x1]=A[y0:y1,x0:x1]<128
    m=(np.array(Image.fromarray((core*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)))>0)&(A<250)
    k=np.clip((y-y0)/(y1-y0),0,1)[...,None];under=TOP*(1-k)+BOTTOM*k;al=a[...,3:]/255
    o[m,:3]=(a[...,:3]*al+under*(1-al))[m];o[m,3]=255;done+=int(m.sum())
out=R+'monster-hero/images/monsters/ark.png';Image.fromarray(o.round().clip(0,255).astype(np.uint8),'RGBA').save(out,optimize=True);print('埋めた画素',done,os.path.getsize(out))
