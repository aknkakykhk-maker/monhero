import json,numpy as np,sys
S=sys.argv[1]
def env(p,sr=22050,n=1024,hop=110):
    x=np.fromfile(p,np.float32);w=np.hanning(n);fr=np.lib.stride_tricks.sliding_window_view(x,n)[::hop]
    out=[];prev=None
    for i in range(0,len(fr),4000):
        m=np.log1p(20*np.abs(np.fft.rfft(fr[i:i+4000]*w,axis=1))).astype(np.float32)
        a=m if prev is None else np.vstack([prev,m]);d=np.maximum(0,a[4:]-a[:-4]).sum(1);out.append(d);prev=a[-4:]
    e=np.concatenate(out);return e/e.mean(),hop/sr*1000,(n/2+0)/sr*1000
au={'departure':'departure','departure_short':'departure-short','grievous_lady':'grievous-lady'}
E={k:env(f'{S}/{v}.f32') for k,v in au.items()}
A=json.load(open(S+'/n1.json'));B=json.load(open(S+'/n3.json'))
lags=np.arange(-150,151,5)
for k in B:
    e,h,off=E[k.split('/')[0]];r=[]
    for D in (A,B):
        t=np.array(sorted({n['timeMs'] for n in D[k]['notes']}),float)
        f=lambda l:np.interp((t+l)/h-2,np.arange(len(e)),np.convolve(e,np.ones(3)/3,'same')).mean()
        v=np.array([f(l) for l in lags]);r.append(f"Lv{D[k]['level']} n{len(D[k]['notes'])} 0ms={f(0):.2f} 最大={v.max():.2f}@{lags[v.argmax()]:+d}ms")
    print(f'{k:26s} 前 {r[0]} | 後 {r[1]}')
for d in ('EASY','NORMAL'):
    a,b=A['grievous_lady/'+d]['notes'],B['grievous_lady/'+d]['notes']
    dt=sorted({y['timeMs']-x['timeMs'] for x,y in zip(a,b)});
    strip=lambda n:json.dumps({q:([{z:w for z,w in p.items() if z!='timeMs'} for p in v] if isinstance(v,list) else v) for q,v in n.items() if q not in('timeMs','endTimeMs')},sort_keys=True)
    dur={ (y.get('endTimeMs',0)-y['timeMs'])-(x.get('endTimeMs',0)-x['timeMs']) for x,y in zip(a,b) if 'endTimeMs' in x}
    print('Grievous',d,'ずれ',dt,'時刻のほか同じ',all(strip(x)==strip(y) for x,y in zip(a,b)),'長さの差',dur)
for k in B:
    if k.startswith('grievous') and k.split('/')[1] not in('EASY','NORMAL'): print(k,'変わらず',A[k]==B[k])
