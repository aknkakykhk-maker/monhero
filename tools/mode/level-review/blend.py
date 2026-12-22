src=open('__WORK__/hell.py').read().split("for tier in")[0];exec(src)
n=sets['量+空中+変動'];H=[i for i,(f,_) in enumerate(R) if f['d']=='HELL'];fs=[R[i][0] for i in H];u=np.array([R[i][1]['u'] for i in H],float);yy=y[H];lv=np.log([f['lv'] for f in fs]);A=X(fs,n)
g=np.array([f['s'].replace('_short','').replace('_full','') for f in fs]);us=np.unique(g)
res={}
for s in range(8):
    fold=dict(zip(us,np.random.default_rng(s).permutation(len(us))%10));ff=np.array([fold[q] for q in g]);p=np.zeros(len(H))
    for k in range(10):
        t=ff!=k;a,b=fit(A[t],yy[t],np.sqrt(u[t]));q=a+A@b;sc=lv[t].std()/q[t].std();p[~t]=(lv[t].mean()+sc*(q-q[t].mean()))[~t]
    for al in (0,.2,.3,.4,.5,.6,.8,1):res.setdefault(al,[]).append((cor((1-al)*lv+al*p,yy),np.abs(np.exp((1-al)*lv+al*p)-np.exp(lv))))
for al,v in res.items():
    c=np.concatenate([x[1] for x in v]);print('混ぜる割合',al,'合い方 %.2f'%np.mean([x[0] for x in v]),'動く幅 中央 %.0f 上位1割 %.0f 最大 %.0f'%(np.median(c),np.quantile(c,.9),c.max()))
