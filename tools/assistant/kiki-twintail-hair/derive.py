import sys,os,io
import numpy as np,cv2
from PIL import Image
from concurrent.futures import ProcessPoolExecutor as P
"""直した全身画から、立ち絵・胸から上・顔アイコンを作る。変わった所だけを写し、ほかの画素・位置・大きさは今の絵のまま
  python3 tools/assistant/kiki-twintail-hair/derive.py <直した全身画のフォルダ> <出力フォルダ>   (今の絵=直す前の派生がある版で回す)
"""
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..",".."));A=R+"/monster-hero/images/assistant/"
SRC=R+"/tools/art-sources/assistants/kiki/twintail/received-2026-11-25/"
E=['normal','happy','wink','surprise','troubled','angry','crying','excited','sleep']
def rd(f):return np.array(Image.open(f).convert('RGBA')).astype(np.float32)/255
def pm(a):return np.dstack([a[...,:3]*a[...,3:],a[...,3:]])
def gray(p):return (p[...,:3].mean(-1)+(1-p[...,3])*.5).astype(np.float32)
def warp(p,M,wh):
    k=M[0,0]
    if k<1:p=cv2.GaussianBlur(p,(0,0),max(.01,.45*(1/k-1)+.05)) if k<.9 else p
    return cv2.warpAffine(p,M,wh,flags=cv2.INTER_LANCZOS4 if k>=.9 else cv2.INTER_AREA|cv2.INTER_CUBIC,borderValue=0)
def fit(o,t):
    """old の全身 → 派生の絵 への 倍率とずらし"""
    H,W=t.shape;best=(-1,)
    for k in np.r_[np.arange(.25,1.6,.03)]:
        q=.3 if max(H,W)>400 else .6
        G=cv2.resize(o,None,fx=k*q,fy=k*q,interpolation=cv2.INTER_AREA);T=cv2.resize(t,None,fx=q,fy=q,interpolation=cv2.INTER_AREA)
        T=T[:min(T.shape[0],int(T.shape[1]*1.3))];G=cv2.copyMakeBorder(G,70,70,70,70,cv2.BORDER_CONSTANT,value=.5)
        if T.shape[0]>G.shape[0] or T.shape[1]>G.shape[1]:continue
        m=cv2.minMaxLoc(cv2.matchTemplate(G,T,cv2.TM_CCOEFF_NORMED))
        if m[1]>best[0]:best=(m[1],k,(m[3][0]-70)/q,(m[3][1]-70)/q)
    _,k,x,y=best;M=np.array([[k,0,-x],[0,k,-y]],np.float32)
    # 細かい合わせ(倍率・ずらし)を最小二乗で
    from scipy.optimize import minimize
    yy=slice(0,min(H,int(W*1.3)));tt=cv2.GaussianBlur(t,(0,0),1.2)[yy]
    def f(v):
        w=cv2.warpAffine(cv2.GaussianBlur(o,(0,0),1.2/max(v[0],.3)),np.array([[v[0],0,v[1]],[0,v[3],v[2]]],np.float32),(W,H),flags=cv2.INTER_LINEAR,borderValue=.5)[yy];return float(((w-tt)**2).mean())
    r=minimize(f,[k,-x,-y,k],method='Nelder-Mead',options=dict(initial_simplex=np.array([[k,-x,-y,k]]+[[k*(1+.01*(i==0)),-x+2*(i==1),-y+2*(i==2),k*(1+.01*(i==3))] for i in range(4)]),xatol=1e-4,fatol=1e-10,maxiter=300));v=r.x
    return np.array([[v[0],0,v[1]],[0,v[3],v[2]]],np.float32),r.fun**.5
def job(a):
    kind,e=a;src=SRC+'kiki_twintail'+('' if e=='normal' else '__'+e)+'.png'
    o,n=rd(src),rd(sys.argv[1]+f'/kiki_twintail__{e}.png');dst={'stand':A+f'stand-twintail/kiki_{e}.webp','bust':A+f'twintail/kiki_{e}.webp','face':A+f'twintail/face/kiki_{e}.PNG'}[kind]
    if not os.path.exists(dst):return None
    t=rd(dst);H,W=t.shape[:2];po,pn=pm(o),pm(n);M,err=fit(gray(po),gray(pm(t)))
    wo,wn=[np.clip(warp(p,M,(W,H)),0,1) for p in(po,pn)]
    d=np.abs(wo-wn).max(-1);m=cv2.GaussianBlur(cv2.dilate((d>.02).astype(np.float32),np.ones((3,3))),(0,0),.8)[...,None]
    q=pm(t)*(1-m)+wn*m;al=np.clip(q[...,3:],0,1);c=np.where(al>1e-3,q[...,:3]/np.maximum(al,1e-3),0)
    keep=m[...,0]<.004;out=np.round(np.clip(np.dstack([c,al]),0,1)*255).astype(np.uint8);T=np.round(t*255).astype(np.uint8);out[keep]=T[keep];out[out[...,3]==0]=0
    os.makedirs(sys.argv[2]+f'/{kind}',exist_ok=True);Image.fromarray(out,'RGBA').save(sys.argv[2]+f'/{kind}/kiki_{e}.png')
    return kind,e,(W,H),M.round(3).tolist(),'誤差',round(err,4),'変えた画素',int((~keep).sum())
if __name__=='__main__':
    J=[(k,e) for k in('stand','bust','face') for e in E]
    with P(4) as p:
        for r in p.map(job,J):
            if r:print(*r)
