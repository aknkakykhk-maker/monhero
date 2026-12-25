# 何枚もの絵で使う部品(斬れ・星・渦・地の色・花・炎・剣士モッチーの顔 など)。座標は eng.py と同じ 96×96
from eng import *
BOX=[(0,0,1),(96,0,1),(96,96,1),(0,96,1)]
def rnd(s): return random.Random(s)
def C(P): return [tuple(p[:2])+(1,) for p in P]
def pol(cx,cy,r,a,ry=1,rot=0):
    a=math.radians(a);x,y=r*math.cos(a),r*ry*math.sin(a);q=math.radians(rot);return (cx+x*math.cos(q)-y*math.sin(q),cy+x*math.sin(q)+y*math.cos(q))
def strip(P,W):
    # 中心の線 P(なめらか)に、太さ W(0〜1 の関数)を付けた帯。戻り: 外の形, 片側だけの帯(影に使う)
    Q=smooth(P,False,10);n=len(Q);L=[];R=[];M=[]
    for i,(x,y) in enumerate(Q):
        a=Q[max(0,i-1)];b=Q[min(n-1,i+1)];dx,dy=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dy) or 1;w=W(i/(n-1))/2;L.append((x+dy/l*w,y-dx/l*w,1));R.append((x-dy/l*w,y+dx/l*w,1));M.append((x-dy/l*w*.15,y+dx/l*w*.15,1))
    return L+R[::-1],M+R[::-1],L+M[::-1]
def moon(w,p=.5,e=1):   # 両はしが細い太さ。p は一番太い所
    return lambda t:max(.05,w*math.sin(math.pi*(t**(math.log(.5)/math.log(p))))**e)
def tail(w,e=.8): return lambda t:max(.05,w*t**e)      # 先へ行くほど太い
def cut(A,P,W,c='light',sh='mid',hi='hi',w=2.2,ink='ink'):  # 斬れ・光の帯
    o,s,l=strip(P,W);A.shape(o,c,[(s,sh),(strip([(p[0]+(q[0]-p[0])*0,p[1]) for p,q in zip(P,P)],lambda t:W(t)*.3)[0],hi)],w,False,ink);return A
def arc(cx,cy,r,a0,a1,ry=1,rot=0,n=9): return [pol(cx,cy,r,a0+(a1-a0)*i/(n-1),ry,rot) for i in range(n)]
def dark(A,cx=47,cy=43,cs=('deep','shade'),n=26,seed=4,r0=(27,40),w=(1.2,3.4),bg='ink',glow=None):
    A.fill(BOX,bg)
    if glow: A.o.append(f'<circle cx="{cx}" cy="{cy}" r="{glow[1]}" fill="{A.rad([(0,glow[0],1),(1,glow[0],0)],cx,cy,glow[1])}"/>')
    R=rnd(seed)
    for i in range(n):
        a=i*360/n+R.uniform(-4,4);r=R.uniform(*r0);A.fill(C(T([(r,-.2),(90,-R.uniform(*w)),(90,R.uniform(*w)),(r,.2)],cx,cy,a)),R.choice(cs),False)
def boom(cx,cy,r,q=.55,n=9,seed=1,j=.18,ry=1,rot=0):   # ぎざぎざの当たり
    R=rnd(seed);o=[]
    for i in range(2*n):
        k=r*(R.uniform(1-j,1+j) if i%2==0 else q*R.uniform(.92,1.08));o.append(pol(cx,cy,k,i*180/n+R.uniform(-4,4),ry,rot)+(1,))
    return o
def hit(A,cx,cy,r,n=9,seed=1,q=.55,c=('mid','light','hi'),w=2.3,ry=1,rot=0):
    A.shape(boom(cx,cy,r,q,n,seed,ry=ry,rot=rot),c[0],[(boom(cx,cy,r*.72,q,n,seed,ry=ry,rot=rot),c[1]),(boom(cx,cy,r*.42,q,n,seed,ry=ry,rot=rot),c[2])],w,False);return A
