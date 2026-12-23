import sys,json,re,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import all_techs as A,numpy as np
D=json.load(open(A.TP));KEEP={'もちき','でこぴん','大でこぴん','アッパー','のびーるパンチ','ぺろりん','さくら吹雪','モッチ砲','超モッチ砲'}
X={n:(A.m(n),A.m(n,2)) for n in A.T};md=np.median([v[0][0] for v in X.values()]);D['techDb']={}
for n,(a,b) in X.items():
    pk=max(a[1],b[1]);up=0 if n in KEEP else max(0,md-2.5-a[0]);d=min(up,20*np.log10(.94/pk))
    if abs(d)>=.3:D['techDb'][n]=round(float(np.floor(d*10)/10),1)
D['master']=-2
s=json.dumps(D,ensure_ascii=False,indent=1);s=re.sub(r'\[\s+("[^"\[\]]+"),\s+("[^"\[\]]+"),\s+(-?\d+),\s+(-?\d+)\s+\]',r'[\1,\2,\3,\4]',s);open(A.TP,'w').write(s)
g=lambda n:10**(D['techDb'].get(n,0)/20);h={n:v[0][0]+D['techDb'].get(n,0) for n,v in X.items()};p={n:max(v[0][1],v[1][1])*g(n) for n,v in X.items()}
print('調整した技',len(D['techDb']),'下げの最大',min(D['techDb'].values()),'上げの最大',max(D['techDb'].values()));print('当たり 中央%.1f 最弱%.1f(%s) 最強%.1f(%s) 山の最大%.2f'%(md,*min((v,k) for k,v in h.items()),*max((v,k) for k,v in h.items()),max(p.values())) if 0 else (round(md,1),min((round(v,1),k) for k,v in h.items()),max((round(v,1),k) for k,v in h.items()),round(max(p.values()),2)))
# 会心を重ねた時の山
c=D['crit'];Q=0;W=''
for n in A.T:
    x,I,M,an=A.render(A.T[n]);x=x*g(n)
    for a,s_,o,d in c:
        if s_.startswith('crowd'):continue
        y=A.C.get(s_) if s_ in A.C else A.C.setdefault(s_,A.ld(A.F[s_]));q=I+int(o*44.1);x[q:q+len(y)]+=y*10**(d/20)*.794
    m=np.abs(x).max()
    if m>Q:Q,W=m,n
print('会心を重ねた山の最大 %.2f %s → 会心の時に下げる量 %.1fdB'%(Q,W,20*np.log10(.97/Q)))
