import re
src=open('__WORK__/hell.py').read().split("for tier in")[0];exec(src)
P={(p['s'],p['d'],p['n']):p for p in json.load(open(S+'post.json'))}
n=sets['量+空中+変動'];H=[i for i,(f,_) in enumerate(R) if f['d']=='HELL'];fs=[R[i][0] for i in H];u=np.array([R[i][1]['u'] for i in H],float);yy=y[H]
a,b=fit(X(fs,n),yy,np.sqrt(u));allH=[f for f in F if f['d']=='HELL'];q=a+X(allH,n)@b;L=np.log([f['lv'] for f in allH])
s=L.std()/q.std();lp=.5*L+.5*(L.mean()+s*(q-q.mean()));print('式 Lv=exp(%.3f'%(L.mean()+s*(a-q.mean())),' '.join(f'+ {s*v:.3f}*{k}' for k,v in zip(n,b)),')')
# 段の中の位置合わせ: MASTER と HELL を同じ押しにくさで比べる
lvA=np.log([f['lv'] for f,_ in R]);d=np.array([f['d'] for f,_ in R]);k=d=='MASTER';sl=np.polyfit(y[k],lvA[k],1);print('MASTER の物差しで見た HELL の中央 Lv',round(float(np.exp(np.median(np.polyval(sl,yy))))),'表示の中央',round(float(np.exp(np.median(lvA[H])))))
# 記録で補正: 式の外れの本物ぶんと、測りのぶれで重みを決める
pf={(f['s'],f['n']):v for f,v in zip(allH,lp)};fv=np.array([pf[(f['s'],f['n'])] for f in fs]);m=L.mean()+s*(yy-q.mean())
s1=np.array([R[i][1]['s1'] for i in H]);s2=np.array([R[i][1]['s2'] for i in H]);pv=lambda z:((u-1)*z**2).sum()/(u-1).sum();sig=(np.sqrt(pv(s1))/e1.std()+2*np.sqrt(pv(s2))/e2.std())/3
r=m-fv;nv=(s*sig)**2/u;tau=max(0,(r**2).mean()-nv.mean());tau=max(tau,.12**2);w=tau/(tau+nv);print('式の外れ ±%.0f%% 測り ±%.0f%%'%(100*tau**.5,100*np.median(nv)**.5))
blend={(f['s'],f['n']):(fv[i]+(w[i]*r[i] if u[i]>=3 else 0),int(u[i])) for i,f in enumerate(fs)}
master={f['s']:f['lv'] for f in F if f['d']=='MASTER'};out=[]
for f,v in zip(allH,lp):
    x,c=blend.get((f['s'],f['n']),(v,0));new=round(float(np.exp(x)));new=new if c>=3 else max(f['lv']-12,min(f['lv']+12,new));floor=master.get(f['s'],0)+1;out.append(dict(s=f['s'],name=f['name'],lv=f['lv'],formula=round(float(np.exp(v))),new=max(new,floor),up=new<floor,u=c,ov=f['ov'],sky=f['sky'],nps=f['nps'],scroll=f['scroll'],skySw=f['skySw']))
D=[o['new']-o['lv'] for o in out];print(len(out),'変わる',sum(x!=0 for x in D),'±3以上',sum(abs(x)>=3 for x in D),'±10以上',sum(abs(x)>=10 for x in D),'MASTER以下で持ち上げ',sum(o['up'] for o in out),'最高',max(o['new'] for o in out),'最低',min(o['new'] for o in out),'値幅',min(o['lv'] for o in out),max(o['lv'] for o in out))
out.sort(key=lambda o:-abs(o['new']-o['lv']));json.dump(out,open(S+'hell-list.json','w'),ensure_ascii=False)
for o in out[:14]+[o for o in out if o['ov'] or o['s'] in('grievous_lady','paranoia_revolution','lamia','freedom_dive','mu_itsuwari_no_gaika')][:16]:print(o['name'],o['lv'],'→式',o['formula'],'→',o['new'],f"{o['u']}人",'社長値' if o['ov'] else '')