def glow(A,cx,cy,r,c='hi',m='light',a=1): A.o.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{A.rad([(0,c,a),(.4,m,.7*a),(1,m,0)],cx,cy,r)}"/>');return A
def stars(cx,cy,r,q=.46,rot=-90,n=5): return [pol(cx,cy,r if i%2==0 else r*q,rot+i*180/n)+(1,) for i in range(2*n)]
def star(A,cx,cy,r,rot=-90,c='light',sh='mid',w=1.8,q=.5,n=5): A.shape(stars(cx,cy,r,q,rot,n),c,[([(cx,cy,1),(cx+r*1.4,cy-r*.1,1),(cx+r*1.4,cy+r*1.4,1),(cx-r*.5,cy+r*1.4,1)],sh)],w,False);return A
def disc(A,cx,cy,r,c='mid',sh='shade',hi='light',w=2.3,ry=1):
    P=[pol(cx,cy,r,i*20,ry) for i in range(18)];A.shape(P,c,[([pol(cx,cy,r*1.2,a,ry) for a in range(-50,171,20)]+[pol(cx-r*.22,cy-r*.26*ry,r*1.02,a,ry) for a in range(165,-51,-20)],sh),([pol(cx-r*.38,cy-r*.45*ry,r*.3,i*30,.62,-35) for i in range(12)],hi)],w);return A
def ring(A,cx,cy,r,w,ry=1,rot=0,a0=0,a1=360,c='light',sh='mid',lw=2,pk=.5,e=1):
    if a1-a0>=360:
        o=[pol(cx,cy,r+w/2,i*10,ry,rot) for i in range(36)];q=[pol(cx,cy,r-w/2,i*10,ry,rot) for i in range(36)]
        A.o.append(f'<path fill-rule="evenodd" d="{d(o)}{d(q)}" fill="{A.c(c)}"/>'+brush(o,A.c('ink'),lw)+brush(q,A.c('ink'),lw*.8));return A
    return cut(A,arc(cx,cy,r,a0,a1,ry,rot,max(6,int((a1-a0)/14))),moon(w,pk,e),c,sh,w=lw)
def petal1(A,x,y,rot,r,c='light',sh='mid',w=1.7,ink='ink'):  # 桜の花びら1枚(先がわれている)
    t=lambda P:T(P,x,y,rot,r/10);A.shape(t([(-9,0,1),(-4,-5.4),(3,-6.4),(9,-3.4,1),(6.4,0,1),(9,3.4,1),(3,6.4),(-4,5.4)]),c,[(t([(-9,0,1),(6.4,.6,1),(10,4),(3,8),(-5,7)]),sh)],w,ink=ink);return A
def flower(A,cx,cy,r,rot=-90,c='light',sh='mid',core='shade',w=2,ink='ink'):
    for i in range(5):
        t=lambda P:T(P,cx,cy,rot+i*72,r/10)
        A.shape(t([(0,0,1),(4,-4.6),(8,-4.9),(10.6,-2.6,1),(8.8,0,1),(10.6,2.6,1),(8,4.9),(4,4.6)]),c,[(t([(0,0,1),(8.8,0,1),(11,3),(8,6),(4,5.4)]),sh)],w,ink=ink)
    if r<13: A.o.append(f'<circle cx="{cx}" cy="{cy}" r="{r*.2:.2f}" fill="{A.c(ink)}"/>');return A
    for i in range(5): p=pol(cx,cy,r*.44,rot+i*72);A.line([(cx,cy),p],max(1,r*.09),core,(1,.6));A.o.append(f'<circle cx="{p[0]:.2f}" cy="{p[1]:.2f}" r="{r*.09:.2f}" fill="{A.c(ink)}"/>')
    A.o.append(f'<circle cx="{cx}" cy="{cy}" r="{r*.17:.2f}" fill="{A.c(ink)}"/><circle cx="{cx}" cy="{cy}" r="{r*.1:.2f}" fill="{A.c("hi")}"/>');return A
def puff(A,cx,cy,r,seed=1,c='hi',sh='light',w=2,n=6,ry=.75):    # けむり・雲
    R=rnd(seed);B=[(pol(cx,cy,r*.62,i*360/n+R.uniform(-9,9),ry),r*R.uniform(.38,.52)) for i in range(n)]+[((cx,cy),r*.6)]
    f_=lambda col,k,ox=0,oy=0:'<g fill="%s">%s</g>'%(A.c(col),''.join(f'<circle cx="{p[0]+ox:.2f}" cy="{p[1]+oy:.2f}" r="{max(.1,q+k):.2f}"/>' for p,q in B))
    A.o.append(f_('ink',w*.75,.2,.4)+f_(sh,0)+f_(c,-r*.09,-r*.07,-r*.12));return A
