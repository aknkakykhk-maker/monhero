# ビートクエストの大盾の絵(「かばう」・守りアップ・防御ダウン)を描く。高さの面 → 光の計算 → 絵の具ふうの色。外の絵は使わない(numpy・scipy・Pillow が要る)
#   python3 tools/image/beat-quest-cover-shield.py <出力の頭> … <出力の頭>-full.png ができる。324×481 に縮めて monster-hero/images/ui/beat-quest-fx/cover-shield.webp へ置く
import sys, numpy as np
from scipy import ndimage as nd
from PIL import Image, ImageDraw
rng=np.random.default_rng(7);W,H=960,1180;OUT=sys.argv[1]
Y,X=np.mgrid[0:H,0:W].astype(np.float32);cx=W/2
sm=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def noise(s,seed):
    r=np.random.default_rng(seed);n=r.standard_normal((H,W)).astype(np.float32);n=nd.gaussian_filter(n,s);return n/n.std()
def bez(P,n=60):
    t=np.linspace(0,1,n)[:,None];a,b,c,d=map(np.array,P);return (1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d
# 輪郭: まん中がとがった上辺・張った肩・すぼまる裾
R=np.vstack([bez([(480,64),(560,112),(700,128),(842,104)]),bez([(842,104),(876,330),(884,560),(790,800)]),bez([(790,800),(724,960),(600,1060),(480,1130)])])
L=R[::-1].copy();L[:,0]=W-L[:,0];P=np.vstack([R,L])
im=Image.new('L',(W,H));ImageDraw.Draw(im).polygon([tuple(p) for p in P],fill=255);M=np.array(im)>127
# 縁のへこみ・欠け
D0=nd.distance_transform_edt(M)-nd.distance_transform_edt(~M);D0+=noise(26,1)*2.0
for x,y,r in [(838,420,20),(120,300,16),(690,956,18),(230,900,13),(620,116,12),(866,640,11)]: D0=np.minimum(D0,np.hypot(X-x-(26 if x>480 else -26)*0.3,Y-y)-r) if False else np.where(np.hypot(X-x,Y-y)<r*2.2,D0-9*np.exp(-((X-x)**2+(Y-y)**2)/(r*r)),D0)
M=D0>0;D=np.maximum(D0,0)
u=(X-cx)/400
z=205*(1-u*u*0.92)+30*np.exp(-np.abs(X-cx)/160)            # 胴のふくらみ・まん中の稜
RIM=78;rim=D<RIM;t=D/RIM
z=z+np.where(rim,34*sm(0,0.22,t)*(1-sm(0.74,1,t)*1.0),0)   # 縁の厚い枠
z-=9*np.exp(-((D-RIM-7)/7)**2)                               # 枠のきわの溝
mat=np.zeros((H,W),np.int8);mat[rim]=1                       # 0 青い板 1 鋼 2 金 3 紺の円
# 十字の帯
cy=440;b=46;dv=np.abs(X-cx);dh=np.abs(Y-cy-0.00022*(X-cx)**2*1.0);d9=np.minimum(dv,dh);band=(d9<b)&~rim
z+=np.where(~rim,20*(1-sm(b-12,b,d9)),0);z-=np.where(~rim,8*np.exp(-((d9-b-6)/6)**2),0);z-=np.where(band,5*np.exp(-((d9-b+22)/3.5)**2),0);mat[band]=1
# 青い板の継ぎ目(縦)と、うち出しの文様
for x0 in (cx-182,cx+182): z-=np.where((mat==0),9*np.exp(-((X-x0)/4)**2),0)
# まん中の丸い座
r=np.hypot(X-cx,Y-cy);z=np.where(r<196,np.maximum(z,0)*0+(150+30)+6+46*(1-sm(150,196,r))-26*(1-sm(118,136,r))+26*np.sqrt(np.clip(1-(r/150)**2,0,1))*(r<128),z);mat[(r<196)]=1;mat[r<130]=3;z-=10*np.exp(-((r-203)/7)**2)
# 紋章: 八分音符(金の浮き彫り)
note=Image.new('L',(W,H));g=ImageDraw.Draw(note);
hd=Image.new('L',(200,200));ImageDraw.Draw(hd).ellipse((34,58,166,142),fill=255);hd=hd.rotate(24,resample=Image.BICUBIC).resize((136,136));note.paste(hd,(int(cx-96),int(cy+2)),hd)
g.polygon([(cx+8,cy-104),(cx+32,cy-104),(cx+32,cy+62),(cx+8,cy+62)],fill=255)
F=np.vstack([bez([(cx+30,cy-106),(cx+36,cy-50),(cx+108,cy-44),(cx+76,cy+40)]),bez([(cx+76,cy+40),(cx+80,cy-4),(cx+56,cy-12),(cx+30,cy-20)])]);g.polygon([tuple(p) for p in F],fill=255)
N=np.array(note.resize((W,H)))>120;nd_=nd.distance_transform_edt(N);z+=np.where(N,22*sm(0,11,nd_)+4,0);mat[N]=2
# 金の細い輪
gr=np.abs(r-140);z+=np.where(gr<8,8*(1-(gr/8)**2),0);mat[gr<8]=2
# びょう
def rivet(x,y,rr):
    global z
    q=np.hypot(X-x,Y-y);z=np.where(q<rr*1.5,z-7*np.exp(-((q-rr*1.12)/(rr*0.2))**2),z);z=np.where(q<rr,z+rr*1.05*np.sqrt(np.clip(1-(q/rr)**2,0,1)),z);mat[q<rr]=4
ring=nd.distance_transform_edt(M);C=np.vstack([R,L]);seg=np.r_[0,np.cumsum(np.hypot(*np.diff(C,axis=0).T))];n=22
for i in range(n):
    s=(i+0.5)/n*seg[-1];x=np.interp(s,seg,C[:,0]);y=np.interp(s,seg,C[:,1]);x2=np.interp(s+4,seg,C[:,0]);y2=np.interp(s+4,seg,C[:,1]);l=np.hypot(x2-x,y2-y)+1e-6;nx,ny=-(y2-y)/l,(x2-x)/l;rivet(x+nx*39,y+ny*39,17)
for a in range(4): rivet(cx+172*np.cos(a*np.pi/2+np.pi/4),cy+172*np.sin(a*np.pi/2+np.pi/4),13)
# 打ち跡・傷
z+=noise(16,2)*np.where(mat==1,1.5,0.9)+noise(5,3)*np.where(mat==1,0.55,0.25)
for x,y,rr,d in [(300,250,60,7),(690,640,70,8),(330,760,54,6),(700,250,44,5)]: z-=d*np.exp(-((X-x)**2+(Y-y)**2)/(rr*rr)*1.6)
sc=np.zeros((H,W),np.float32)
def cut(x0,y0,x1,y1,w,d):
    vx,vy=x1-x0,y1-y0;l2=vx*vx+vy*vy;t=((X-x0)*vx+(Y-y0)*vy)/l2;q=np.abs((X-x0)*vy-(Y-y0)*vx)/np.sqrt(l2)+noise(9,int(x0))*0.8;ww=w*np.sqrt(np.clip(1-(2*t-1)**2,0,1));k=np.where((t>0)&(t<1),np.clip(1-q/np.maximum(ww,0.1),0,1),0);global z;z-=k*d;np.maximum(sc,k*min(1,d/9),out=sc)
cut(590,560,800,770,8,16);cut(640,545,836,735,6,12);cut(556,610,744,800,5,10)
cut(168,560,330,470,4,8);cut(200,700,300,860,4,7);cut(560,170,700,300,4,7)
for i in range(46): x,y=rng.uniform(130,830),rng.uniform(120,1050);a=rng.uniform(-1.2,0.4);l=rng.uniform(18,72);cut(x,y,x+np.cos(a)*l,y+np.sin(a)*l,rng.uniform(1.2,2.6),rng.uniform(2,5))
# 光: 左上から主光・右下から青い照り返し
zs=nd.gaussian_filter(z,1.1);gy,gx=np.gradient(zs);n=np.dstack([-gx*0.92,-gy*0.92,np.ones_like(gx)]);n/=np.linalg.norm(n,axis=2,keepdims=True)
v=lambda a:np.array(a)/np.linalg.norm(a)
l1=v([-0.55,-0.68,0.62]);l2=v([0.8,0.45,0.35]);dif=np.clip(n@l1,0,1);bak=np.clip(n@l2,0,1);h=v(l1+np.array([0,0,1]));sp=np.clip(n@h,0,1)
ao=np.clip((nd.gaussian_filter(z,20)-z)/26,0,1)*0.55+np.clip((nd.gaussian_filter(z,6)-z)/9,0,1)*0.35
c=lambda s:np.array([int(s[i:i+2],16) for i in (1,3,5)],float)/255
RAMP={0:['#0a1236','#17306f','#2f5ba6','#6d9fdc','#d3e8fb'],1:['#25222f','#5a5862','#98979f','#d2d2d4','#ffffff'],2:['#4a2206','#a8630f','#e9a92a','#ffdf76','#fffbe0'],3:['#070a26','#101b52','#1f3a8c','#3f68c4','#a8ccff'],4:['#2a2636','#716f80','#b9bac6','#eceef2','#ffffff']}
val=0.10+0.74*dif-ao*0.55+noise(3,5)*0.010+noise(34,6)*0.022+(0.13-0.25*(Y/H))-0.17*(X/W-0.42)-np.where((mat==0)|(mat==3),0.20*np.exp(-np.maximum(D-RIM,0)/34)+0.16*np.exp(-np.clip(r-196,0,999)/26)*(mat==0),0)+np.where(mat==0,0.20*np.exp(-(((X-300)/90)**2+((Y-330)/330)**2))+0.13*np.exp(-(((X-600)/60)**2+((Y-640)/240)**2)),0)
val=np.clip(val,0,1);rgb=np.zeros((H,W,3))
for k,cols in RAMP.items():
    m=mat==k;s=np.array([c(q) for q in cols]);p=np.array([0,0.28,0.52,0.76,1.0]);
    for j in range(3): rgb[...,j][m]=np.interp(val[m],p,s[:,j])
gl={0:(38,0.42),1:(26,0.55),2:(22,0.75),3:(40,0.5),4:(18,0.7)}
for k,(e,a) in gl.items(): m=(mat==k)[...,None];rgb=np.where(m,rgb+(sp[...,None]**e)*a*(1-rgb),rgb)
rgb+=bak[...,None]**2*np.array([0.05,0.12,0.30])*0.9
# 青い板の明るい筋(みがいた跡)と、鋼のくすみ・さび
st=nd.gaussian_filter(rng.standard_normal((H,W)),(46,1.6));st/=st.std();rgb+=np.where((mat==0)[...,None],st[...,None]*0.014,0)
sp9=noise(2.2,8);dirt=np.clip(noise(20,9)-0.9,0,1)[...,None]*np.clip(sp9+0.4,0,1)[...,None];rgb=np.where((mat==1)[...,None],rgb*(1-0.40*dirt)+dirt*0.40*np.array([0.42,0.30,0.22]),rgb)
bare=(sc*(mat==0))[...,None];rgb=rgb*(1-0.55*bare)+bare*0.55*np.where(dif[...,None]>0.62,0.92,0.34)  # 塗りがはげて地金が見える
rgb=np.clip(rgb,0,1)
# 影の線: 部品の境目
edge=np.zeros((H,W));
for k in (0,1,2,3): m=(mat==k).astype(float);edge=np.maximum(edge,nd.gaussian_gradient_magnitude(m,1.6))
rgb*=(1-np.clip(edge*2.6,0,0.62))[...,None]
# 3/4 の向き: 右が遠い。左の側面に厚みを見せる
face=Image.fromarray((np.dstack([rgb,M])*255).astype(np.uint8),'RGBA');TW,TH=1040,1240
def warp(img,dx,dy):
    q=[(150+dx,30+dy),(930+dx,86+dy),(930+dx,1150+dy),(150+dx,1216+dy)];s=[(0,0),(W,0),(W,H),(0,H)];A=[]
    for (x,y),(X0,Y0) in zip(q,s): A+= [[x,y,1,0,0,0,-X0*x,-X0*y],[0,0,0,x,y,1,-Y0*x,-Y0*y]]
    k=np.linalg.solve(np.array(A,float),np.array(s,float).ravel());return img.transform((TW,TH),Image.PERSPECTIVE,tuple(k),Image.BICUBIC)
f=np.array(warp(face,0,0)).astype(float)/255;fa=f[...,3];T=54
side=np.zeros((TH,TW));lay=np.zeros((TH,TW))
for i in range(T,0,-1):
    s=np.roll(np.roll(fa,-i,axis=1),int(i*0.16),axis=0);m=s>side;side=np.maximum(side,s);lay=np.where(s>0.5,i/T,lay)
yy,xx=np.mgrid[0:TH,0:TW];tone=0.30+0.34*(1-yy/TH)+0.16*np.exp(-((lay-0.16)/0.10)**2)-0.18*np.exp(-((lay-0.5)/0.05)**2)+0.05*nd.gaussian_filter(rng.standard_normal((TH,TW)),(1.2,5))*3
sd=np.dstack([np.interp(tone,[0,0.35,0.7,1],[a/255 for a in ch]) for ch in ([24,74,150,226],[20,72,150,228],[40,94,170,238])])
a=np.maximum(fa,side);col=sd*(1-fa[...,None])+f[...,:3]*fa[...,None]
inn=np.clip(nd.gaussian_gradient_magnitude(fa,1.6)*2.4,0,0.7)*(side>0.5);col*=(1-inn)[...,None]
o=np.clip(nd.gaussian_filter(nd.grey_dilation(a,footprint=np.hypot(*np.mgrid[-8:9,-8:9])<=8),1.2),0,1);k=a[...,None];col=col*k+np.array([0.085,0.065,0.13])*(1-k)
full=Image.fromarray((np.clip(np.dstack([col,o]),0,1)*255).astype(np.uint8),'RGBA');bb=full.getbbox();full=full.crop(bb);full.save(OUT+'-full.png');print(full.size)
