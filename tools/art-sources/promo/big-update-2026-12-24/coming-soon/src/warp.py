# 演奏の写真(SINGULARITY の本物の画面)の道の奥を中心に置き、道が渦になって吸いこまれる形にゆがめ、黒いガラスのように割り、すき間から金の光を漏らす。足した物は、割れ目・光・色の寄せだけ
import numpy as np,sys
from PIL import Image, ImageFilter
N=1400; rng=np.random.default_rng(int(sys.argv[1]) if len(sys.argv)>1 else 5)
src=np.asarray(Image.open('a/sgS.webp').convert('RGB'),np.float32)/255; H,W,_=src.shape
yy,xx=np.mgrid[0:N,0:N].astype(np.float32); cx=cy=N/2; X0=xx-cx; Y0=yy-cy; r0=np.hypot(X0,Y0)+1e-3; th=np.arctan2(Y0,X0)
# とがった欠片(中心からの距離と向きで分ける)
A,B=1.05,1.75; m=150; sl=rng.uniform(np.log(40),np.log(1050),m); st=rng.uniform(-np.pi,np.pi,m); L=np.log(r0+14)
d1=np.full((N,N),1e9,np.float32); d2=d1.copy(); idx=np.zeros((N,N),np.int32)
for i in range(m):
    dt=np.abs((th-st[i]+np.pi)%(2*np.pi)-np.pi); d=np.abs(L-sl[i])*A*.8+dt*B*.9+.35*np.abs((L-sl[i])*A-dt*B)
    n=d<d1; d2=np.where(n,d1,np.minimum(d2,d)); idx=np.where(n,i,idx); d1=np.where(n,d,d1)
gap=(d2-d1)*r0*.34
rs=np.exp(sl); sx=cx+rs*np.cos(st); sy=cy+rs*np.sin(st)
off=rng.normal(0,1,(m,2))*np.clip(rs/26,2,24)[:,None]; tl=rng.normal(0,.085,m)
dx=xx-sx[idx]; dy=yy-sy[idx]; X=X0+off[idx,0]-dy*tl[idx]; Y=Y0+off[idx,1]+dx*tl[idx]
R=np.hypot(X,Y)+1e-3; T=np.arctan2(Y,X)
K=3; T=T+1.55*np.log(R/420+.10)*-.62; per=2*np.pi/K; ph=np.abs((T-1.25+per/2)%per-per/2)*np.sign((T-1.25+per/2)%per-per/2)   # 道を3本の渦に
an=ph/(per/2)*np.radians(20.5)
rad=60+R*1.52
ax,ay=W*.455,H*.035
U=ax+rad*np.sin(an); V=ay+rad*np.cos(an)
mir=lambda v,n:np.abs(((v+n)%(2*n))-n)
V=mir(V,H*.86); U=np.clip(U,0,W-1.01); V=np.clip(V,0,H-1.01)
x0=U.astype(int); y0=V.astype(int); fx=(U-x0)[...,None]; fy=(V-y0)[...,None]
im=(src[y0,x0]*(1-fx)+src[y0,x0+1]*fx)*(1-fy)+(src[y0+1,x0]*(1-fx)+src[y0+1,x0+1]*fx)*fy
l=im@np.array([.3,.55,.15],np.float32); t=np.clip((l-.09)/.80,0,1)**1.25
P=np.array([[.010,.009,.018],[.22,.115,.02],[.86,.55,.13],[1,.94,.70]],np.float32); q=t*3; k=np.clip(q.astype(int),0,2); f=(q-k)[...,None]; gold=P[k]*(1-f)+P[k+1]*f
teal=np.clip((np.maximum(im[...,2],im[...,1])-im[...,0]-.10)*3,0,1)[...,None]
out=gold*(1-.5*teal)+im*1.25*(.5*teal)
out*=(.62+.75*rng.random(m))[idx][...,None]
out+=(np.clip((dx*.6-dy)/200,-.4,1)*.10)[...,None]*np.array([1,.86,.55])
wid=1.6+4.2*np.exp(-r0/260)+r0/420; crack=np.clip(1.25-gap/wid,0,1)
blur=lambda a,s:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(s)),np.float32)/255
fade=.55+.75*np.exp(-r0/360); g1=blur(crack,5); g2=blur(crack,22)
out=out*(1-crack[...,None])+crack[...,None]*np.array([1,.88,.50])*np.minimum(1,fade)[...,None]
out+=(g1*.75*fade)[...,None]*np.array([1,.62,.15])+(g2*.85*fade)[...,None]*np.array([.95,.45,.06])
ring=np.exp(-((r0-78)/7)**2)*(1.15+.5*np.cos(th+.8))+.6*np.exp(-(np.clip(r0-78,0,None)/26)); ring*=(r0>60)
out+=np.exp(-(r0/215)**1.5)[...,None]*np.array([.9,.52,.12])*.5
hole=(1/(1+np.exp(np.clip((r0-70)/2.5,-40,40)))); out=out*(1-hole[...,None])+ring[...,None]*np.array([1,.86,.48])
out*=np.clip(1.1-(r0/(N*.66))**2.2*.6,.3,1)[...,None]
Image.fromarray((np.clip(out,0,1)*255).astype('uint8')).save('a/warp.webp')