def flame(A,P,c1='mid',c2='light',c3='hi',w=2.4,cx=None,cy=None):   # 形 P の炎を、中へ2段小さく重ねる
    cx=sum(p[0] for p in P)/len(P) if cx is None else cx;cy=sum(p[1] for p in P)/len(P) if cy is None else cy;k=lambda s:[(cx+(p[0]-cx)*s,cy+(p[1]-cy)*s)+tuple(p[2:]) for p in P];A.shape(P,c1,[(k(.72),c2),(k(.42),c3)],w);return A
def bolt(A,P,w0,w1,c='light',core='hi',w=2.2,ink='ink'):   # 稲妻(折れ線 P・太さ w0→w1)
    n=len(P);L=[];R=[]
    for i,p in enumerate(P):
        a=P[max(0,i-1)];b=P[min(n-1,i+1)];dx,dy=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dy) or 1;k=(w0+(w1-w0)*i/(n-1))/2;L.append((p[0]+dy/l*k,p[1]-dx/l*k,1));R.append((p[0]-dy/l*k,p[1]+dx/l*k,1))
    m=lambda q:[((a[0]+b[0])/2+(a[0]-b[0])*q,(a[1]+b[1])/2+(a[1]-b[1])*q,1) for a,b in zip(L,R)]
    A.shape(L+R[::-1],c,[(m(.22)+m(-.22)[::-1],core)],w,False,ink);return A
def heart(A,cx,cy,r,rot=0,c='mid',sh='shade',hi='light',w=2.2,ink='ink',lines=()):
    t=lambda P:T(P,cx,cy,rot,r/10);A.shape(t([(0,-5,1),(3.4,-9.4),(8.4,-8.6),(10.4,-3.4),(7.6,3.4),(0,10.4,1),(-7.6,3.4),(-10.4,-3.4),(-8.4,-8.6),(-3.4,-9.4)]),c,[(t([(9,-9),(12,-4),(9,5),(0,12,1),(-6,6),(1,6),(6,0),(8,-5)]),sh),(t([(-7.6,-2.4),(-7.4,-5.4),(-4.8,-6.8),(-3.6,-5.4),(-5.6,-3.6),(-6,-1)]),hi)],w,ink=ink,lines=lines);return A
def halves(A,cx,cy,ang,draw1,draw2=None):   # 線(角度 ang)で2つに切って、それぞれに描く
    for s,f_ in((-1,draw1),(1,draw2 or draw1)):
        A.i+=1;k=f'h{A.u}_{A.i}';A.defs.append(f'<clipPath id="{k}"><path d="{d(T([(-90,0),(90,0),(90,s*90),(-90,s*90)],cx,cy,ang))}"/></clipPath>');i0=len(A.o);f_(s);A.o[i0:]=[f'<g clip-path="url(#{k})">'+''.join(A.o[i0:])+'</g>']
def group(A,i0,tr): A.o[i0:]=[f'<g transform="{tr}">'+''.join(A.o[i0:])+'</g>'];return A
def rocks(A,L,c='mid',sh='shade'):
    for x,y,r,a in L: A.shape(T([(-r,.1*r,1),(-r*.3,-r,1),(r*.9,-r*.5,1),(r*.7,r*.7,1),(-r*.4,r*.8,1)],x,y,a),c,[(T([(-r,.3*r,1),(r,0,1),(r,r,1),(-r,r,1)],x,y,a),sh)],1.7,False)
    return A
# 剣: 結晶の刃と、星のつば。dark=黒い剣(暗い刃に明るいふち)
def blade(A,x,y,rot,L=62,sc=1,k='light',w=2.4,fy=1,hilt=True,bw=1):
    t=lambda P:T([(p[0],p[1]*(bw if p[0]>1 else 1))+tuple(p[2:]) for p in P],x,y,rot,sc,fy);m,l,s=dict(light=('light','hi','mid'),mid=('mid','light','shade'),black=('deep','light','ink'))[k]
    A.shape(t([(0,-5,1),(5,-7,1),(9,-5.8,1),(L-17,-6,1),(L,-.4,1),(L-11,5.6,1),(9,5.8,1),(5,7,1),(0,5,1)]),m,[(t([(0,.8,1),(L-3,.8,1),(L-9,9,1),(0,9,1)]),s if k!='black' else 'ink',1 if k!='black' else .6),(t([(6,-4.4,1),(L-18,-4.5,1),(L-8,-1.6,1),(8,-1.6,1)]),l,1 if k!='black' else .85)],w,False)
    if k!='black': A.line(t([(7,.6),(L*.5,.7),(L-6,.2)]),1.2,'ink',(.3,.05))
    if not hilt: return A
    c1,c2=('mid','shade') if k!='black' else ('shade','deep')
    A.shape(t([(-14,-2.8,1),(-3,-2.8,1),(-3,2.8,1),(-14,2.8,1)]),c2,lines=[(t([(-11,-3.4),(-9.5,3.4)]),1.3),(t([(-7.5,-3.4),(-6,3.4)]),1.3)],w=w*.9)
    A.shape(t([(-21,0,1),(-17.5,-4.4,1),(-13.2,-3,1),(-13.2,3,1),(-17.5,4.4,1)]),c1,w=w*.9)
    A.shape(t([(0,-14.5,1),(3,-8.6),(4,-5),(10,0,1),(4,5),(3,8.6),(0,14.5,1),(-3,8.6),(-3.6,5),(-7.5,0,1),(-3.6,-5),(-3,-8.6)]),c1 if k=='black' else l,[(t([(0,0,1),(10,0,1),(4,5),(0,15,1),(-3.6,5),(-7.5,0,1)]),c2)],w);return A
