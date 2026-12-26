import numpy as np,json,subprocess
T=json.load(open('times.json'));F={'stay_with_me':'pandora-boss','stay_with_me_short':'stay-with-me-short','amakakeru_tsubasa':'amakakeru-tsubasa','walkure_short':'walkure-short'}
D=np.arange(-120,121,10)
for s,f in F.items():
    r=subprocess.run(['ffmpeg','-v','error','-i',f'w1/monster-hero/audio/bgm-{f}.mp3','-ac','1','-ar','22050','-f','s16le','-'],capture_output=True).stdout
    x=np.frombuffer(r,np.int16).astype(np.float32)/32768;H=110;N=512
    n=(len(x)-N)//H;w=np.hanning(N);o=np.zeros(n);prev=None
    for a in range(0,n,8000):
        idx=np.arange(a,min(n,a+8000))[:,None]*H+np.arange(N);S=np.log1p(30*np.abs(np.fft.rfft(x[idx]*w,axis=1))).astype(np.float32)
        P=np.vstack([S[:1] if prev is None else prev,S[:-1]]);o[a:a+len(S)]=np.maximum(S-P,0).sum(1);prev=S[-1:]
    t=(np.arange(n)*H+N/2)/22.05
    k=200;loc=np.convolve(o,np.ones(k)/k,'same')+1e-6;z=o/loc
    print('==',s)
    for d in ['Easy','Hard','Master','Hell']:
        for v in '旧新':
            q=np.unique(np.array(T[f'{s}|{d}|{v}'],float));c=np.array([np.interp(q+dl,t,z).mean() for dl in D])
            print(d,v,'山 %+dms %.2f倍'%(D[c.argmax()],c.max()),'平ら %.2f'%np.median(c),'| 0ms前後',' '.join('%.2f'%c[abs(D-u).argmin()] for u in(-40,-20,-10,0,10,20,40)))
    if 'short' in s and 'stay' in s:
        for a,b in((0,45e3),(45e3,89e3),(89e3,135e3),(135e3,180e3)):
            for v in '旧新':
                q=np.unique(np.array(T[f'{s}|Master|{v}'],float));q=q[(q>=a)&(q<b)];c=np.array([np.interp(q+dl,t,z).mean() for dl in D]);print('  %d〜%d秒'%(a/1e3,b/1e3),v,len(q),'山 %+dms %.2f倍'%(D[c.argmax()],c.max()),'0ms %.2f'%c[12])
