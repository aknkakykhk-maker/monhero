from lib import *
import sys
P=8; H=82; N=H*2*P                      # 1css=8px・箱は 164css(円盤の中心がまん中・円盤の半径58)
ys,xs=np.mgrid[0:N,0:N].astype(np.float32); X=(xs+.5)/P-H; Y=(ys+.5)/P-H
Rr=np.hypot(X,Y); T=np.mod(np.arctan2(X,-Y),2*np.pi)   # 0=上・時計回り
def st(a,b,v): t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
def band(a,b,s=.12): return st(a-s,a+s,Rr)*(1-st(b-s,b+s,Rr))
def over(dst,rgb,al):
    al=np.clip(al,0,1)[...,None]; a0=dst[...,3:]; out=al+a0*(1-al)
    dst[...,:3]=np.where(out>1e-5,(rgb*al+dst[...,:3]*a0*(1-al))/np.maximum(out,1e-5),0); dst[...,3:]=out
def blur(m,css): return np.asarray(Image.fromarray((np.clip(m,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(css*P))).astype(np.float32)/255
def col(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)],np.float32)/255
def lum(c): return c[...,0]*.35+c[...,1]*.5+c[...,2]*.15
LIGHT=np.cos(T-np.deg2rad(-40))         # 左上から光
gold=load(B+'home/temple-disc.webp'); G=unwrap(gold,401.5,402.5,391,.60,1.04,2600,220)[...,:3]
def goldrim(r0,r1,rows=(14,66)):        # 金の縁。角度は元の絵のまま(光の入り方が本物)
    v=np.clip((r1-Rr)/(r1-r0),0,1); wob=6*np.sin(T-.6)
    return samp(G,T/(2*np.pi)*2600,rows[0]+v*(rows[1]-rows[0])+wob,True)
def ramp(c,stops):                      # 明るさで色を置きかえる(描き込みは残す)
    l=np.clip(c,0,1); xs_=[s[0] for s in stops]; cs=np.array([col(s[1]) for s in stops]); return np.stack([np.interp(l,xs_,cs[:,k]) for k in range(3)],-1).astype(np.float32)
face=load(B+'home-refresh/ui/disc-full.webp')[330:690,560:760,:3]   # 石の面のむら(筆の跡)
def grain(scale=9.,sx=0): 
    f=samp(np.asarray(Image.open(B+'home/temple-altar.webp').convert('RGB').crop((700,1500-20,1100,1590)).resize((800,220))).astype(np.float32)/255,np.mod(X*scale+sx+800,790),np.mod(Y*scale+660,215)); l=lum(f); return (l-l.mean())/(l.std()+1e-6)
def base():
    f=np.zeros((N,N,4),np.float32)
    return f
def groove(f,ri,k=.8):                  # 石のまわりの溝。ここは透けていて、下の進み具合の光が見える
    a=np.where(Rr<ri+.3,np.maximum(st(ri-1.1,ri+.2,Rr)*k,(1-st(57.8,58.9,Rr))*.8*st(55.2,57.8,Rr)),0)
    top=st(-.2,1,-(Y*.8+X*.6)/np.maximum(Rr,1))*st(ri-2.6,ri,Rr)*(Rr<ri+.3)*.35   # 左上は枠の影が落ちる
    over(f,col('#160a04')[None,None],np.maximum(a,top)*(Rr>54))
def wall(f,mask,dy=2.2,c0='#2a1406',c1='#8a561d'):  # 下に見える厚み
    s=int(dy*P); m=np.zeros_like(mask); m[s:]=mask[:-s]
    for i in range(1,s): m[i:]=np.maximum(m[i:],mask[:-i])
    c=col(c0)+(col(c1)-col(c0))*np.clip(.45+.55*np.sin(T*37+np.sin(T*11)*2),0,1)[...,None]*st(.2,1,Y/H)[...,None]
    sh=blur(np.roll(m,int(1.6*P),0),1.3); over(f,col('#04060a')[None,None],sh*.75*(Rr>60)); over(f,c,m*(Rr>62)); edge=np.clip(m-np.roll(m,-int(.5*P),0),0,1); over(f,col('#120802')[None,None],edge*.9)

