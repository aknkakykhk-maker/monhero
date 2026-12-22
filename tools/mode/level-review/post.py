import json,numpy as np
S='__WORK__/'
M=[m for m in json.load(open(S+'meas.json')) if m['u']>=2]
F={(f['s'],f['d'],f['n']):f for f in json.load(open(S+'cfeat.json'))}
M=[m for m in M if (m['s'],m['d'],m['n']) in F]
a=lambda k:np.array([m[k] for m in M],float);e1,e2,s1,s2,u,lv=map(a,('e1','e2','s1','s2','u','lv'));d=np.array([m['d'] for m in M])
y=(e1/e1.std()+2*e2/e2.std())/3
pv=lambda s,t:(((u-1)*s**2)[t].sum()/(u-1)[t].sum())
out=[]
for t in ['HARD','EXPERT','MASTER','HELL']:
    k=d==t;L=np.log(lv[k]);yy=y[k]
    # 1人ぶんのぶれ(段ごとにまとめて)。2つの物差しは同じ人の同じ回なので、いちばん悪く(完全に連れ立って動くと)見積もる
    sig=(np.sqrt(pv(s1,k))/e1.std()+2*np.sqrt(pv(s2,k))/e2.std())/3
    ne=(sig**2/u[k]).mean();true=np.sqrt(max(1e-6,yy.var()-ne));slope=L.std()/true
    m=L.mean()+slope*(yy-np.average(yy,weights=u[k])) ; r=m-L; nv=(slope*sig)**2/u[k];tau=max(0,(r**2).mean()-nv.mean())
    w=tau/(tau+nv) if tau>0 else nv*0
    print(t,k.sum(),'本物のずれ(1σ) ±%.0f%%'%(100*np.sqrt(tau)),'測りのぶれ(中央) ±%.0f%%'%(100*np.sqrt(np.median(nv))))
    for i,j in enumerate(np.flatnonzero(k)):
        x=dict(M[j]);x['new']=float(np.exp(L[i]+w[i]*r[i]));x['se']=float(np.sqrt(w[i]*nv[i]));x['z']=float(w[i]*r[i]/max(1e-6,x['se']));out.append(x)
json.dump(out,open(S+'post.json','w'),ensure_ascii=False)
q=[x for x in out if x['u']>=3];q.sort(key=lambda x:-abs(x['new']-x['lv']))
for x in q[:26]:
    f=F[(x['s'],x['d'],x['n'])];print(f"{x['name']} {x['d']} {x['lv']}→{x['new']:.0f} ({x['new']-x['lv']:+.0f}) {x['u']}人{x['p']}回 z{x['z']:.1f} {'社長値' if x['ov'] else ''} 毎秒{f['nps']:.1f} 山{f['pk4']:.1f} 細{f['thin']:.2f} flick{f['flick']:.2f} 押さえ{f['held']:.2f} 空{f['sky']:.2f} 手速{f['hand100']+f['hand150']:.2f} 乱{f['irr']:.2f} 変動{f['scroll']}")
