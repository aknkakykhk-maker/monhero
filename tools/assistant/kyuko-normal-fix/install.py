#!/usr/bin/env python3
"""直した全身画(make.py の出力)から、きゅうこ(ふだんの服)の全部の版を作ってゲームの置き場へ入れる
  python3 tools/assistant/kyuko-normal-fix/install.py <make.py の出力フォルダ> [--write]
全身・画面に出す版・立ち絵・胸から上・顔アイコン。立ち絵などは original/ の劣化前の絵へ、変わった所だけを写す(位置・大きさ・ほかの画素は前のまま)。
--write が無ければ、合わせの誤差と変わった画素の数だけ出す(絵は書かない)。
入れたあとに打つもの(1つでも抜けると、どこかの表が前の絵のままになる):
  node tools/image/make-small-art.js / node tools/image/make-art-content-boxes.js / node tools/card/card-art-box-build.js
  tools/assistant/life-stand-made.json の "kyuko" / node tools/image/assistant-art-catalog.js(コミットの後)/ node tools/build.js
"""
import os,sys
import numpy as np,cv2
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(H+'/../../..')
sys.path[:0]=[H+'/../kiki-twintail-hair',H+'/..']
from derive import rd,pm,gray,warp,fit
import art_webp
A=R+'/monster-hero/images/assistant/';O=R+'/tools/art-sources/assistants/kyuko/normal/original/'
E='normal happy wink surprise troubled angry crying excited'.split();VIEW_H=1600
def part(a):
    kind,e,src,write=a;ext='PNG' if kind=='face' else 'png';t0=O+f'{kind}/kyuko_{e}.{ext}'
    o,n,t=rd(O+f'kyuko__{e}.png'),rd(f'{src}/kyuko__{e}.png'),rd(t0);h,w=t.shape[:2];po,pn=pm(o),pm(n);M,err=fit(gray(po),gray(pm(t)))
    wo,wn=[np.clip(warp(p,M,(w,h)),0,1) for p in(po,pn)];d=np.abs(wo-wn).max(-1)
    m=cv2.GaussianBlur(cv2.dilate((d>.02).astype(np.float32),np.ones((3,3))),(0,0),.8)[...,None]
    q=pm(t)*(1-m)+wn*m;al=np.clip(q[...,3:],0,1);c=np.where(al>1e-3,q[...,:3]/np.maximum(al,1e-3),0);keep=m[...,0]<.004
    u=np.round(np.clip(np.dstack([c,al]),0,1)*255).astype(np.uint8);u[keep]=np.array(Image.open(t0).convert('RGBA'))[keep];u[u[...,3]==0]=0
    dst={'stand':A+f'stand-normal/kyuko_{e}.png','bust':A+f'kyuko_{e}.PNG','face':A+f'face/kyuko_{e}.PNG'}[kind]
    if write:art_webp.save(Image.fromarray(u,'RGBA'),dst)
    return kind,e,(w,h),'合わせの誤差',round(err,4),'変わった画素',int((~keep).sum())
def full(a):
    e,src,k,write=a;i=Image.open(f'{src}/kyuko__{e}.png').convert('RGBA');v=i.resize((max(1,round(i.width*k)),max(1,round(i.height*k))),Image.LANCZOS)
    for f in ['kyuko__'+e]+(['kyuko'] if e=='normal' else []):
        if write:art_webp.save(i,A+f'fullbody/{f}.png');art_webp.save(v,A+f'fullbody-view/{f}.png')
    return '全身',e,i.size,'画面に出す版',v.size
if __name__=='__main__':
    src=os.path.abspath(sys.argv[1]);w='--write' in sys.argv;k=VIEW_H/max(Image.open(f'{src}/kyuko__{e}.png').height for e in E)
    with ProcessPoolExecutor(4) as p:
        for r in p.map(full,[(e,src,k,w) for e in E]):print(*r)
        for r in p.map(part,[(q,e,src,w) for q in('stand','bust','face') for e in E]):print(*r)
