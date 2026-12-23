# 似た技どうしで音が近すぎないか。WORK=… python3 measure/similar.py。1.00 = 同じ音。時間ごとの高さの分布(24の帯 × 40ms)を比べる
import sys,os,json,numpy as np;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import all_techs as A
fr=np.fft.rfftfreq(2048,1/44100);E=np.geomspace(90,9000,25);B=[(fr>=a)&(fr<b) for a,b in zip(E,E[1:])]
def feat(n):
    x,I,_,_=A.render(A.T[n]);x=x[max(0,I-21000):I+53000];i=np.arange(0,len(x)-2048,1764);P=np.abs(np.fft.rfft(x[i[:,None]+np.arange(2048)]*np.hanning(2048),axis=1))**2
    F=np.array([P[:,b].mean(1) if b.any() else P[:,0]*0 for b in B]).T;F=np.maximum(10*np.log10(F+1e-9),-60);return F-F.mean()
if __name__=='__main__':
    N=list(A.T);X=np.array([feat(n).ravel() for n in N]);X/=np.linalg.norm(X,axis=1,keepdims=True);C=X@X.T
    key={n:json.dumps([A.T[n]['go'],A.T[n]['land']]) for n in N};g={}
    for n in N:g.setdefault(key[n],[]).append(n)
    same=[v for v in g.values() if len(v)>1];print('技',len(N),'/ 行の種類',len(g),'/ まったく同じ行を使う技',sum(map(len,same)),'(',len(same),'組)')
    for v in sorted(same,key=len,reverse=True)[:12]:print('  ',len(v),v[:6])
    sel=[n for n in N if any(a[1].startswith(('t2-','h2-','v-','ga-','cannon-fire-m')) for a in A.T[n]['go']+A.T[n]['land'])];own=[n for n in sel if any(a[1].startswith(('t2-','h2-','v-','cannon-fire-m')) for a in A.T[n]['land']+A.T[n]['go'])]
    ix=[N.index(n) for n in own];p=sorted(((C[a,b],N[a],N[b]) for i,a in enumerate(ix) for b in ix[i+1:]),reverse=True);v=[q[0] for q in p];print('1つずつ作った技',len(own),'/ 近さ 中央%.2f 最大%.2f'%(np.median(v),v[0]));print('近い順',[(round(float(c),2),a,b) for c,a,b in p[:14]])
