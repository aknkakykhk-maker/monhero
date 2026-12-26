import numpy as np
from PIL import Image,ImageFilter
B='/home/user/monhero/monster-hero/images/'
def load(p): return np.asarray(Image.open(p).convert('RGBA')).astype(np.float32)/255
def samp(a,x,y,wrapx=False):
    h,w=a.shape[:2]
    if wrapx: x=np.mod(x,w)
    else: x=np.clip(x,0,w-1.001)
    y=np.clip(y,0,h-1.001);x0=np.floor(x).astype(int);y0=np.floor(y).astype(int);fx=(x-x0)[...,None];fy=(y-y0)[...,None]
    x1=(x0+1)%w if wrapx else np.minimum(x0+1,w-1);x0=x0%w;y1=np.minimum(y0+1,h-1)
    return (a[y0,x0]*(1-fx)+a[y0,x1]*fx)*(1-fy)+(a[y1,x0]*(1-fx)+a[y1,x1]*fx)*fy
def unwrap(a,cx,cy,R,r0,r1,W,H):
    t=np.linspace(0,2*np.pi,W,endpoint=False)[None,:];r=(np.linspace(r1,r0,H)*R)[:,None]
    return samp(a,cx+r*np.sin(t),cy-r*np.cos(t))   # θ=0 は真上・時計回り。行0が外側
def save(a,p): Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(p)
