# 錠前と鎖の絵: 形を高さの面として作り、光を当てて金属に塗る(外の素材は使わない)
import numpy as np,sys
from PIL import Image,ImageFilter
S=768;yy,xx=np.mgrid[0:S,0:S].astype(np.float32);X=(xx-S/2)/(S/2)/1.38;Y=(yy-S/2)/(S/2)/1.38+.07
rng=np.random.default_rng(3)
def noise(k):
    a=rng.random((k,k)).astype(np.float32);return np.asarray(Image.fromarray((a*255).astype('uint8')).resize((S,S),Image.BICUBIC),np.float32)/255
N=noise(12)*.5+noise(40)*.3+noise(140)*.2
H=np.full((S,S),-9.,np.float32);M=np.zeros((S,S),np.int8)   # M 1 鎖(鉄) 2 胴(古い真鍮) 3 つる(鉄) 4 穴
def put(h,ok,m):
    w=ok&(h>H);H[w]=h[w];M[w]=m
def seg_link(cx,cy,ang,L,R,r,z,edge):
    c,s=np.cos(ang),np.sin(ang);u=(X-cx)*c+(Y-cy)*s;v=-(X-cx)*s+(Y-cy)*c
    if edge: # 横から見た輪(1本の棒)
        d=np.hypot(np.maximum(np.abs(u)-L*.72,0),v);ok=d<r;put(z+np.sqrt(np.maximum(r*r-d*d,0))*1.1,ok,1)
    else:
        uu=np.maximum(np.abs(u)-(L-R),0);d=np.abs(np.hypot(uu,v)-(R-r));ok=d<r;put(z+np.sqrt(np.maximum(r*r-d*d,0)),ok,1)
def chain(x0,y0,x1,y1,n,sag,z):
    P=[(x0+(x1-x0)*t,y0+(y1-y0)*t+sag*4*t*(1-t)) for t in np.linspace(0,1,n)]
    for i in range(n):
        a=P[max(0,i-1)];b=P[min(n-1,i+1)];ang=np.arctan2(b[1]-a[1],b[0]-a[0]);seg_link(*P[i],ang,.128,.078,.028,z+(.012 if i%2 else 0),i%2==1)
chain(-1.05,-.80,1.05,.72,14,.07,0);chain(-1.05,.72,1.05,-.80,14,.07,.05)
# つる
cy=-.17;d=np.abs(np.hypot(X,np.minimum(Y-cy,0))-.215);ok=(d<.062)&(Y<.12);put(.25+np.sqrt(np.maximum(.062**2-d*d,0)),ok,3)
# 胴: 角の丸い盾の形
bx,by,w,h,rr=0,.23,.36,.30,.11
q=np.hypot(np.maximum(np.abs(X-bx)-(w-rr),0),np.maximum(np.abs(Y-by)-(h-rr),0))-rr
ins=-q;ok=q<0;prof=np.clip(ins/.055,0,1);body=.36+.075*np.sqrt(np.maximum(1-(1-prof)**2,0))
rim=np.exp(-((ins-.085)/.013)**2)*.022;put(body-rim,ok,2)
for sx in(-1,1):
    for sy in(-1,1):
        d=np.hypot(X-bx-sx*(w-.068),Y-by-sy*(h-.068));ok=d<.034;put(.44+np.sqrt(np.maximum(.034**2-d*d,0))*.9,ok,2)
d=np.hypot(X,Y-.20);ok=(d<.125);put(.445+.02*np.clip((.125-d)/.02,0,1),ok,2)
hole=(np.hypot(X,Y-.165)<.043)|((np.abs(X)<.019+.10*np.clip(Y-.18,0,.2)*.9)&(Y>.165)&(Y<.285));M[hole]=4;H[hole]=.38
A=M>0
Hs=np.where(A,H,-.05)+N*.007
gy,gx=np.gradient(Hs,2/S);n=np.stack([-gx,-gy,np.ones_like(gx)*.85],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
L=np.array([-.45,-.68,.58]);L/=np.linalg.norm(L);df=np.clip((n*L).sum(-1),0,1);hv=L+np.array([0,0,1]);hv/=np.linalg.norm(hv);sp=np.clip((n*hv).sum(-1),0,1)
bk=np.clip((n*np.array([.6,.6,.3])).sum(-1),0,1)
pal={1:([74,72,74],[214,206,190],26,.75),2:([92,58,22],[246,205,120],30,.8),3:([70,68,72],[226,220,206],34,.9),4:([14,8,5],[30,18,10],10,0)}
rgb=np.zeros((S,S,3),np.float32)
for m,(a,b,p,k) in pal.items():
    t=(df*.95+.05)[...,None];c=np.array(a)*(1-t)*.55+np.array(b)*t*.86+(sp**p*k*210)[...,None]+(bk*26)[...,None]*np.array([1,.75,.5]);rgb=np.where((M==m)[...,None],c,rgb)
rust=np.clip((N-.55)*4,0,1)[...,None]*np.isin(M,[1,3])[...,None]*.45;rgb=rgb*(1-rust)+rgb*np.array([1.0,.68,.42])*rust
grime=np.clip((.46-N)*3,0,1)[...,None]*(M==2)[...,None]*.5;rgb*=1-grime*np.array([.5,.55,.6])
def blur(a,r): return np.asarray(Image.fromarray(np.clip(a*255,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)),np.float32)/255
top=np.where(np.isin(M,[2,3,4]),1.,0.);sh=np.roll(np.roll(blur(top,14),16,0),10,1);low=(M==1)[...,None];rgb=np.where(low,rgb*(1-.62*sh[...,None]),rgb)
im=np.dstack([np.clip(rgb,0,255),A*255]).astype('uint8');I=Image.fromarray(im)
e=Image.fromarray((A*255).astype('uint8')).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1.2));bg=Image.new('RGBA',(S,S),(26,15,8,0));bg.putalpha(e);bg.alpha_composite(I)
bg.resize((256,256),Image.LANCZOS).save(sys.argv[1]);print(bg.size)
