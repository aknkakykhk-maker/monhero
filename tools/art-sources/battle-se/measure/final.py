import sys,json,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import all_techs as A,numpy as np
D=json.load(open(A.TP));db=D['techDb'];G=lambda v:10**(v/20);M=G(D['master'])/.794;bad=[];mx=[0,0];up=[]
def lay(rows,x,an,g):
    for a,s,o,d in rows:
        if an.get(a) is None:continue
        k=s.replace('{n}','1');y=A.C.get(k) if k in A.C else A.C.setdefault(k,A.ld(A.F[k]));q=int((an[a]+o)*44.1);y=y[-q:] if q<0 else y;q=max(q,0);y=y[:len(x)-q];x[q:q+len(y)]+=y*G(d)*.794*g
for n in A.T:
    for sp in(1,2):
        e=A.T[n];x,I,_,an=A.render({'go':e['go'],'land':[]},sp);y,_,_,_=A.render(e,sp);g=G(db.get(n,0));nrm=(x+(y-x))*g*M;mx[0]=max(mx[0],np.abs(nrm).max())
        z=(x+(y-x)*G(D['techCritLandDb'].get(n,D['critLandDb'])))*g*M;lay(D['crit'],z,an,M);p=np.abs(z).max();mx[1]=max(mx[1],p)
        if p>.99:bad.append((n,sp,round(float(p),2)))
        if sp==1:up.append(A.rms(z[I-100:])-A.rms(nrm[I-100:]))
print('ふつう 山%.2f / 会心 山%.2f'%tuple(mx),'超える技',bad[:12],len(bad),'会心で大きくなる 中央%.1fdB 最小%.1f'%(np.median(up),min(up)))

low=sorted(zip(up,A.T))[:8];print('会心で小さく聞こえる',[(n,round(float(v),1)) for v,n in low if v<0])
pk=0;w='';mo={'モッチ砲','大モッチ砲','超モッチ砲'}
for n in A.T:
    e=A.T[n];x,I,_,an=A.render({'go':e['go'],'land':[]});y,_,_,_=A.render(e);g=G(db.get(n,0));z=(x+(y-x)*G(D['techCritLandDb'].get(n,D['critLandDb']) if n in mo else D['finLandDb']))*g*M
    an=dict(an);an['blast']=an['hit']+170;an['stick']=an['blast']+60;an['down']=an['hit']+1080;lay(D['fin']['mochi' if n in mo else 'any'],z,an,M);lay(D['fin']['down']['rock'],z,an,M);p=np.abs(z).max()
    if p>pk:pk,w=p,n
print('とどめの山 %.2f %s'%(pk,w))
for k,r in(('ガード',D['guard']),('落ちる岩',D['fin']['down']['rock']),('落ちる体',D['fin']['down']['soft'])):
    x=np.zeros(4*44100);lay(r,x,dict(hit=200,down=200),M);print(k,'%.2f'%np.abs(x).max())
