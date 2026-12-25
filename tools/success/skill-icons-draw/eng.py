# 大きく描いて縮める絵の道具。座標はアイコンの 96×96。縁は筆のように太さが変わる(右下ほど太い)
import math,random
Y=dict(ink='#643600',deep='#8f5604',shade='#e0992a',mid='#ffd02c',light='#ffe45a',hi='#fff7b4')
Gn=dict(ink='#0a4f50',deep='#128a78',shade='#35c088',mid='#66dd7c',light='#a4f08c',hi='#e6ffc4')
def f(v): return f'{v:.2f}'
def smooth(P,closed=True,n=16):
    # (x,y) はなめらか、(x,y,1) は角
    m=len(P);o=[]
    rng=range(m if closed else m-1)
    for i in rng:
        p1,p2=P[i],P[(i+1)%m];p0=P[(i-1)%m] if closed or i>0 else p1;p3=P[(i+2)%m] if closed or i+2<m else p2
        if len(p1)>2: p0=p1
        if len(p2)>2: p3=p2
        L=math.hypot(p2[0]-p1[0],p2[1]-p1[1]);k=max(3,int(min(n,L*1.6)))
        for j in range(k):
            t=j/k;o.append(tuple(.5*(2*p1[c]+(p2[c]-p0[c])*t+(2*p0[c]-5*p1[c]+4*p2[c]-p3[c])*t*t+(3*p1[c]-p0[c]-3*p2[c]+p3[c])*t**3) for c in(0,1)))
    if not closed: o.append(P[-1][:2])
    return o
def d(P,closed=True): return 'M'+'L'.join(f(x)+' '+f(y) for x,y in P)+('Z' if closed else '')
def brush(P,col,w,closed=True,var=.38,taper=None,ang=(.55,.83)):
    # taper=(始め,終わり) 0 で先が細る
    n=len(P);area=sum(P[i][0]*P[(i+1)%n][1]-P[(i+1)%n][0]*P[i][1] for i in range(n));sg=1 if area>0 else -1;W=[];N=[]
    for i in range(n):
        a=P[i-1] if closed or i else P[i];b=P[(i+1)%n] if closed or i<n-1 else P[i];dx,dy=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dy) or 1;nx,ny=dy/l*sg,-dx/l*sg;N.append((nx,ny));ww=w*(1+var*(nx*ang[0]+ny*ang[1])) if closed else w
        if taper:
            t=i/(n-1);ww=w*min(1,taper[0]+(1-taper[0])*min(1,t/.3))*min(1,taper[1]+(1-taper[1])*min(1,(1-t)/.55))
        W.append(max(ww,.05))
    s=[]
    for i in range(n if closed else n-1):
        j=(i+1)%n;(x,y),(u,v)=P[i],P[j];a,b=W[i]/2,W[j]/2;l=math.hypot(u-x,v-y) or 1;nx,ny=(v-y)/l,-(u-x)/l
        s.append(f'M{f(x+nx*a)} {f(y+ny*a)}L{f(u+nx*b)} {f(v+ny*b)}L{f(u-nx*b)} {f(v-ny*b)}L{f(x-nx*a)} {f(y-ny*a)}Z')
    c=''.join(f'<circle cx="{f(P[i][0])}" cy="{f(P[i][1])}" r="{W[i]/2:.3f}"/>' for i in range(n))
    return f'<g fill="{col}"><path d="{"".join(s)}"/>{c}</g>'
_N=[0]
class Art:
    def __init__(s,pal): _N[0]+=1;s.u=_N[0];s.o=[];s.defs=[];s.p=pal;s.i=0
    def c(s,c): return s.p.get(c,c)
    def grad(s,a,b,x1=0,y1=0,x2=0,y2=1):
        s.i+=1;s.defs.append(f'<linearGradient id="g{s.u}_{s.i}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"><stop offset="0" stop-color="{s.c(a)}"/><stop offset="1" stop-color="{s.c(b)}"/></linearGradient>');return f'url(#g{s.u}_{s.i})'
    def rad(s,stops,cx,cy,r):
        s.i+=1;s.defs.append(f'<radialGradient id="g{s.u}_{s.i}" gradientUnits="userSpaceOnUse" cx="{cx}" cy="{cy}" r="{r}">'+''.join(f'<stop offset="{o}" stop-color="{s.c(c)}" stop-opacity="{a}"/>' for o,c,a in stops)+'</radialGradient>');return f'url(#g{s.u}_{s.i})'
    def fill(s,P,c,sm=True,op=1): Q=smooth(P) if sm else [p[:2] for p in P];s.o.append(f'<path d="{d(Q)}" fill="{s.c(c)}" fill-opacity="{op}"/>');return s
    def shape(s,P,c,shades=(),w=2.5,sm=True,ink='ink',lines=()):
        Q=smooth(P) if sm else densify([p[:2] for p in P]);s.i+=1;k=f'c{s.u}_{s.i}';s.defs.append(f'<clipPath id="{k}"><path d="{d(Q)}"/></clipPath>');s.o.append(f'<path d="{d(Q)}" fill="{s.c(c)}"/><g clip-path="url(#{k})">')
        for sh in shades: s.fill(sh[0],sh[1],op=sh[2] if len(sh)>2 else 1)
        for l in lines: s.line(*l)
        s.o.append('</g>')
        if w: s.o.append(brush(Q,s.c(ink),w))
        return s
    def line(s,P,w=1.6,c='ink',taper=(.15,.1)): s.o.append(brush(smooth(P,False),s.c(c),w,False,taper=taper));return s
    def dash(s,x1,y1,x2,y2,w=2,c='ink'):   # 勢いの線: 太い側から細い側へ
        l=math.hypot(x2-x1,y2-y1);nx,ny=(y2-y1)/l*w/2,-(x2-x1)/l*w/2;s.o.append(f'<path d="M{f(x1+nx)} {f(y1+ny)}Q{f((x1+x2)/2+nx*.7)} {f((y1+y2)/2+ny*.7)} {f(x2)} {f(y2)}Q{f((x1+x2)/2-nx*.7)} {f((y1+y2)/2-ny*.7)} {f(x1-nx)} {f(y1-ny)}Z" fill="{s.c(c)}"/>');return s
    def spark(s,cx,cy,r,q=.12,c='hi',rot=0,n=4,r2=None):
        P=[]
        for i in range(2*n): a=math.radians(rot+i*180/n);R=(r if (i//2)%2==0 or r2 is None else r2) if i%2==0 else r*q;P.append((cx+R*math.cos(a),cy+R*math.sin(a)))
        s.o.append(f'<path d="{d(P)}" fill="{s.c(c)}"/>');return s
    def svg(s,box=True):
        b='<clipPath id="bx"><rect x="8" y="7" width="78" height="76"/></clipPath>'
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="1152" height="1152"><defs>{b}{"".join(s.defs)}</defs><g clip-path="url(#bx)">{"".join(s.o)}</g></svg>'
def densify(P,st=1.2):
    o=[]
    for i in range(len(P)):
        a,b=P[i],P[(i+1)%len(P)];k=max(1,int(math.hypot(b[0]-a[0],b[1]-a[1])/st));o+=[(a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k) for j in range(k)]
    return o
def T(P,x,y,rot=0,sc=1,fy=1):
    a=math.radians(rot);c,s=math.cos(a),math.sin(a);return [((p[0]*c-p[1]*fy*s)*sc+x,(p[0]*s+p[1]*fy*c)*sc+y)+tuple(p[2:]) for p in P]