def sdf(px,py,pts):
    d=np.full(px.shape,1e9,np.float32); s=np.ones(px.shape,np.float32); n=len(pts)
    for i in range(n):
        ax,ay=pts[i]; bx,by=pts[(i+1)%n]; ex,ey=bx-ax,by-ay; wx,wy=px-ax,py-ay; t=np.clip((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1)
        d=np.minimum(d,(wx-ex*t)**2+(wy-ey*t)**2); c1=py>=ay; c2=py<by; c3=ex*wy>ey*wx
        s=np.where((c1&c2&c3)|(~c1&~c2&~c3),-s,s)
    return s*np.sqrt(d)
def local(deg): t=np.deg2rad(deg); return X*np.cos(t)+Y*np.sin(t), X*np.sin(t)-Y*np.cos(t)   # u=横・v=外向き

def A():
    f=base(); ri,ro=62.7,75.
    m=band(ri,ro); wall(f,m)
    over(f,goldrim(70.2,ro),band(70,ro)) 
    # 彫りの升目(円盤の縁の模様をそのまま、ぐるりと)
    bl=[(1300+632,1300+800,124,159),(1300+818,1300+952,130,172),(1300+978,1300+1133,133,189),(1300+1163,1300+1284,133,177),(1300+474,1300+605,126,152)]
    seq=[2,3,1,0,3,2,4,1]*3; n=len(seq); ww=np.array([[1.15,1.0,1.1,.9,.95][k] for k in seq]); e=np.concatenate([[0],np.cumsum(ww/ww.sum()*2*np.pi)])
    over(f,ramp(np.clip(.3+grain(5.)*.05+.1*LIGHT,0,1),[(0,'#1f0e04'),(.5,'#54300f'),(1,'#8a5620')]),band(64,70.3,.1))
    for i,k in enumerate(seq):
        x0,x1,y0,y1=bl[k]; q=(T>=e[i])&(T<e[i+1]); t=(T-e[i])/(e[i+1]-e[i]); v=(70.1-Rr)/(70.1-64.2); sd=np.minimum(np.minimum(t,1-t)*(e[i+1]-e[i])*67,np.minimum(v,1-v)*5.9)-.42
        c=samp(G,x0-3+(x1-x0+6)*np.clip((t-.045)/.91,0,1),y0-2+(y1-y0+4)*np.clip((v-.09)/.82,0,1)); c=np.clip((c-.12)*1.22,0,1)
        over(f,col('#120702')[None,None],q*st(-.5,-.1,sd)*.8*band(63.8,70.4)); over(f,c*(1.04+.14*LIGHT[...,None]),q*st(-.06,.12,sd))
        over(f,col('#fff0bd')[None,None],q*np.exp(-((sd-.3)/.16)**2)*st(-.3,.9,np.where(v<.5,LIGHT,-LIGHT))*.8)
    over(f,goldrim(ri,64.1,(60,72))*1.05,band(ri,64,.1))
    # 境目の影と、角に当たる光
    for r,w,c_,k in [(70.15,.42,'#2a1204',.85),(64.1,.4,'#2a1204',.8),(ro-.3,.5,'#1d0c03',.95),(ri+.2,.35,'#1d0c03',.9)]: over(f,col(c_)[None,None],np.exp(-((Rr-r)/w)**2)*k*(Rr<ro+.2)*(Rr>ri-.2))
    for r,k in [(ro-1.0,.85),(70.75,.7),(63.4,.6)]: over(f,col('#ffeeb4')[None,None],np.exp(-((Rr-r)/.24)**2)*k*(.35+.65*st(-.6,1,LIGHT)))
    f[...,:3]*=(1.0+.26*LIGHT*band(ri,ro))[...,None]
    # 4か所の鋲。大きな輪の単調さを切る
    for d in (45,135,225,315): stud(f,d,67.1,3.5)
    nicks(f,ri,ro,3); groove(f,ri); return f
def stud(f,deg,r,s,c0='#fff0b8',c1='#d08a2c',c2='#4a2408'):
    u,v=local(deg); v=v-r; d=np.hypot(u,v); over(f,col('#1a0a02')[None,None],(1-st(s-.1,s+.5,d))*.95)
    t=np.deg2rad(deg); lx,ly=X-(r*np.sin(t)),Y+(r*np.cos(t)); hl=np.clip((-(lx*.62+ly*.78))/s*.62+.42,0,1); hl=np.where(d<s*.62,np.clip((-(lx*.62+ly*.78))/s*.75+.52,0,1),1-hl*.75)
    c=ramp(hl,[(0,c2),(.45,c1),(.8,'#f3bb55'),(1,c0)]); over(f,c,1-st(s-.35,s-.1,d))
    over(f,col('#fffbe6')[None,None],(1-st(.25,.8,np.hypot(lx+s*.28,ly+s*.32))))
def nicks(f,ri,ro,seed,n=26,dark='#5a3010',light='#ffe9b0'):
    rng=np.random.default_rng(seed)
    for _ in range(n):
        d=rng.uniform(0,360); r=rng.uniform(ri+1,ro-1); u,v=local(d); v=v-r; a=rng.uniform(-1.2,1.2); L=rng.uniform(.7,2.4)
        p=u*np.cos(a)+v*np.sin(a); q=-u*np.sin(a)+v*np.cos(a); k=np.exp(-(p/L)**4)
        over(f,col(dark)[None,None],k*np.exp(-(q/.16)**2)*.75*(Rr<ro-.4)); over(f,col(light)[None,None],k*np.exp(-((q+.28)/.14)**2)*.6*(Rr<ro-.4))

def Bf():
    f=base(); ri,ro=62.7,75.2; al=np.asarray(Image.open('altar.png').convert('RGB')).astype(np.float32)/255; al=np.concatenate([np.zeros((440,)+al.shape[1:],np.float32),al])
    R1=[(126,260),(262,396),(399,543)]; seq=[(R1[0],533,607),(R1[2],533,607),((161,264),650,800),(R1[1],533,607),((516,610),650,800),(R1[2],533,607),((516,610),650,800),(R1[0],533,607),((276,512),475,533),(R1[1],533,607)]*2
    w=np.array([(x1-x0)/(y1-y0) for (x0,x1),y0,y1 in seq]); w=np.clip(w,.95,2.3); w=w/w.sum()*2*np.pi; e=np.concatenate([[0],np.cumsum(w)])
    rng=np.random.default_rng(5); tex=np.zeros((N,N,3),np.float32); m=np.zeros((N,N),np.float32); lit=np.zeros((N,N),np.float32); dk=np.zeros((N,N),np.float32); T2=np.mod(T+.17,2*np.pi)
    chip=.5*np.sin(T2*53)+.35*np.sin(T2*91+1)+.25*np.sin(T2*171+2)
    for i,((x0,x1),y0,y1) in enumerate(seq):
        a,b=e[i],e[i+1]; q=(T2>=a)&(T2<b); s=(T2-a)*68.7; L=(b-a)*68.7; o=ro+rng.uniform(-.9,.1); n_=ri+rng.uniform(0,.35)
        dx=np.minimum(s,L-s)-.22-.12*chip; dr=np.minimum(o-Rr-.16*chip,Rr-n_); dd=-np.hypot(np.minimum(dx-1.1,0),np.minimum(dr-1.1,0))+1.1; dd=np.where((dx>1.1)|(dr>1.1),np.minimum(dx,dr),dd)
        c=samp(al,x0+(x1-x0)*np.clip(s/L,0,1),y0+(y1-y0)*np.clip((o-Rr)/(o-n_),0,1)); 
        tex=np.where(q[...,None],c*rng.uniform(.9,1.06),tex); m=np.where(q,st(-.1,.16,dd),m)
        side=(o-Rr<Rr-n_)*1.; lit=np.where(q,np.exp(-((dd-.62)/.26)**2),lit); dk=np.where(q,1-st(.05,.6,dd),dk)
    l=lum(tex); g=ramp(np.clip((l-.18)/.68,0,1),[(0,'#1e1a1e'),(.3,'#4d4644'),(.6,'#8d8275'),(.85,'#c6b99c'),(1,'#f1e6c6')]); tex=g*.72+tex*.28
    body=band(ri,ro-.4); wall(f,body,2.4,'#17130f','#4a4238'); over(f,col('#14100e')[None,None],body)
    tex=tex*(.86+.24*LIGHT[...,None]); over(f,tex,m); up=np.where(Rr>68.7,LIGHT,-LIGHT)
    over(f,col('#fff3d0')[None,None],lit*m*st(-.35,.9,up)*.75); over(f,col('#0f0b0a')[None,None],lit*m*st(-.2,.9,-up)*.5); over(f,col('#0f0b0a')[None,None],dk*m*.7)
    groove(f,ri,.85)
    for d in (45,135,225,315): claw(f,d)
    return f
def claw(f,deg):
    u,v=local(deg); pts=[(-6.6,71.5),(-4.6,78.2),(4.6,78.2),(6.6,71.5),(5.2,66.5),(4.3,61),(0,54.2),(-4.3,61),(-5.2,66.5)]
    d=-sdf(u,v,pts); m=st(-.05,.15,d); sh=blur(m,.9); s=int(1.3*P); over(f,col('#050304')[None,None],np.roll(np.roll(sh,s,0),int(.6*P),1)*.7)
    c=samp(G,1960+u*17+deg*3,30+np.mod((78.2-v)*2.2,34)); l=lum(c); 
    t=np.deg2rad(deg); gx=np.gradient(d,axis=1)*P; gy=np.gradient(d,axis=0)*P; nl=(gx*.6+gy*.8)       # 縁の面取りの向き(左上が明るい)
    k=np.clip(.52+(l-.6)*.9+np.where(d<1.35,nl*.42,0),0,1); c=ramp(k,[(0,'#2b1204'),(.25,'#7a4212'),(.5,'#c98a30'),(.75,'#f2bf5c'),(1,'#fff2bd')])
    over(f,col('#170801')[None,None],m); over(f,c,st(.3,.5,d)); over(f,col('#2b1204')[None,None],np.exp(-((d-1.42)/.16)**2)*.8); over(f,col('#fff2bd')[None,None],np.exp(-((d-1.75)/.15)**2)*st(-.2,.7,nl)*.8)
    over(f,col('#3a1a05')[None,None],np.exp(-(np.abs(v-65.2-abs(u)*.35)/.2)**2)*st(1.9,2.3,d)*.85); over(f,col('#ffe9a8')[None,None],np.exp(-(np.abs(v-64.75-abs(u)*.35)/.16)**2)*st(1.9,2.3,d)*.6)
    stud(f,deg,71.4,2.9)

HG=[(0,'#2a0f02'),(.25,'#8a4306'),(.48,'#e08e10'),(.68,'#ffc52c'),(.86,'#ffe577'),(1,'#fffbe0')]
def Cf():
    f=base(); ri,ro=62.7,74.6; gems=[(90,6.4,7.),(270,6.4,7.),(45,6.6,6.6),(315,6.6,6.6),(135,6.6,6.6),(225,6.6,6.6),(67.5,3.6,4.4),(292.5,3.6,4.4),(112.5,3.6,4.4),(247.5,3.6,4.4)]
    sp=np.zeros((N,N),np.float32); L=[]
    for d,ex,w in gems:
        u,v=local(d); q=[(-w,ro-2.5),(0,ro+ex),(w,ro-2.5),(0,ro-6)]; s=-sdf(u,v,q); L.append((u,v,s,w,ex)); sp=np.maximum(sp,st(-.55,-.2,s))
    body=np.maximum(band(ri,ro),sp); wall(f,band(ri,ro),2.2,'#0c0524','#2d1470'); over(f,col('#05020f')[None,None],blur(sp,.8)*.6); over(f,col('#12062e')[None,None],body)
    tx=grain(7.)*.06
    for u,v,s,w,ex in L: facet(f,u,v-(ro-2.5),s,w,ex+2.5,tx)
    en=ramp(np.clip(.34+.26*LIGHT+tx*1.1+.22*np.sin(np.floor(T/(2*np.pi)*48)*2.4),0,1),[(0,'#140838'),(.35,'#2f149a'),(.65,'#6433e0'),(.88,'#a77bff'),(1,'#eadcff')]); over(f,en,band(65.4,71.4))
    cell=np.mod(T/(2*np.pi)*48,1); over(f,col('#0e0530')[None,None],np.exp(-(np.minimum(cell,1-cell)*9/.17)**2)*band(65.4,71.4)*.9); over(f,col('#d9c4ff')[None,None],np.exp(-((cell-.07)*9/.14)**2)*band(65.6,71.2)*.55*st(-.6,.8,LIGHT))
    for r0,r1,rows in [(71.2,ro,(14,64)),(ri,65.4,(66,14))]:
        c=goldrim(r0,r1,rows); l=lum(c); mid=(r0+r1)/2; w=(r1-r0)/2; bev=(Rr-mid)/w*LIGHT
        over(f,ramp(np.clip((l-.52)*1.7+.5+bev*.3,0,1),HG),band(r0,r1,.1))
        for r in (r0,r1): over(f,col('#1c0a04')[None,None],np.exp(-((Rr-r)/.33)**2)*.95)
        over(f,col('#fffbe0')[None,None],np.exp(-((Rr-(r1-.75))/.2)**2)*st(-.3,.8,LIGHT)*.9); over(f,col('#fffbe0')[None,None],np.exp(-((Rr-(r0+.75))/.18)**2)*st(-.3,.8,-LIGHT)*.6)
    groove(f,ri)
    for d in (0,90,180,270):               # 帯の宝石(上下左右)。上下は外へ出さない
        u,v=local(d); q=[(-4.6,68.4),(0,75.2 if d in(90,270) else 74.4),(4.6,68.4),(0,61.4)]; s=-sdf(u,v,q); over(f,col('#1c0a04')[None,None],st(-1.35,-1.,s)); over(f,ramp(np.clip(.62+.3*LIGHT+tx,0,1),HG),st(-.95,-.75,s)); over(f,col('#0e0530')[None,None],st(-.25,0,s)); facet(f,u,v-68.4,s,4.6,6.4,tx)
    return f
def facet(f,u,v,s,w,h,tx):                # 宝石の面: 4面を違う明るさで塗り、稜線を光らせる(ロゴの宝石と同じ描き方)
    m=st(.1,.3,s); up=v>0; k=np.where(u<0,np.where(up,.93,.55),np.where(up,.48,.16))+tx+.10*np.clip(-u/w,-1,1)
    over(f,ramp(np.clip(k,0,1),[(0,'#1f0a6b'),(.3,'#5a28d8'),(.55,'#8f55ff'),(.8,'#cfa8ff'),(1,'#fdeeff')]),m)
    over(f,col('#ffe6ff')[None,None],np.exp(-(u/.17)**2)*m*.9); over(f,col('#ff9cf6')[None,None],np.exp(-(v/.16)**2)*m*.55); over(f,col('#e9b8ff')[None,None],np.exp(-((s-.42)/.16)**2)*m*.8)
    over(f,col('#ffffff')[None,None],np.exp(-((u/.55)**2+(v/.55)**2))*m)
if __name__=='__main__':
    n=sys.argv[1]; f={'A':A,'B':Bf,'C':Cf}[n](); im=Image.fromarray((np.clip(f,0,1)*255+.5).astype(np.uint8)); 
    a=np.asarray(im).astype(np.float32); a[...,:3]*=a[...,3:]/255; k=492; b=[np.asarray(Image.fromarray(a[...,i]).resize((k,k),Image.LANCZOS)) for i in range(4)]; al=np.clip(b[3],0,255); o=np.stack([np.clip(b[i]/np.maximum(al,1)*255,0,255) for i in range(3)]+[al],-1); Image.fromarray(o.astype(np.uint8)).save(f'frame-{n}.png')
