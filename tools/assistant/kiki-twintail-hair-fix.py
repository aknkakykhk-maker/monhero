#!/usr/bin/env python3
"""ききのツインテールの髪のちぎれを直す(助手部ナカヨシ・2026-12-26)。

原本(received-2026-11-25/*.png)の髪の傷んだ所だけを直して書く。直すこと: ちぎれた毛のつなぎ描き(strand)・
すき間の灰色の残り消し(fill / clear)・髪の輪郭のギザギザ取り(smooth_edge)。服・肌・髪ゴムの画素は元のまま。
表情ごとに座標がちがうので、FIX に1つずつ足す。
  python3 tools/assistant/kiki-twintail-hair-fix.py happy 出力.png    (要る物: numpy scipy scikit-image opencv-python-headless)
"""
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
        s.touch=np.zeros_like(s.a);s.manual=np.zeros_like(s.a)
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
    def solid(s,m):
        """m の所を不透明にする(色は先に inpaint)"""
        s.a=np.maximum(s.a,m);s.touch=np.maximum(s.touch,m>0)
    def fill(s,pts,dark=None,k=0.0,pale=False):
        """多角形の中を、まわりの髪の色でうめる。pale=True は白っぽい残りの画素だけ"""
        m=s.poly(pts)
        if pale:m=m*np.clip(G((s.c.min(-1)>pale/255)*1.,.6)*1.6,0,1)
        s.manual=np.maximum(s.manual,m>0);s.inpaint(np.clip(G(m,.5)*1.5,0,1),dark,k);s.solid(m)
    def edge(s,pts,out,inn,side=1,line=0.0,lw=1.1,col=(150,28,88),ends=3):
        """なめらかな輪郭。side 側(進む向きの右=1)を out 画素ぶん消し、反対側を inn 画素ぶん埋める"""
        u,xy,d,_=spline(pts);x0,y0,x1,y1=s.box(xy,max(out,inn)+3);g=grid(x0,y0,x1,y1)
        dist,i=cKDTree(xy).query(g.reshape(-1,2));i=i.reshape(g.shape[:2]);dist=dist.reshape(i.shape)
        v=g-xy[i];sd=(v[...,1]*d[i][...,0]-v[...,0]*d[i][...,1])*side  # 正=外
        sd=np.sign(sd)*dist;L=u[-1];al=ss(u[i],0,ends)*ss(L-u[i],0,ends);ok=(i>0)&(i<len(u)-1)
        F=lambda m:s._put(down(m.astype(float))[...,0],x0,y0,x1,y1)
        inside=F(ok&(sd<=0)&(sd>-inn));outside=F(ok&(sd>0)&(sd<out))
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
            t=sm(q);t=2*t-sm(t)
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
            if ar<=maxpx and X>=x0 and Y>=y0 and X+w<=x1 and Y+h<=y1:s.a[l==i]=0
    def image(s):
        from PIL import Image
        # 触っていない画素は元の値のまま返す
        o=np.concatenate([s.c,s.a[...,None]],-1);t=(s.touch>0)[...,None]
        o=np.where(t,o,s.orig);r,g,b=[s.orig[...,i]*255 for i in range(3)]
        guard=big((s.orig[...,3]>.98)&((b-g<12)|(b<.45*r))&(r-g>18)&(r>90),60)&(s.manual==0)      # 服・肌・髪ゴムは元の画素のまま
        s.guarded=guard&t[...,0];o=np.where(guard[...,None],s.orig,o)
        u=np.clip(np.round(o*255),0,255).astype(np.uint8);u[u[...,3]==0]=0
        return Image.fromarray(u,'RGBA')


