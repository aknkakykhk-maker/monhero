import json,numpy as np
S='__WORK__/'
F=json.load(open(S+'cfeat.json'));M=json.load(open(S+'meas.json'));key={(f['s'],f['d'],f['n']):f for f in F}
R=[(key[(m['s'],m['d'],m['n'])],m) for m in M if (m['s'],m['d'],m['n']) in key and m['u']>=2]
print(len(R))
rk=lambda v:np.argsort(np.argsort(np.asarray(v))).astype(float);cor=lambda a,b:np.corrcoef(rk(a),rk(b))[0,1]
e1=np.array([m['e1'] for _,m in R]);e2=np.array([m['e2'] for _,m in R]);u=np.array([m['u'] for _,m in R],float);d=np.array([f['d'] for f,_ in R]);lv=np.array([f['lv'] for f,_ in R],float)
# 2つの物差しを1つに: 見逃しはぶれが大きいので信頼度の重みで混ぜる(段の中のぶれの大きさから 1:2)
z=lambda v:(v-v.mean())/v.std();y=(z(e1)+2*z(e2))/3
names=['peak','avg','nps','pk4','thin','flick','hold','held','hand100','hand150','travel','sky','chord','cross','skySw','irr','slideMove','conf','scroll','len']
def X(fs):
    a=np.array([[f[n] for n in names] for f in fs],float);a[:,:4]=np.log(a[:,:4]);a[:,-1]=np.log(a[:,-1]);return a
A=X([f for f,_ in R]);mu,sd=A.mean(0),A.std(0)+1e-9;Z=(A-mu)/sd
songs=np.array([f['s'].replace('_short','').replace('_full','') for f,_ in R]);us=np.unique(songs)
def ridge(Z,y,w,lam,use):
    P=np.column_stack([np.ones(len(Z)),Z[:,use]]);D=np.eye(P.shape[1])*lam;D[0,0]=0
    return np.linalg.solve((P*w[:,None]).T@P+D,(P*w[:,None]).T@y)
def cv(use,lam,seed=0,k=10):
    r=np.random.default_rng(seed).permutation(len(us))%k;fold=dict(zip(us,r));f=np.array([fold[s] for s in songs]);p=np.zeros(len(y))
    for i in range(k):
        t=f!=i;b=ridge(Z[t],y[t],np.sqrt(u[t]),lam,use);p[~t]=b[0]+Z[~t][:,use]@b[1:]
    return p
def show(lab,p):
    print(f'{lab:<26}',' '.join(f'{k}:{cor(p[d==k],y[d==k]):.2f}' if k!='全部' else f'全部:{cor(p,y):.2f}' for k in ['HARD','EXPERT','MASTER','HELL','全部']))
show('いまの Lv.',lv)
I=lambda *n:[names.index(k) for k in n]
for lam in (3,10,30):
    show(f'全部の特徴 λ{lam}',np.mean([cv(list(range(len(names))),lam,s) for s in range(5)],0))
show('量だけ',np.mean([cv(I('peak','avg'),3,s) for s in range(5)],0))
show('量+手+空中+幅',np.mean([cv(I('peak','avg','nps','pk4','thin','flick','held','hand100','hand150','sky','conf','skySw'),10,s) for s in range(5)],0))
b=ridge(Z,y,np.sqrt(u),10,list(range(len(names))))
for n,v in sorted(zip(names,b[1:]),key=lambda t:-abs(t[1])):print(f'  {n:<9}{v:+.2f}',end='')
print()
for lab,yy in (('見逃し',e1),('ずれ幅',e2)):
    print(lab,'Lv',' '.join(f'{k}:{cor(lv[d==k],yy[d==k]):.2f}' for k in ['HARD','EXPERT','MASTER','HELL']),'新',end=' ');p=np.mean([cv(list(range(len(names))),10,s) for s in range(5)],0);print(' '.join(f'{k}:{cor(p[d==k],yy[d==k]):.2f}' for k in ['HARD','EXPERT','MASTER','HELL']))
