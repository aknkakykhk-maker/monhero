# 属性の印(火・水・風・土・光・闇): 形を高さの面として作り、光を当てて金具と宝石に塗る。錠前(beat-quest-gear-lock.py)と同じ作り方で、外の素材は使わない
#   python3 tools/mode/art/beat-quest-element-mark.py <出力フォルダ> [a|b|c]   a 宝石の台に金の紋 / b 紋の形の宝石 / c 鉄の六角の台に光る宝石
import numpy as np,sys,os
from PIL import Image,ImageDraw,ImageFilter
S=448;yy,xx=np.mgrid[0:S,0:S].astype(np.float32);X=(xx-S/2+.5)/(S/2);Y=(yy-S/2+.5)/(S/2)
rng=np.random.default_rng(5)
def noise(k): return np.asarray(Image.fromarray((rng.random((k,k))*255).astype('uint8')).resize((S,S),Image.BICUBIC),np.float32)/255
N=noise(10)*.5+noise(34)*.3+noise(120)*.2
def curve(P,n=14):  # 点を通るなめらかな閉じた線。(x,y,1) は角
    out=[];L=len(P)
    for i in range(L):
        p0,p1,p2,p3=[np.array(P[(i+k)%L][:2],float) for k in(-1,0,1,2)];c1=len(P[i])>2;c2=len(P[(i+1)%L])>2
        m1=np.zeros(2) if c1 else (p2-p0)/2;m2=np.zeros(2) if c2 else (p3-p1)/2
        for t in np.linspace(0,1,n,endpoint=False): out.append(tuple((2*t**3-3*t**2+1)*p1+(t**3-2*t**2+t)*m1+(-2*t**3+3*t**2)*p2+(t**3-t**2)*m2))
    return out