def happy_base(s):
    s.drop_bits((225,300,770,790))
    s.smooth_edge((225,290,770,790),keep=[[(648,572),(664,572),(664,588),(648,592)],[(316,614),(336,612),(336,640),(320,632)]])
    # ---- 左のツインテール ----
    s.edge([(304,630.7),(296,634),(284,641),(272,651),(262,662),(253,674),(246,686),(240.5,698),(237.5,710),(237,722),(239.5,734),(245,744),(252,751),(260,755.3),(269,757.2),(276,757.3),(282,757.6)],13,3,side=1,line=.55)
    s.fill([(250.5,699),(253,704),(253.3,722),(256,738),(262,750),(256,749.5),(248.6,741),(246,734),(246,726),(247.6,714),(248.6,706)],(176,26,98),.9);s.fill([(257,741),(263,743),(268,750),(275,753),(272,757.5),(264,755),(259,750)],(172,26,96),.8)
    soft=dict(hl=0,line=.8,rim=.5,ln=(138,14,76))
    s.strand([(251.5,700,1.4),(249.6,712,3),(249,724,4.2),(251.2,736,4.4),(256.5,747,4),(265,754.5,2.4)],outer=1,base=(214,48,122),sh=(178,26,98),fade=(7,8),**soft)
    s.strand([(254,722,1.2),(256,733,2.6),(261,744,3.2),(268.5,752,2)],outer=1,base=(202,40,114),sh=(170,24,94),fade=(6,7),**soft)
    s.clear(s.poly([(346.9,677),(349.9,682.7),(344,687),(345,682)]))
    # ---- 左の横髪 ----
    gl=[(274,469),(268.5,481),(264,493),(261,505),(259.8,517),(260.5,529),(261.5,541),(262.5,555),(267,569),(273.5,581.5),(282.5,593),(293,602.5),(304,609.3),(309,610.5)]
    gr=[(275.5,469),(273,482),(270.5,494),(268.5,506),(267.6,518),(268,530),(270,542),(273.5,554),(278,566),(283,576),(288.5,586),(295,595.5),(302.5,603.5),(310,609.5)]
    s.clear(s.poly(gl+gr[::-1]))
    s.edge(gr,0,3,side=1,line=.5,ends=10)
    s.edge(gl[:6],0,2.5,side=-1,line=.35,ends=10)
    s.clear(s.poly([(249,524),(252.3,527),(253.4,536),(255,545),(258.3,557),(263.3,570),(270.5,583.3),(280.8,595.3),(291.3,604.8),(302.5,612.3),(313,617.3),(300,626),(268,603),(250,570),(246,540)]))
    return s
