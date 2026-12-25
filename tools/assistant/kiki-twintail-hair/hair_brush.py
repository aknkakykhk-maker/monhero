#!/usr/bin/env python3
"""ききのツインテールの髪のちぎれを直す道具(つなぎ描き・すき間の残り消し・縁のギザギザ取り)"""
import numpy as np, cv2
from scipy.ndimage import gaussian_filter as G, gaussian_filter1d as G1
from scipy.spatial import cKDTree
from scipy.interpolate import splprep, splev
from skimage import measure
SS=4
def spline(pts,step=0.2,extra=None):
    p=np.array(pts,float);n=np.r_[0,np.cumsum(np.hypot(*np.diff(p[:,:2],axis=0).T))]
    from scipy.interpolate import PchipInterpolator,CubicSpline
    u=np.arange(0,n[-1],step);c=CubicSpline(n,p[:,:2],bc_type='natural')
    xy=c(u);d=c(u,1);d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9
    e=PchipInterpolator(n,p[:,2:])(u) if p.shape[1]>2 else None
    return u,xy,d,e
def grid(x0,y0,x1,y1):
    ys,xs=np.mgrid[0:(y1-y0)*SS,0:(x1-x0)*SS]
    return np.stack([x0+(xs+.5)/SS-.5,y0+(ys+.5)/SS-.5],-1)