# 剣士モッチーの顔(正面)。x,y は顔のまん中、sc=1 で幅およそ 40
def mocchi(A,x,y,sc=1,rot=0,eye='go',coat=True,w=2.5):
    t=lambda P:T(P,x,y,rot,sc);k=lambda P:[(-p[0],p[1])+tuple(p[2:]) for p in P]
    if coat:
        for g in (lambda P:t(P),lambda P:t(k(P))): A.shape(g([(3,25,1),(12,20),(19,8,1),(27,13,1),(25,26),(20,34),(6,34,1)]),'deep',[(g([(20,10,1),(26,14,1),(23,26),(18,34),(14,34),(20,22)]),'ink'),(g([(18.5,10,1),(21,11.4,1),(16,22),(7,27,1),(5,25,1),(13,20)]),'light')],w)
    A.shape(t([(-18,10),(-18.5,-2),(-13,-14),(0,-18),(13,-14),(18.5,-2),(18,10),(12,20),(0,23.5),(-12,20)]),'light',[(t([(19,-4),(20,12),(10,24),(-8,25),(4,20),(12,12),(15,2)]),'mid')],w)
    if eye=='go':
        for s in(1,-1): g=(lambda P:t(P)) if s>0 else (lambda P:t(k(P)));A.fill(g([(7.6,1.4,1),(11,-.6),(14.6,-1.4,1),(15,4),(13,8.8),(10,8.8),(8,5.4)]),'ink');p=t([(s*11.6-.9,2.8)])[0];A.o.append(f'<circle cx="{p[0]:.2f}" cy="{p[1]:.2f}" r="{1.6*sc:.2f}" fill="{A.c("hi")}"/>')
    elif eye=='spin':
        for s in(1,-1): A.line(t([pol(s*11.4,3.6,.4+i*.62,i*52*s) for i in range(9)]),2*sc,'ink',(1,.8))
    elif eye=='shut':
        for s in(1,-1): A.line(t([(s*7.4,3),(s*11,6),(s*14.6,3)]),2.6*sc,'ink',(.6,.6))
    A.shape(t([(-12.5,11.6,1),(-6,8),(0,7),(6,8),(12.5,11.6,1),(8,17),(0,19.6),(-8,17)]),'mid',[(t([(-12,12.4,1),(0,13),(12,12.4,1),(8,18),(0,21),(-8,18)]),'shade'),(t([(-7,10),(0,8.4),(4,8.8),(0,10.4)]),'hi')],w*.85,lines=[(t([(-12,11.8),(-5,13.4),(0,12.6),(5,13.4),(12,11.8)]),2*sc,'ink',(.5,.5))])
    A.shape(t([(-22,7,1),(-21,-6),(-15,-17),(-7,-21,1),(-6,-20),(-3,-27,1),(1,-21),(7,-26,1),(8,-20),(16,-15),(21,-6),(22,7,1),(18,-1),(16.6,.6,1),(12,-8),(8,-2.4,1),(4,-8),(-1,2.6,1),(-4,-8),(-8,-2.4,1),(-12,-8),(-16.6,.6,1),(-18,-1)]),'deep',[(t([(-17,-9),(-12,-16),(-4,-18),(-8,-13),(-12,-8),(-14,-3)]),'shade'),(t([(20,-10),(24,8),(17,2),(11,-4),(16,-6)]),'ink')],w);return A