def happy(s):
    happy_base(s)
    s.strand([(255.6,512,6.4),(255.9,526,7.4),(258.3,541,8.2),(262,555,8),(267,569,6.8),(273.5,581.5,5.6),(282.5,593,4.8),(293,602.5,4.2),(304,610,3.3),(314,615.5,1.6)],outer=1,fade=(28,0),hs=(0,.1,.35,.7),hl=.35,dk_end=.6)
    s.strand([(319,625.5,2.5),(305,627,5),(290,631,6),(276,638.5,6.2),(264,648.5,6.2),(253.5,660,6.2),(245,672.5,6),(238.8,686,5.8),(235.4,699,5.4),(234.8,712,4.8),(236.8,724,3.6),(241,735,2)],outer=1,fade=(13,0),hs=(.06,.18,.45,.8),dk_end=.6,dk_st=.6)
    # ---- 右の横髪 ----
    s.fill([(673.4,461.5),(676,462.5),(680.2,473),(682.3,484),(682.8,495),(680.3,488),(677.6,481),(675,472)],(168,18,88),.9)
    s.fill([(684,500),(687,506),(686,515),(681.5,523.5),(678.5,521.5),(680,512)],(178,22,94),.9)
    s.fill([(667,545),(670.5,546),(669.5,555),(664.5,567.5),(659.5,569.5),(662.5,558)],(184,24,98),.9)
    s.fill([(679,526),(686,524),(683,534),(679.5,541)])
    soft=dict(hl=0,line=.7,rim=.5,ln=(136,14,74))
    s.strand([(673.8,461,1),(676.6,469,2.6),(679.4,479,3),(681.6,490,2),(682.6,500,.8)],outer=-1,base=(206,38,114),sh=(170,20,92),fade=(6,7),**soft)
    s.strand([(685.6,499,.8),(684.6,507,2.6),(682.6,515,2.8),(679.8,522,1)],outer=-1,base=(212,42,118),sh=(174,22,94),fade=(5,5),**soft)
    s.strand([(668.8,544,.8),(667.4,552,2.6),(664.4,561,2.6),(660,569,1)],outer=-1,base=(214,44,120),sh=(178,24,96),fade=(5,5),**soft)
    s.edge([(693,482),(693.3,493),(692.5,504),(690,515),(686.5,526),(682.3,537),(677.8,548),(672.3,558),(665.5,567),(658.5,574),(654,579)],8,3,side=-1,line=.3)
    # ---- 右のツインテール ----
    s.fill([(705,611.2),(712,613.2),(718.5,616.6),(725,623.3),(731,631),(736.5,640),(733.5,638.5),(727,631),(719,623),(712,616.4)],(200,36,110),.9)
    s.edge([(676,590.5),(686,593.5),(698.5,600.3),(709,607.5),(718,615.5),(726,624.5),(733,634.5),(739,645.5),(743.3,655),(746.8,664.5)],14,3,side=-1,line=.55,ends=10)
    bl=[(728.5,646),(733,661),(735.5,676),(735.5,690),(733,702),(728,711),(720,719),(710,726),(702,731.5)]
    br=[(729.5,646),(736,660),(742,672),(745,683),(745,693),(742,702),(735.5,711),(727,718),(718,724),(708,728)]
    s.clear(s.poly(bl+br[::-1]))
    s.edge(bl,0,3,side=-1,line=.45,ends=6)
    s.edge(br[:5],0,2.5,side=1,line=.35,ends=6)
    s.clear(s.poly([(733,702),(728,711),(720,719),(710,726),(703.8,730.5),(707.5,736),(714,744),(745,730),(762,700),(753.5,684),(751.5,692),(742,697)]))
    s.strand([(748,674,6),(748,686,7),(746,697,6.6),(740.5,707.5,5.8),(732,716.5,4.6),(722,723.5,3.4),(712,728.6,2.4),(704.5,731.3,1.4)],outer=-1,fade=(12,0),hs=(0,.1,.3,.6),hl=.3,dk_end=.6)
    s.strand([(660,588.5,3),(675,587,6),(690,589,6.6),(703,594.6,6),(715,602.4,5.6),(726,612.6,5.6),(735,624.5,5.6),(742,638,5.4),(747,652,5),(749.2,665,4.2),(749.4,679,2.6)],outer=-1,fade=(16,9),hs=(.02,.12,.5,.8),dk_end=.5)
    s.fill([(638.5,644),(643,644),(649.5,653),(655,662.5),(647,662),(641.5,658)],(206,38,112),.9)
    s.fill([(640,655),(645,655),(653,662),(656,668),(650,665),(643,664.5),(640,660)],(196,34,108),.9,pale=95)
    # うめた陰にも、まわりと同じ毛のすじを通す(べた塗りにしない)
    soft=dict(hl=0,line=.75,rim=.5,ln=(150,16,80))
    s.strand([(642,638,2),(645.5,647,3.4),(650,656,3.2),(655,663,1.6)],outer=1,base=(226,62,134),sh=(196,34,108),fade=(6,5),**soft)
    s.strand([(638.5,640,1.6),(641,649,2.6),(645,657,2.4),(648.5,662,1.2)],outer=1,base=(218,52,124),sh=(190,30,104),fade=(5,4),**soft)
    return s


FIX = {'happy': happy}
if __name__ == '__main__':
    import os, sys
    from PIL import Image
    src = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art-sources/assistants/kiki/twintail/received-2026-11-25')
    FIX[sys.argv[1]](Art(Image.open(os.path.join(src, f'kiki_twintail__{sys.argv[1]}.png')))).image().save(sys.argv[2])