def poly(pts,k=1.,dy=0.):
    A=4;im=Image.new('L',(S*A//2,S*A//2),0);q=S*A/4;ImageDraw.Draw(im).polygon([((x*k+1)*q,((y+dy)*k+1)*q) for x,y in pts],fill=255)
    return np.asarray(im.resize((S,S),Image.LANCZOS),np.float32)/255
def stroke(pts,w):  # 先の細い筆の線。w … 太さの列
    im=Image.new('L',(S*2,S*2),0);d=ImageDraw.Draw(im)
    for (x,y),r in zip(pts,w): d.ellipse([(x+1-r)*S,(y+1-r)*S,(x+1+r)*S,(y+1+r)*S],fill=255)
    return np.asarray(im.resize((S,S),Image.LANCZOS),np.float32)/255
def dist(m):  # 縁からの距離(中ほど正・外は0)。1 = 絵の半分
    f=np.where(m>.5,1e9,0.).astype(np.float32);k=np.arange(S,dtype=np.float32);Q=(k[:,None]-k[None])**2
    for _ in range(2): f=np.stack([np.min(f[i][None]+Q,1) for i in range(S)]).T
    return np.sqrt(np.minimum(f,1e6))/(S/2)
def arc(cx,cy,r,a0,a1,n=90): return [(cx+r*np.cos(a),cy+r*np.sin(a)) for a in np.linspace(a0,a1,n)]
def line(x0,y0,x1,y1,n=90): return [(x0+(x1-x0)*t,y0+(y1-y0)*t) for t in np.linspace(0,1,n)]
pi=np.pi
def shape(el):  # 紋の形(-1〜1)
    if el=='fire': return np.clip(poly(curve([(.06,-.98,1),(.20,-.62),(.50,-.28),(.56,-.52,1),(.76,-.10),(.78,.34),(.50,.78),(0,.94),(-.52,.78),(-.78,.32),(-.68,-.12),(-.48,-.44,1),(-.34,-.14),(-.22,-.12),(-.16,-.52)]))-poly(curve([(.05,.02,1),(.16,.26),(.30,.44),(.22,.70),(0,.78),(-.24,.68),(-.28,.44),(-.08,.28)]))*1.,0,1)
    if el=='water': return poly(curve([(0,-.98,1),(.22,-.48),(.56,-.02),(.68,.36),(.46,.76),(0,.92),(-.46,.76),(-.68,.36),(-.56,-.02),(-.22,-.48)]))
    if el=='wind':
        a=line(-.92,-.26,.34,-.26)+arc(.34,-.55,.29,pi/2,-pi*.80);b=line(-.72,.08,.52,.08)+arc(.52,.40,.32,-pi/2,pi*.78);c=line(-.92,.42,-.06,.42)+arc(-.06,.63,.21,-pi/2,pi*.75)
        return np.maximum.reduce([stroke(p,np.interp(np.linspace(0,1,len(p)),[0,.35,.8,1],[.03,w,w,.05])) for p,w in((a,.125),(b,.135),(c,.105))])
    if el=='earth': return poly([(-.98,.80),(-.72,.22),(-.52,.04),(-.36,-.42),(-.12,-.86),(.16,-.70),(.34,-.22),(.44,-.04),(.60,-.26),(.76,-.12),(.98,.80)])
    if el=='light':
        p=[]
        for i in range(16): r=(.98 if i%4==0 else .70) if i%2==0 else .36;a=-pi/2+i*pi/8;p.append((r*np.cos(a),r*np.sin(a)))
        return poly(p)
    if el=='dark': return np.clip(poly(arc(-.04,0,.90,0,2*pi,160))-poly(arc(.36,-.20,.70,0,2*pi,160)),0,1)
COL={'fire':([96,8,6],[240,58,30],[255,196,96]),'water':([6,34,110],[36,122,240],[170,232,255]),'wind':([4,72,44],[28,178,98],[196,255,190]),'earth':([78,40,10],[196,122,40],[255,222,140]),'light':([150,88,6],[250,190,40],[255,250,200]),'dark':([38,12,84],[134,66,226],[232,190,255])}
L=np.array([-.48,-.66,.58]);L/=np.linalg.norm(L);HV=L+np.array([0,0,1]);HV/=np.linalg.norm(HV)
def light(H,z=.5):
    gy,gx=np.gradient(H,2/S);n=np.stack([-gx,-gy,np.full_like(gx,z)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
    return np.clip((n*L).sum(-1),0,1),np.clip((n*HV).sum(-1),0,1),np.clip((n*np.array([.62,.62,.35])).sum(-1),0,1)
def blur(a,r): return np.asarray(Image.fromarray(np.clip(a*255,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)),np.float32)/255
def metal(H,a=(84,50,18),b=(252,212,124),p=26,k=.85):
    d,s,r=light(H+N*.0025);t=(d*.95+.05)[...,None];return np.array(a)*(1-t)*.6+np.array(b)*t*.92+(s**p*k*200)[...,None]+(r*24)[...,None]*np.array([1,.75,.5])
def gem(H,el,deep=0.):  # すき通った石: 下が明るく、上に照り
    a,b,c=[np.array(v,float) for v in COL[el]];d,s,r=light(H);t=np.clip(.22+.42*d+.36*np.clip((Y+.55)/1.4,0,1)-deep,0,1)[...,None]
    q=np.where(t<.6,a+(b-a)*(t/.6),b+(c-b)*((t-.6)/.4)*.7);return q+(s**38*235)[...,None]+(r**3*70)[...,None]*c/255
def dome(d,w,h): t=np.clip(d/w,0,1);return h*np.sqrt(np.maximum(1-(1-t)**2,0))
def over(dst,a,rgb,m): m=m[...,None];return dst*(1-m)+rgb*m,np.maximum(a,m[...,0])
def facet(el,M,D):  # 面を割った石
    H=dome(D,.16,.10);ang=np.arctan2(Y-.05,X);H=H+.035*np.cos(np.round(ang/(pi/4))*pi/4-ang)*np.clip(D/.1,0,1);return H
def make(el,kind):
    rgb=np.zeros((S,S,3),np.float32);al=np.zeros((S,S),np.float32);R=np.hypot(X,Y);raw=shape(el)
    fit=lambda k,dy=0.: np.asarray(Image.fromarray((raw*255).astype('uint8')).transform((S,S),Image.AFFINE,(1/k,0,S/2-S/2/k,0,1/k,S/2-S/2/k-dy*S/2),Image.BICUBIC),np.float32)/255
    if kind=='a':
        ring=np.clip((.97-R)*S/2,0,1);rgb,al=over(rgb,al,metal(np.where(R>.80,np.sqrt(np.maximum(.085**2-(R-.885)**2,0))*1.2,0)),ring)
        disc=np.clip((.80-R)*S/2,0,1);inner=1-.5*np.clip((R-.62)/.18,0,1);rgb,al=over(rgb,al,gem(np.sqrt(np.maximum(1.5-R*R,0))*.55,el,.12)*inner[...,None],disc)
        M=fit(.62);D=dist(M);sh=np.roll(np.roll(blur(M,5),9,0),6,1)*disc;rgb*=1-.6*sh[...,None];O=np.clip(blur(M,7)*3.2,0,1)*disc;rgb=rgb*(1-.62*O[...,None]);rgb,al=over(rgb,al,metal(dome(D,.07,.075),(150,96,30),(255,246,214),18,1.1),M)
    elif kind=='b':
        M=fit(.80);D=dist(M);out=np.clip(blur((dist(1-M)<.105).astype(np.float32),1.2),0,1);Do=dist(out)
        rgb,al=over(rgb,al,metal(dome(Do,.055,.07)),out);rgb*=1-.55*(np.roll(np.roll(blur(M,4),-4,0),-3,1)*M)[...,None];G=np.clip(blur((D>.022).astype(np.float32),1),0,1);rgb,al=over(rgb,al,gem(facet(el,M,D),el),G*M)
    else:
        a=np.arctan2(Y,X);hexr=np.cos(pi/6)/np.cos((a+pi/6)%(pi/3)-pi/6);E=(.97*hexr-R);plate=np.clip(E*S/2,0,1)
        rgb,al=over(rgb,al,metal(np.where(E<.15,np.sqrt(np.maximum(.075**2-(E-.075)**2,0))*1.2,0)),plate);inn=np.clip((E-.15)*S/2,0,1)
        iron=metal(N*.05,(20,17,20),(78,70,72),14,.12);glow=blur(fit(.66),20)[...,None]*np.array(COL[el][1],float)*.75;rgb,al=over(rgb,al,iron*(.55+.45*np.clip(E/.5,0,1))[...,None]+glow,inn)
        M=fit(.66);D=dist(M);O=np.clip(blur(M,5)*2.6,0,1)*inn;rgb*=1-.75*O[...,None];g=gem(facet(el,M,D),el,-.16);rgb,al=over(rgb,al,g,M)
    I=Image.fromarray(np.dstack([np.clip(rgb,0,255),al*255]).astype('uint8'))
    e=Image.fromarray((al*255).astype('uint8')).filter(ImageFilter.MaxFilter(11)).filter(ImageFilter.GaussianBlur(1.6));bg=Image.new('RGBA',(S,S),(22,13,8,0));bg.putalpha(e);bg.alpha_composite(I);return bg.resize((112,112),Image.LANCZOS)
if __name__=='__main__':
    out=sys.argv[1];os.makedirs(out,exist_ok=True)
    for kind in (sys.argv[2] if len(sys.argv)>2 else 'abc'):
        for el in COL: make(el,kind).save(f'{out}/{kind}-{el}.webp',lossless=True)
