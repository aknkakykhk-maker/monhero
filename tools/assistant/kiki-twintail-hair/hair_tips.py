"""輪になった毛を、途中で細く尖らせて終わらせる(色は元の毛を幅の向きに縮めて使う)"""
from hair_brush import *
from PIL import Image
from scipy import ndimage as nd
from scipy.ndimage import map_coordinates as mc
def loops(s):
    op=s.a>.5;l,n=nd.label(~op);bg=l[0,0];hl=s.hairlike();out=[];dO=nd.distance_transform_edt(l!=bg)
    for i in range(1,n+1):
        m=l==i
        if i==bg or m.sum()<90:continue
        ring=nd.binary_dilation(m,iterations=3)&op
        if hl[ring].mean()<.84 or dO[m].min()>10:continue
        y,x=np.where(m);out.append(((x.min()+x.max())//2,(y.min()+y.max())//2,m))
    return out,l==bg
def rs(p,step=.5):
    n=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];u=np.arange(0,n[-1],step);return np.stack([np.interp(u,n,p[:,k]) for k in(0,1)],1)
def open_loop(s,m,O,fs=.2,ft=.86,bend=2.4,root=None,wmax=16,dbg=None,pw=1.5,ext=16):
    """輪になった毛を、途中で細く尖らせて終わらせる。
    m=輪の中の透明 O=外の透明。fs…細らせ始め ft…先(どちらも根元0〜合流1) bend…先を外へ逃がす画素"""
    y,x=np.where(m);X0,Y0,X1,Y1=x.min()-45,y.min()-45,x.max()+46,y.max()+46
    X0,Y0=max(0,X0),max(0,Y0);b=np.s_[Y0:Y1,X0:X1]
    hc=max(measure.find_contours(np.pad(m[b],1).astype(float)-0,.5),key=len)[:,::-1]-1;hc=rs(np.vstack([hc]),.5)
    hc=np.stack([G1(hc[:,k],3,mode='wrap') for k in(0,1)],1)
    oy,ox=np.where(O[b]);T=cKDTree(np.stack([ox,oy],1).astype(float))
    d,i=T.query(hc);w=d-.5                              # 毛の太さ
    # 輪の中のいちばん離れた2点で2つの弧に分け、外までの厚みが薄いほうを「外側の毛」とする
    N=len(hc);D=np.hypot(hc[:,None,0]-hc[None,:,0],hc[:,None,1]-hc[None,:,1]);i0,i1=sorted(np.unravel_index(D.argmax(),D.shape))
    arcs=[np.arange(i0,i1+1),np.r_[np.arange(i1,N),np.arange(0,i0+1)]];arcs.sort(key=lambda k:np.median(w[k]))
    idx,body=arcs[0],arcs[1][::-1]                       # body も idx と同じ向き(同じ端から)へ
    if np.hypot(*(hc[body[0]]-hc[idx[0]]))>np.hypot(*(hc[body[-1]]-hc[idx[0]])):body=body[::-1]
    H=hc[idx];q=T.data[i[idx]]
    yroot=H[0,1]<H[-1,1]
    if root is not None:yroot=root
    if not yroot:H,q,idx,body=H[::-1],q[::-1],idx[::-1],body[::-1]
    # body は根元→合流の向き
    B=hc[body]
    C=(H+q)/2;W=w[idx]
    C=np.stack([G1(C[:,k],8,mode='nearest') for k in(0,1)],1);n=np.r_[0,np.cumsum(np.hypot(*np.diff(C,axis=0).T))];u=np.arange(0,n[-1],.25)
    C=np.stack([np.interp(u,n,C[:,k]) for k in(0,1)],1);W=G1(np.interp(u,n,W),24,mode='nearest')
    C=np.stack([G1(C[:,k],10,mode='nearest') for k in(0,1)],1);t=np.gradient(C,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9
    nr=np.stack([-t[:,1],t[:,0]],1);cen=np.array([m[b].nonzero()[1].mean(),m[b].nonzero()[0].mean()])
    out=np.sign(((C-cen)*nr).sum(1).mean());nr*=out     # 外向き
    f=u/u[-1];ks=int(fs*len(u));kt=min(len(u)-1,int(ft*len(u)))
    src=Art.__new__(Art);col=s.c.copy();al=s.a.copy()
    # --- 古い毛(ks より先)と合流の跡を消す
    end=C[-1]+0*nr[-1];g=grid(X0,Y0,X1,Y1)-[X0,Y0]
    dist,j=cKDTree(C).query(g.reshape(-1,2));j=j.reshape(g.shape[:2]);dist=dist.reshape(j.shape)
    band=down(((dist<=W[j]/2+2.2)&(j>=ks)&(j<len(C)-1)).astype(float))[...,0]
    # 本体のなめらかな輪郭: 輪の本体側の弧 → 合流をこえた先の外の輪郭
    kB=np.argmin(np.hypot(*(B-C[ks]).T));Bp=B[kB:]
    oc=max(measure.find_contours(np.pad((~O[b]).astype(float),1),.5),key=len)[:,::-1]-1;oc=rs(oc,.5)
    je=q[-1];k0=np.argmin(np.hypot(*(oc-je).T));dirs=[]
    for sg in(1,-1):
        seg=oc[(k0+sg*np.arange(0,int((ext+26)/.5)))%len(oc)];dirs.append((np.dot(seg[40]-seg[0],t[-1]),sg,seg))
    seg=max(dirs,key=lambda z:z[0])[2]
    Bk=Bp[:max(4,len(Bp)-12)]                            # 合流のすみは丸まっているので外す
    d=np.gradient(G1(seg,5,axis=0,mode='nearest'),axis=0);d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9
    turn=(d@d[24])<.8;turn[:24]=False;lim=int(np.argmax(turn)) if turn.any() else len(seg)   # 角(髪ゴムの所など)を回りこまない
    join=seg[24:max(26,min(int((12+ext)/.5),lim-6))]
    E=np.vstack([Bk[::14],join[::12]])
    from scipy.interpolate import splprep,splev
    tck,_=splprep(E.T,s=len(E)*1.0,k=3);uu=np.linspace(0,1,400);Es=np.stack(splev(uu,tck),1)
    s.a[b]*=1-np.clip(band,0,1)
    side=1
    d_=np.gradient(Es,axis=0);v=C[ks]-Es[0]
    # 外側(毛のある側)が正になる向き
    z=np.mean([(d_[k,0]*(p-Es[k])[1]-d_[k,1]*(p-Es[k])[0]) for p in C[ks:kt:20] for k in [np.argmin(np.hypot(*(Es-p).T))]])
    side=1 if z>0 else -1
    s.touch[b]=np.maximum(s.touch[b],band>0);s.manual[b]=np.maximum(s.manual[b],band>0)
    s.edge([tuple(p) for p in (Es[::16]+[X0,Y0])],W.max()+4,6,side=side,line=.45,ends=8,tp=(0,10))
    # --- 先細りの毛: 色は元の毛を幅の向きに縮めて使う(線・明るい筋がそのまま残る)
    a0=max(0,ks-36);K=np.arange(a0,kt);un=np.clip((K-ks)/(kt-ks),0,1)
    nw=W[K]*(1-un**pw)+.55*un*(1-un);nw=np.maximum(nw,.25)
    C2=C[K]+nr[K]*(bend*un**2)[:,None]+nr[K]*((W[K]-nw)*.22*un)[:,None]
    C2=np.stack([G1(C2[:,k],4,mode='nearest') for k in(0,1)],1)
    dist,j=cKDTree(C2).query(g.reshape(-1,2));j=j.reshape(g.shape[:2]);dist=dist.reshape(j.shape)
    v=g-C2[j];sg=np.sign((v*nr[K][j]).sum(-1));r=nw[j]/2;Q=np.clip(sg*dist/np.maximum(r,.01),-1,1)
    p=C[K][j]+nr[K][j]*(Q*np.maximum(W[K][j]/2-1.0,.3))[...,None];co=[(p[...,1]+Y0),(p[...,0]+X0)]
    A_=np.maximum(mc(al,co,order=1),1e-3);cc=np.stack([mc(col[...,k]*al,co,order=1)/A_ for k in range(3)],-1)
    A_=mc(al,co,order=1);cov=(dist<=r)*ss(j*.25,0,min(6,(ks-a0)*.25*.9))*(A_>.5)*(j<len(K)-1);px=(1-np.abs(Q))*r
    dk=np.array((150,28,86))/255;mm=((Q<0)*np.exp(-(px/.8)**2)*.55*un[j]**.5)[...,None];cc=cc*(1-mm)+dk*mm
    a=down(cov.astype(float))[...,0];pc=down(cc*cov[...,None])
    A0=s.a[b].copy();na=a+A0*(1-a);s.c[b]=np.where(na[...,None]>1e-4,(pc+s.c[b]*(A0*(1-a))[...,None])/np.maximum(na,1e-4)[...,None],s.c[b]);s.a[b]=na
    s.touch[b]=np.maximum(s.touch[b],a>0);s.manual[b]=np.maximum(s.manual[b],a>0)
    C0=np.vstack([C[0]-t[0]*np.arange(40,0,-1)[:,None]*.5,C[:ks+1]]);dd=cKDTree(C0).query(np.stack(np.meshgrid(np.arange(a.shape[1]),np.arange(a.shape[0])),-1).reshape(-1,2))[0].reshape(a.shape)
    s.keep[b]=np.maximum(s.keep[b],np.maximum(a>.02,dd<W[:ks+1].mean()/2+1))
    return dict(w=round(float(W.mean()),1),len=round(float(u[-1])),root=tuple((C[0]+[X0,Y0]).round().astype(int).tolist()),tip=tuple((C2[-1]+[X0,Y0]).round().astype(int).tolist()))
