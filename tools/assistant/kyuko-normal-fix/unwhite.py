"""白い背景から切り抜いた時の傷を戻す。
切り抜く前の絵 I = 色×透け方+白×(1-透け方)。外の線のにじみ(線の色と白のまざり)を「線の色+透け方」に分け直し、
線の内側で半透明にされた画素は I の色で不透明に戻す。色も形も新しく作らない。"""
import numpy as np
from scipy import ndimage as nd
W3=np.array([.3,.59,.11])
def split(a,keep_hole=(),fill=(),minhole=40,R=3,tips=None):
    """a: float RGBA 0..1。返り値 (新しい RGBA, 外の被い O, 変えた画素)"""
    H,W=a.shape[:2];al=a[...,3];I=a[...,:3]*al[...,None]+(1-al[...,None]);L=.5*(I@W3)+.5*I.min(-1)
    lab,n=nd.label(al<.5,np.ones((3,3)));sz=nd.sum(al<.5,lab,range(n+1))
    bd=np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]])
    ok=np.zeros(n+1,bool);ok[bd]=True;ok|=sz>=minhole;ok[0]=False
    Oh=ok[lab]                                         # 外(本物のすき間も)
    for m in keep_hole:Oh|=m&(al<.5)
    for m in fill:Oh&=~m
    # 髪の中の小さい本物のすき間は、うめずに残す
    sat=np.ptp(I,-1);ob=nd.find_objects(lab)
    for i in range(1,n+1):
        if ok[i] or sz[i]<6:continue
        b=tuple(slice(max(0,q.start-3),q.stop+3) for q in ob[i-1]);h=lab[b]==i;r=nd.binary_dilation(h,np.ones((3,3)),iterations=3)&(al[b]>.95)
        if r.sum() and np.median(sat[b][r])>.22:Oh[b]|=h
    O=Oh&(al<.02)
    new=np.concatenate([I,np.ones((H,W,1))],-1)
    d,(iy,ix)=nd.distance_transform_edt(~O,return_indices=True)
    rim=(d>0)&(d<=6)
    new[O]=0
    ys,xs=np.where(rim)
    # 外へ向かう道の上に、自分より暗い画素が無い=線の外側
    dy=iy[ys,xs]-ys;dx=ix[ys,xs]-xs;me=L[ys,xs];out=np.ones(len(ys),bool)
    for t in np.linspace(0,1,13)[1:]:
        q=L[np.clip(np.round(ys+dy*t).astype(int),0,H-1),np.clip(np.round(xs+dx*t).astype(int),0,W-1)];out&=q>=me-.03
    # 線の色 = 内向きにたどって、暗くなり続ける先
    l=np.maximum(np.hypot(dy,dx),1e-6);uy,ux=-dy/l,-dx/l;best=me.copy();col=I[ys,xs].copy();go=np.ones(len(ys),bool);prev=me.copy()
    for s in np.arange(.5,R+.01,.5):
        yy,xx=ys+uy*s,xs+ux*s
        q=np.stack([nd.map_coordinates(I[...,i],[yy,xx],order=1) for i in range(3)],-1);v=.5*(q@W3)+.5*q.min(-1)
        go&=v<=prev+.012;u=go&(v<best);best[u]=v[u];col[u]=q[u];prev=np.where(go,v,prev)
    A=np.clip((1-me)/np.maximum(1-best,1e-3),0,1)
    use=out&(best<.72)&(me-best>.02)&((l<=3.2)|(al[ys,xs]<.95))
    A=np.where(use,A,1.)
    # 角や先など、まっすぐ内向きに線へ当たらない所: まわり3画素のいちばん暗い線を見る
    miss=np.where(~use&(me>.33)&(l<=3.2)&(al[ys,xs]>.02))[0]
    r=3;yy,xx=np.mgrid[-r:r+1,-r:r+1];k=np.hypot(yy,xx)<=r+.2;oy,ox=yy[k],xx[k]
    Y=np.clip(ys[miss][:,None]+oy,0,H-1);X=np.clip(xs[miss][:,None]+ox,0,W-1);q=L[Y,X];j=q.argmin(1);f=np.arange(len(miss));bm=q[f,j]
    # 線の向こう側(内側)でないこと: 自分から外までの道に、線ほど暗い画素が無い
    clean=np.ones(len(miss),bool)
    for t in np.linspace(0,1,9)[1:]:
        v=L[np.clip(np.round(ys[miss]+dy[miss]*t).astype(int),0,H-1),np.clip(np.round(xs[miss]+dx[miss]*t).astype(int),0,W-1)];clean&=v>=me[miss]-.12
    g=clean&(bm<.62)&(me[miss]-bm>.1);m=miss[g]
    best[m]=bm[g];col[m]=I[Y[f,j],X[f,j]][g];use[m]=True;A[m]=np.clip((1-me[m])/np.maximum(1-best[m],1e-3),0,1)
    # 線の所まで来ていない薄いちり
    faint=out&~use&(al[ys,xs]<.5);A=np.where(faint,al[ys,xs],A);col=np.where(use[:,None],col,np.where(faint[:,None],a[ys,xs,:3],I[ys,xs]))
    new[ys,xs,:3]=col;new[ys,xs,3]=A
    # 残った小さい白いかたまりで、外に触れている物: 近くの線の色+透け方へ
    for _ in range(2):
        A2=new[...,3];Oc=(d<=1.5)|(nd.binary_dilation((A2<.3)&(d<=2.3),np.ones((3,3)))&(d<=3.2))
        pale=(A2>.12)&((.5*(new[...,:3]@W3)+.5*new[...,:3].min(-1))>.6)&(d<=3.2)
        lb,n2=nd.label(pale,np.ones((3,3)));s2=nd.sum(pale,lb,range(n2+1));tch=nd.maximum(Oc,lb,range(n2+1));bad=(s2<=9)&(tch>0);bad[0]=False
        py,px=np.where(bad[lb])
        if len(py):
            Y=np.clip(py[:,None]+oy,0,H-1);X=np.clip(px[:,None]+ox,0,W-1);nn=np.where((new[Y,X,3]>.85),L[Y,X],9.);j=nn.argmin(1);f=np.arange(len(py));bm=nn[f,j];g=(bm<.8)&(L[py,px]-bm>.05)
            py,px,bm=py[g],px[g],bm[g];new[py,px,:3]=I[Y[f,j],X[f,j]][g];new[py,px,3]=np.clip((1-L[py,px])/(1-bm),0,1)
    lb,n2=nd.label(new[...,3]>.25,np.ones((3,3)));s2=nd.sum(new[...,3]>.25,lb,range(n2+1));bad=(s2<=5);bad[0]=False;new[bad[lb]]=0
    # 細い毛先は、切り抜きの時にきちんと透けているので、元の画素のまま残す
    sol=~Oh;yy,xx=np.mgrid[-3:4,-3:4];thin=~nd.binary_dilation(nd.binary_opening(sol,np.hypot(yy,xx)<=2.3),iterations=3)&(tips if tips is not None else False);new[thin]=a[thin]
    # 内側に空いた点々は、切り抜く前の色で不透明に
    lo=(new[...,3]<.97)&~nd.binary_dilation(O,np.ones((3,3)));lb,n2=nd.label(lo);cn=nd.maximum(nd.binary_dilation(O,np.ones((3,3)),iterations=2),lb,range(n2+1)) if n2 else [0]
    A2=new[...,3];f=(lo&(np.array(cn)[lb]==0)&~thin)|((d>2.1)&(nd.grey_closing(A2,(3,3))-A2>.3)&(nd.minimum_filter(A2,footprint=np.array([[0,1,0],[1,0,1],[0,1,0]]))>.45)&(al>.6)&(I@W3<.88)&~thin);new[f,:3]=I[f];new[f,3]=1
    ch=np.abs(np.round(new*255)-np.round(a*255)).max(-1)>0
    same=np.zeros((H,W),bool);same[ys,xs]=(A>.999)&(al[ys,xs]>.999);new[same]=a[same]
    return new,O,Oh,I

def suspects(new,minpx=6):
    """直した後に、線が無くて明るい色が外にじかに触れている所の一覧(白い残り・線の抜け)"""
    A=new[...,3];L=new[...,:3]@W3;C=new[...,:3];sat=np.ptp(C,-1)
    p=(A>.4)&(L>.62)&nd.binary_dilation(A<.15,np.ones((3,3)))
    lb,n=nd.label(nd.binary_dilation(p,np.ones((3,3)),iterations=5));o=nd.find_objects(lb);r=[]
    for i,b in enumerate(o):
        k=int((p[b]&(lb[b]==i+1)).sum())
        if k>=minpx:r.append((k,b[1].start,b[0].start,b[1].stop,b[0].stop))
    return sorted(r,key=lambda t:t[2])
