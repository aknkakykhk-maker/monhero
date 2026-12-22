import json,numpy as np,itertools
from scipy.optimize import nnls
S='__WORK__/'
F=json.load(open(S+'cfeat.json'));M=json.load(open(S+'meas.json'));key={(f['s'],f['d'],f['n']):f for f in F}
R=[(key[(m['s'],m['d'],m['n'])],m) for m in M if (m['s'],m['d'],m['n']) in key and m['u']>=2]
e1=np.array([m['e1'] for _,m in R]);e2=np.array([m['e2'] for _,m in R]);y=(e1/e1.std()+2*e2/e2.std())/3
rk=lambda v:np.argsort(np.argsort(np.asarray(v))).astype(float);cor=lambda a,b:np.corrcoef(rk(a),rk(b))[0,1]
def X(fs,n):return np.array([[np.log(f[k]) if k in('peak','avg') else f[k] for k in n] for f in fs],float)
def fit(A,y,w,lam=2.):  # 重みは0以上(「空中が多いほど易しい」のような逆向きは作らない)
    s=np.sqrt(w);m=np.average(A,axis=0,weights=w);my=np.average(y,weights=w);sd=A.std(0)+1e-9
    P=np.vstack([(A-m)/sd*s[:,None],np.sqrt(lam)*np.eye(A.shape[1])]);b,_=nnls(P,np.r_[(y-my)*s,np.zeros(A.shape[1])]);b=b/sd;return my-m@b,b
sets={'量':['peak','avg'],'量+空中':['peak','avg','sky','skySw'],'量+空中+変動':['peak','avg','sky','skySw','scroll'],'+手+押さえ':['peak','avg','sky','skySw','scroll','held','hand100','hand150'],'+細さ・見分け':['peak','avg','sky','skySw','scroll','held','hand100','hand150','thin','conf','flick','irr']}
for tier in ['HELL','MASTER','ALL']:
    I=[i for i,(f,_) in enumerate(R) if tier=='ALL' or f['d']==tier];fs=[R[i][0] for i in I];yy=y[I];u=np.array([R[i][1]['u'] for i in I],float);g=np.array([f['s'].replace('_short','').replace('_full','') for f in fs]);us=np.unique(g)
    print(tier,len(I),'今 %.2f'%cor([f['lv'] for f in fs],yy))
    for lab,n in sets.items():
        A=X(fs,n);c=[]
        for s in range(8):
            fold=dict(zip(us,np.random.default_rng(s).permutation(len(us))%10));ff=np.array([fold[q] for q in g]);p=np.zeros(len(I))
            for k in range(10):
                t=ff!=k;a,b=fit(A[t],yy[t],np.sqrt(u[t]));p[~t]=a+A[~t]@b
            c.append(cor(p,yy))
        a,b=fit(A,yy,np.sqrt(u));print('  ',lab,'%.2f ±%.2f'%(np.mean(c),np.std(c)),{k:round(float(v),2) for k,v in zip(n,b)})