def down(a):
    h,w=a.shape[:2];return a.reshape(h//SS,SS,w//SS,SS,-1).mean((1,3))
def ss(x,a,b):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def big(m,n):
    """n 画素より小さいかたまりを除く"""
    k,l,st,_=cv2.connectedComponentsWithStats(m.astype(np.uint8),connectivity=8);ok=st[:,4]>=n;ok[0]=False;return ok[l]
class Art:
    def __init__(s,im):
        a=np.array(im.convert('RGBA')).astype(np.float64)/255
        s.c=a[...,:3].copy();s.a=a[...,3].copy();s.H,s.W=s.a.shape;s.orig=a.copy()
        s.touch=np.zeros_like(s.a);s.manual=np.zeros_like(s.a);s.keep=np.zeros_like(s.a)
        r,g,b=[a[...,i] for i in range(3)];s.cloth=(r>.55)&(b<.46*r)&(g<.52*r)&(s.a>.5)
        s.cloth=big(s.cloth,150)   # 赤い服(髪の線にまじる赤黒い点は外す)
    def box(s,p,m):
        p=np.asarray(p)[:,:2]
        return max(0,int(p[:,0].min()-m)),max(0,int(p[:,1].min()-m)),min(s.W,int(p[:,0].max()+m)+2),min(s.H,int(p[:,1].max()+m)+2)
    def poly(s,pts,smooth=True):
        """多角形の被い(0〜1・なめらかな縁)"""
        p=np.array(pts,float);x0,y0,x1,y1=s.box(p,4)
        m=np.zeros(((y1-y0)*8,(x1-x0)*8),np.uint8)
        cv2.fillPoly(m,[np.round((p-[x0,y0]+.5)*8).astype(np.int32)],255)
        m=cv2.resize(m,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA)/255.
        o=np.zeros_like(s.a);o[y0:y1,x0:x1]=m;return o
    def clear(s,m,gray=False):
        """消す。gray=True は灰色っぽい残りの画素だけ(となりの手・服の線を残す)"""
        m=m*(~s.cloth)
        if gray:m=m*((s.orig[...,0]-s.orig[...,1])<.26)*(s.orig[...,0]>.3)
        s.a*=1-m;s.touch=np.maximum(s.touch,(m>0));s.manual=np.maximum(s.manual,m>0)
    def inpaint(s,m,dark=None,k=0.0):
        """m の所の色を、まわりの髪の色からつなぐ(透け方はそのまま)"""
        hole=(m>0.02)|(s.a<0.98);ys,xs=np.where(m>0.02)
        if not len(ys):return
        y0,y1,x0,x1=max(0,ys.min()-12),min(s.H,ys.max()+13),max(0,xs.min()-12),min(s.W,xs.max()+13)
        c=s.c[y0:y1,x0:x1].copy();h=hole[y0:y1,x0:x1]
        src=~h
        if src.sum()<5:return
        for i in range(3):
            v=c[...,i].copy();num=v*src;den=src.astype(float)
            # 近い所を強く見る重ね合わせで初期値→なめらかにつなぐ
            acc=np.zeros_like(v);w=np.zeros_like(v)
            for sg in(1,2,4,8):
                a=G(num,sg);b=G(den,sg);q=10.0**-sg;acc+=q*a;w+=q*b
            v[h]=(acc/np.maximum(w,1e-12))[h]
            c[...,i]=v
        if dark is not None:c[h]=c[h]*(1-k)+np.array(dark)/255*k
        mm=np.clip(m[y0:y1,x0:x1],0,1)[...,None]
        s.c[y0:y1,x0:x1]=np.where(h[...,None],s.c[y0:y1,x0:x1]*(1-mm)+c*mm,s.c[y0:y1,x0:x1])
        s.touch=np.maximum(s.touch,m>0.02)
    def shade(s,m):
        """m のまわりの髪の、影のほうの色"""
        ys,xs=np.where(m>.1)
        if not len(ys):return (178,34,102)
        b=np.s_[max(0,ys.min()-9):ys.max()+10,max(0,xs.min()-9):xs.max()+10];c=s.c[b]*255;r,g,bl=[c[...,i] for i in range(3)]
        h=((r-g)>60)&(bl>.42*r)&(bl-g>20)&(s.a[b]>.95)&(m[b]<.05)&(r>120);p=c[h]
        if len(p)<20:return (178,34,102)
        L=p.sum(1);lo,hi=np.percentile(L,[14,38]);return tuple(p[(L>=lo)&(L<=hi)].mean(0))
    def solid(s,m):
        """m の所を不透明にする(色は先に inpaint)"""
        s.a=np.maximum(s.a,m);s.touch=np.maximum(s.touch,m>0)
    def fill(s,pts,dark=None,k=0.0,pale=False):
        """多角形の中を、まわりの髪の色でうめる。pale=True は白っぽい残りの画素だけ"""
        m=s.poly(pts)
        if pale:m=m*np.clip(G((s.c.min(-1)>pale/255)*1.,.6)*1.6,0,1)
        if dark=='local':dark=s.shade(m)
        s.manual=np.maximum(s.manual,m>0);s.inpaint(np.clip(G(m,.5)*1.5,0,1),dark,k);s.solid(m)
    def edge(s,pts,out,inn,side=1,line=0.0,lw=1.1,col=(150,28,88),ends=3,tp=(0,0)):
        """なめらかな輪郭。side 側(進む向きの右=1)を out 画素ぶん消し、反対側を inn 画素ぶん埋める"""
        u,xy,d,_=spline(pts);x0,y0,x1,y1=s.box(xy,max(out,inn)+3);g=grid(x0,y0,x1,y1)
        dist,i=cKDTree(xy).query(g.reshape(-1,2));i=i.reshape(g.shape[:2]);dist=dist.reshape(i.shape)
        v=g-xy[i];sd=(v[...,1]*d[i][...,0]-v[...,0]*d[i][...,1])*side  # 正=外
        sd=np.sign(sd)*dist;L=u[-1];al=ss(u[i],0,ends)*ss(L-u[i],0,ends);ok=(i>0)&(i<len(u)-1)
        tw=(ss(u[i],0,tp[0]) if tp[0] else 1.)*(ss(L-u[i],0,tp[1]) if tp[1] else 1.)   # 端へ向けて帯を細らせる(隣の毛に段を作らない)
        F=lambda m:s._put(down(m.astype(float))[...,0],x0,y0,x1,y1)
        inside=F(ok&(sd<=0)&(sd>-inn*tw));outside=F(ok&(sd>0)&(sd<out*tw))*(1-s.keep)
        need=inside*(s.a<.98)
        s.inpaint(np.clip(need,0,1));s.solid(inside)
        outside=outside*(~s.cloth);s.a*=1-outside;s.manual=np.maximum(s.manual,(outside+need)>0);s.touch=np.maximum(s.touch,outside>0)
        # 半端な縁の色は内側の色で
        e=F(ok&(np.abs(sd)<1.2));s.inpaint(e*(s.a<.98))
        if line:
            m=F(np.where(ok,np.exp(-((sd+lw*.6)/lw)**2)*line*al,0))[...,None]
            s.c=s.c*(1-m)+np.array(col)/255*m
    def _put(s,m,x0,y0,x1,y1):
        o=np.zeros_like(s.a);o[y0:y1,x0:x1]=m;return o
    def strand(s,pts,outer=1,hi=(255,178,208),base=(250,104,165),sh=(208,48,118),ln=(138,20,78),
               fade=(8,0),behind=False,hs=(0.0,.25,.6,.9),hl=.9,dk_end=.0,dk_st=.0,line=.85,rim=.18):
        """毛を1本描く。pts=(x,y,太さ)。outer 側(進む向きの右=1)が明るく、反対側に濃い線"""
        u,xy,d,w=spline(pts);w=w[:,0];x0,y0,x1,y1=s.box(xy,w.max()/2+3);g=grid(x0,y0,x1,y1)
        dist,i=cKDTree(xy).query(g.reshape(-1,2));i=i.reshape(g.shape[:2]);dist=dist.reshape(i.shape)
        v=g-xy[i];sg=np.sign((v[...,1]*d[i][...,0]-v[...,0]*d[i][...,1])*outer);r=np.maximum(w[i]/2,.01)
        cov=dist<=r;q=np.clip(sg*dist/r,-1,1)          # +1=外の縁 -1=内の縁
        t=u[i]/u[-1];H=ss(t,hs[0],hs[1]+1e-6)*(1-ss(t,hs[2],hs[3]))*hl
        C=lambda k:np.array(k,float)/255
        col=np.broadcast_to(C(base),g.shape[:2]+(3,)).copy()
        def mix(col,k,m):return col*(1-m[...,None])+C(k)*m[...,None]
        col=mix(col,sh,ss(-q,-.05,.95)*.75)
        col=mix(col,hi,H*np.exp(-((q-.38)/.42)**2))
        col=mix(col,sh,ss(t,.72,1)*dk_end);col=mix(col,sh,(1-ss(t,.02,.2))*dk_st)
        px=(1-np.abs(q))*r                                # 縁からの画素
        col=mix(col,ln,(q<0)*np.exp(-(px/1.0)**2)*line)
        col=mix(col,sh,(q>0)*np.exp(-(px/.7)**2)*rim)
        A=cov*ss(u[i],0,max(fade[0],1e-6))*(ss(u[-1]-u[i],0,fade[1]) if fade[1] else 1)
        a=down(A)[...,0];pc=down(col*A[...,None]);b=np.s_[y0:y1,x0:x1]
        A0=s.a[b];C0=s.c[b]
        if behind:na=A0+a*(1-A0);npc=C0*A0[...,None]+pc*(1-A0)[...,None]
        else:na=a+A0*(1-a);npc=pc+C0*(A0*(1-a))[...,None]
        s.c[b]=np.where(na[...,None]>1e-4,npc/np.maximum(na,1e-4)[...,None],C0);s.a[b]=na
        s.touch[b]=np.maximum(s.touch[b],a>0)
    def hairlike(s):
        """髪(桃色)の所の目安 0〜1"""
        r,g,b=[s.c[...,i]*255 for i in range(3)];m=((r-g)>35)&((b-g)>15)&(b>.52*r)&(s.a>.9)
        m=G(m*1.,2.2);t=G((s.a>.9)*1.,2.2);return ss(m/np.maximum(t,1e-3),.55,.85)*(t>.02)
    def smooth_edge(s,roi,keep=(),sig=3.2,lim=1.7,minlen=40):
        """髪の輪郭だけ、線に沿ってならす(太さは変えない=両側へ同じだけ動く・ずらしは lim 画素まで)"""
        x0,y0,x1,y1=roi;hl=s.hairlike();P=np.pad(s.a[y0:y1,x0:x1],1)
        W=np.zeros_like(s.a);new=np.zeros(((y1-y0)*8,(x1-x0)*8),np.uint8);polys=[]
        K=np.zeros_like(s.a)
        for k in keep:K=np.maximum(K,s.poly(k))
        for c in measure.find_contours(P,.5):
            p=c[:,::-1]-1
            closed=np.allclose(p[0],p[-1])
            L=np.hypot(*np.diff(p,axis=0).T);u=np.r_[0,np.cumsum(L)]
            if u[-1]<minlen:polys.append(p);continue
            n=int(u[-1]*2);uu=np.linspace(0,u[-1],n,endpoint=False);q=np.stack([np.interp(uu,u,p[:,j]) for j in(0,1)],1)
            md='wrap' if closed else 'nearest';sm=lambda z:G1(z,sig*2,axis=0,mode=md)
            t=sm(q);t=t+(q-t)-0*q if False else 2*t-sm(t)
            dv=t-q;l=np.linalg.norm(dv,axis=1,keepdims=True);dv*=np.minimum(1,lim/np.maximum(l,1e-6))
            xi=np.clip(np.round(q[:,0]+x0).astype(int),0,s.W-1);yi=np.clip(np.round(q[:,1]+y0).astype(int),0,s.H-1)
            w=np.maximum.reduce([hl[np.clip(yi+a,0,s.H-1),np.clip(xi+b,0,s.W-1)] for a in(-2,0,2) for b in(-2,0,2)])*0+hl[yi,xi]
            w=w*(1-K[yi,xi]);w=G1(ss(w,.3,.8),4,mode=md)
            q2=q+dv*w[:,None];polys.append(q2)
            for X,Y,ww in zip(xi,yi,w):
                if ww>.02:W[max(0,Y-3):Y+4,max(0,X-3):X+4]=np.maximum(W[max(0,Y-3):Y+4,max(0,X-3):X+4],ww)
        cv2.fillPoly(new,[np.round((p+.5)*8).astype(np.int32) for p in polys],255)
        na=cv2.resize(new,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA)/255.
        na=G(na,.45);A=s.a.copy();b=np.s_[y0:y1,x0:x1]
        W=np.clip(G(W,1),0,1)
        old=s.a.copy();s.a[b]=A[b]*(1-W[b])+na*W[b]
        # 縁の色: 輪郭に沿った向きにだけならす(点々を消す。奥の線・毛の流れは残る)
        ys,xs=np.where((W>.03)&(s.a>.003));pts=[];tan=[];idx=[];n0=0;rng=[]
        for p in polys:
            if len(p)<20:continue
            d=np.gradient(G1(p,4,axis=0,mode='nearest'),axis=0);d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9
            pts.append(p+[x0,y0]);tan.append(d);rng+=[(n0,len(p))]*len(p);n0+=len(p)
        P0=np.concatenate(pts);T0=np.concatenate(tan);rng=np.array(rng)
        z=np.stack([xs,ys],1).astype(float);dist,i=cKDTree(P0).query(z);k=dist<4.2
        z,i,xs,ys,dist=z[k],i[k],xs[k],ys[k],dist[k]
        nr=np.stack([-T0[:,1],T0[:,0]],1);v=z-P0[i];dn=(v*nr[i]).sum(1)
        probe=P0+nr*2.5;pa=old[np.clip(np.round(probe[:,1]).astype(int),0,s.H-1),np.clip(np.round(probe[:,0]).astype(int),0,s.W-1)]
        insg=np.where(G1((pa>.5)*1.,5)>.5,1,-1)       # 法線の、髪がある側
        depth=dn*insg[i];src=np.maximum(depth,.9)      # いちばん外の画素も、少し内側の色を使う
        from scipy.ndimage import map_coordinates as mc
        num=np.zeros((len(z),3));den=np.zeros(len(z));al=np.clip((old-.6)/.4,0,1)
        for o in range(-14,15,2):
            j=rng[i,0]+np.clip(i-rng[i,0]+o,0,rng[i,1]-1)
            q=P0[j]+nr[j]*(insg[j]*src)[:,None];wt=np.exp(-(o/2/3.4)**2/2)
            A_=mc(al,[q[:,1],q[:,0]],order=1)*wt+1e-9;den+=A_
            for ch in range(3):num[:,ch]+=A_*mc(s.c[...,ch]*al,[q[:,1],q[:,0]],order=1)/np.maximum(mc(al,[q[:,1],q[:,0]],order=1),1e-3)
        col=num/den[:,None];st=(1-ss(depth,1.2,3.4))*np.clip(W[ys,xs]*1.3,0,1)*(den>.4)
        s.c[ys,xs]=s.c[ys,xs]*(1-st[:,None])+col*st[:,None]
        s.touch=np.maximum(s.touch,W>.02)
    def drop_bits(s,roi,maxpx=150):
        x0,y0,x1,y1=roi;n,l,st,_=cv2.connectedComponentsWithStats((s.a>.03).astype(np.uint8),connectivity=8)
        for i in range(1,n):
            X,Y,w,h,ar=st[i]
            if ar<=maxpx and X>=x0 and Y>=y0 and X+w<=x1 and Y+h<=y1:s.a[l==i]=0;s.touch[l==i]=1;s.manual[l==i]=1
    def degray(s,roi,dark=(186,36,106),k=.55):
        """髪のすき間に残った灰色・白っぽい所(背景の残り)を、まわりの髪の影の色に"""
        x0,y0,x1,y1=roi;c=s.c*255;mx,mn=c.max(-1),c.min(-1);r,g,b=[c[...,i] for i in range(3)]
        hair=((r-g)>35)&((b-g)>15)&(b>.5*r)&(s.a>.9);near=G(hair*1.,4)/np.maximum(G((s.a>.9)*1.,4),1e-3)
        m=((mx-mn)<.24*mx)&(mx<238)&(mx>95)&(near>.62)&(s.a>.6);z=np.zeros_like(m);z[y0:y1,x0:x1]=1;m&=z>0
        m=big(m,5);m=cv2.dilate(m.astype(np.uint8),np.ones((3,3),np.uint8))>0;m&=~s.cloth;f=np.clip(G(m*1.,.6)*1.5,0,1)
        s.gray=int(m.sum());s.inpaint(f,dark,k);s.manual=np.maximum(s.manual,m)
    def image(s):
        from PIL import Image
        # 触っていない画素は元の値のまま返す
        o=np.concatenate([s.c,s.a[...,None]],-1);t=(s.touch>0)[...,None]
        o=np.where(t,o,s.orig);r,g,b=[s.orig[...,i]*255 for i in range(3)]
        guard=big((s.orig[...,3]>.98)&((b-g<12)|(b<.45*r))&(r-g>18)&(r>90),60)&(s.manual==0)      # 服・肌・髪ゴムは元の画素のまま
        s.guarded=guard&t[...,0];o=np.where(guard[...,None],s.orig,o)
        u=np.clip(np.round(o*255),0,255).astype(np.uint8);u[u[...,3]==0]=0
        return Image.fromarray(u,'RGBA')
