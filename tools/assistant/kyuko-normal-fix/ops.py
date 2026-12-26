"""きゅうこの傷を直す手持ちの道具(開ける・うめる・髪の色を戻す・線を引く)。tools/assistant/kiki-twintail-hair/hair_brush.py の線の計算を使う"""
import os,sys;sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","kiki-twintail-hair"))
import numpy as np,cv2
from scipy import ndimage as nd
from hair_brush import spline,grid,down,ss,cKDTree
from unwhite import W3,split
class K:
    def __init__(s,im):
        s.a=np.array(im.convert('RGBA')).astype(float)/255;s.o=s.a.copy();s.H,s.W=s.a.shape[:2];s.pens=[];s.force=np.zeros((s.H,s.W),bool);s.tip=s.force.copy();s.log=[];s.white()
    def white(s):al=s.a[...,3:];s.I=s.a[...,:3]*al+1-al
    def poly(s,p):
        p=np.array(p,float);m=np.zeros((s.H,s.W),np.uint8);cv2.fillPoly(m,[np.round(p*16).astype(np.int32)],1,shift=4);return m>0
    def aa(s,p):
        m=np.zeros((s.H*4,s.W*4),np.uint8);cv2.fillPoly(m,[np.round((np.array(p,float)+.5)*4*16).astype(np.int32)],255,shift=4);return cv2.resize(m,(s.W,s.H),interpolation=cv2.INTER_AREA)/255.
    def box(s,x0,y0,x1,y1):return s.poly([(x0,y0),(x1,y0),(x1,y1),(x0,y1)])
    def open(s,p,lum=.86,sat=.12):
        """白い背景の残りだけを透明に"""
        m=s.poly(p);t=m&(s.I@W3>lum)&(np.ptp(s.I,-1)<sat);z=m&(s.I@W3>min(lum,.72))&(np.ptp(s.I,-1)<max(sat,.2));t=nd.binary_dilation(t,np.ones((3,3)),iterations=4,mask=z)|t;s.a[t]=0;s.force|=t|(m&(s.a[...,3]<.5));s.white()
    def tips(s,*bs):
        for x0,y0,x1,y1 in bs:s.tip[y0:y1,x0:x1]=True
    def erase(s,p):m=s.poly(p);s.a[m]=0;s.force|=m;s.white()
    def field(s,pts,m):
        ys,xs=np.where(m);w=0;c=0
        for x,y,C in pts:f=1/((xs-x)**2+(ys-y)**2+30.);w=w+f;c=c+f[:,None]*np.array(C)/255
        return ys,xs,c/w[:,None]
    def fill(s,p,seeds,pts=None,thr=.72,white=.965,g=3):
        """欠けをうめる。線で囲まれた中(seeds からつながる明るい所)だけ。色は pts、無ければすぐまわりの布・肌から"""
        q=np.array(p);x0,y0=np.maximum(0,q.min(0).astype(int)-40);x1,y1=q.max(0).astype(int)+41;b=np.s_[y0:y1,x0:x1]
        P=s.poly(p)[b];al=s.a[b][...,3];I=s.I[b];L=I@W3;lb,_=nd.label(L>thr);ids=[lb[y-y0,x-x0] for x,y in seeds]
        if not all(ids):raise ValueError(f'種が線の上: {seeds} {[round(float(L[y-y0,x-x0]),2) for x,y in seeds]}')
        C0=np.isin(lb,ids);co=C0&P&((al<.97)|(L>white));co=(nd.binary_dilation(co,iterations=g) if g else co)&C0&P;ys,xs=np.where(co)
        if pts:_,_,C=s.field([(x-x0,y-y0,c) for x,y,c in pts],co)
        else:
            src=(C0&~nd.binary_dilation(co,iterations=1)&(al>.99)&(L>.8)&(L<=white)).astype(float);acc=0;w=0
            for z in(2,4,8,16):
                k=10.**(-z*.35);d=nd.gaussian_filter(src,z);w=w+k*d[ys,xs];acc=acc+k*np.stack([nd.gaussian_filter(I[...,i]*src,z)[ys,xs] for i in range(3)],-1)
            C=acc/np.maximum(w,1e-12)[:,None]
        nl=nd.binary_dilation(L<.62,np.ones((3,3)))[ys,xs];C=np.where(nl[:,None],np.minimum(C,I[ys,xs]*C/C.max(-1,keepdims=True)),C)
        s.a[ys+y0,xs+x0,:3]=C;s.a[ys+y0,xs+x0,3]=1;s.white()
    def tint(s,p,pts,ref=.85,sat=.2,lo=.45,edge=2.4,vmin=.7):
        """白・灰色に抜けた髪へ、髪の色をかける(明暗は元のまま)。外の線の外側は触らない"""
        m=s.poly(p);L=s.I@W3;S=np.ptp(s.I,-1);out=s.a[...,3]<.5;lb,_=nd.label(out);sz=np.bincount(lb.ravel());out&=(sz[lb]>=40)|s.force;d=nd.distance_transform_edt(~out)
        w=np.clip((sat-S)/(sat*.5),0,1)*np.clip((L-lo)/.15,0,1)*m*(d>edge);w=np.clip(nd.gaussian_filter(w,.6)*1.3,0,1)*m*(d>edge)*(~out)
        t=w>.01;ys,xs,C=s.field(pts,t);v=np.clip(s.I[ys,xs]@W3/ref,vmin,1.06)[:,None];W=w[ys,xs][:,None]
        s.a[ys,xs,:3]=np.clip(s.I[ys,xs]*(1-W)+C*v*W,0,1);s.a[ys,xs,3]=1;s.white()
    def shape(s,p,pts,under=True,smooth=False,fade=None):s.pens.append((p,pts,under,smooth,fade,0))
    def solid(s,p,pts):
        """多角形の中をまるごと、まわりから取った色で不透明に"""
        m=s.poly(p);ys,xs,C=s.field(pts,m);s.a[ys,xs,:3]=C;s.a[ys,xs,3]=1;s.white()
    def st(s,pts,col,op=.8,soft=0,clip=None,ends=(4,4)):
        """毛の流れに沿った1本(線・影・ハイライト)。pts=(x,y,太さ)。soft>0 でやわらかく。いまある絵の上だけに乗る(外へはみ出さない)"""
        s.pens.append(('st',pts,col,op,soft,clip,ends))
    def lock(s,pts,c0,c1,line=(96,40,50),fade=0,under=False,hi=None,sh=None,side=1,lw=1.0):
        """先の細い毛束を1本。pts=(x,y,太さ)。両側に線、中に明るい側と影の側"""
        s.pens.append(('lock',pts,c0,c1,line,fade,under,hi,sh,side,lw))
    def pen(s,pts,w=1.5,col=(74,52,58),op=.9,ends=3):s.pens.append((pts,w,col,op,ends))
    def done(s):
        new,O,Oh,I=split(s.a,keep_hole=[s.force],tips=s.tip)
        for z in s.pens:
            if z[0] in('st','lock'):
                pts=z[1];u,xy,dr,e=spline(pts);w=e[:,0];m=w.max()/2+6+(3*z[4] if z[0]=='st' else 0)
                x0=max(0,int(xy[:,0].min()-m));y0=max(0,int(xy[:,1].min()-m));x1=min(s.W,int(xy[:,0].max()+m));y1=min(s.H,int(xy[:,1].max()+m));g=grid(x0,y0,x1,y1)
                ds,i=cKDTree(xy).query(g.reshape(-1,2));ds=ds.reshape(g.shape[:2]);i=i.reshape(ds.shape);b=np.s_[y0:y1,x0:x1];A=new[b][...,3:];c0=new[b][...,:3];r=np.maximum(w[i]/2,.05)
                if z[0]=='st':
                    _,_,col,op,soft,clip,en=z;a=down(((ds<=r)*ss(u[i],0,en[0])*ss(u[-1]-u[i],0,en[1])).astype(float))[...,0]
                    if soft:a=nd.gaussian_filter(a,soft)
                    if clip is not None:a=a*s.aa(clip)[b]
                    a=(a*op)[...,None];new[b]=np.concatenate([np.where(A>.02,c0*(1-a)+np.array(col)/255*a,c0),A],-1);continue
                _,_,ca,cb,line,fade,under,hi,sh,side,lw=z;v=g-xy[i];q=np.clip(np.sign(v[...,0]*dr[i][...,1]-v[...,1]*dr[i][...,0])*ds/r*side,-1,1);t=(u[i]/u[-1])[...,None];C=lambda k:np.array(k,float)/255
                col=C(ca)*(1-t)+C(cb)*t
                if sh is not None:k=(ss(-q,.0,.95)*.8)[...,None];col=col*(1-k)+C(sh)*k
                if hi is not None:k=(np.exp(-((q-.35)/.3)**2)*ss(t[...,0],0,.2)*(1-ss(t[...,0],.55,.95))*.8)[...,None];col=col*(1-k)+C(hi)*k
                px=(1-np.abs(q))*r;k=(np.exp(-(px/lw)**2)*.9)[...,None];col=col*(1-k)+C(line)*k
                cov=((ds<=r)*(ss(u[i],0,fade) if fade else 1)).astype(float);a=down(cov);pc=down(col*cov[...,None])
                if under:na=A+a*(1-A);c=(c0*A+pc*(1-A))/np.maximum(na,1e-4)
                else:na=a+A*(1-a);c=(pc+c0*A*(1-a))/np.maximum(na,1e-4)
                new[b]=np.concatenate([np.where(na>1e-4,c,c0),na],-1);continue
            if len(z)==6:
                p,pts,under,smooth,fade,_=z;p=np.array(p,float)
                if smooth:
                    from scipy.interpolate import splprep,splev
                    q=np.r_[p,p[:1]];tck,_=splprep(q.T,s=0,per=1);p=np.array(splev(np.linspace(0,1,200),tck)).T
                x0,y0=np.maximum(0,(p.min(0)-3).astype(int));x1,y1=(p.max(0)+4).astype(int);x1=min(x1,s.W);y1=min(y1,s.H)
                m=np.zeros(((y1-y0)*8,(x1-x0)*8),np.uint8);cv2.fillPoly(m,[np.round((p-[x0,y0]+.5)*8).astype(np.int32)],255);m=cv2.resize(m,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA)/255.
                f=np.zeros((s.H,s.W),bool);f[y0:y1,x0:x1]=True;C=s.field(pts,f)[2].reshape(y1-y0,x1-x0,3);b=np.s_[y0:y1,x0:x1];A=new[b][...,3:];c0=new[b][...,:3];a=m[...,None]
                if fade:
                    (fx,fy),(gx,gy)=fade;Y,X=np.mgrid[y0:y1,x0:x1];a=a*ss(((X-fx)*(gx-fx)+(Y-fy)*(gy-fy))/((gx-fx)**2+(gy-fy)**2),0,1)[...,None]
                if under:na=A+a*(1-A);c=(c0*A+C*a*(1-A))/np.maximum(na,1e-4)
                else:na=a+A*(1-a);c=(C*a+c0*A*(1-a))/np.maximum(na,1e-4)
                new[b]=np.concatenate([np.where(na>1e-4,c,c0),na],-1);continue
            pts,w,col,op,ends=z
            u,xy,d,_=spline(pts);x0=max(0,int(xy[:,0].min()-4));y0=max(0,int(xy[:,1].min()-4));x1=min(s.W,int(xy[:,0].max()+5));y1=min(s.H,int(xy[:,1].max()+5))
            g=grid(x0,y0,x1,y1);ds,i=cKDTree(xy).query(g.reshape(-1,2));ds=ds.reshape(g.shape[:2]);i=i.reshape(ds.shape)
            a=down(((ds<=w/2)*ss(u[i],0,ends)*ss(u[-1]-u[i],0,ends)*op).astype(float))[...,0][...,None];b=np.s_[y0:y1,x0:x1]
            A=new[b][...,3:];na=a+A*(1-a);c=(np.array(col)/255*a+new[b][...,:3]*A*(1-a))/np.maximum(na,1e-4);new[b]=np.concatenate([np.where(na>1e-4,c,new[b][...,:3]),na],-1)
        s.new=new;u=np.clip(np.round(new*255),0,255).astype(np.uint8);u[u[...,3]==0]=0
        from PIL import Image
        return Image.fromarray(u,'RGBA')
