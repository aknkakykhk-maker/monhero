import json,subprocess,sys,os,numpy as np
from concurrent.futures import ProcessPoolExecutor
SR=44100;A='/home/user/monhero/monster-hero/audio/';L=json.load(open(sys.argv[1]))
def ld(f):
    p=A+f+'.mp3'
    if not os.path.exists(p):return f,None
    return f,np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
G=lambda d:10**(d/20)
def lv(x):
    n=int(.05*SR);c=np.concatenate([[0],np.cumsum(x**2)]);h=n//4;v=[(c[min(i+n,len(x))]-c[i])/n for i in range(0,max(1,len(x)-h),h)];return 10*np.log10(max(v)+1e-9)
with ProcessPoolExecutor(3) as ex:F=dict(ex.map(ld,sorted({r[0] for v in L.values() for r in v}),chunksize=8))
for s,v in L.items():
    R=[];miss=set()
    for f,db,rate in sorted({tuple(r) for r in v}):
        x=F[f]
        if x is None:miss.add(f);continue
        k=int(.1*SR*rate);g=np.full(len(x),G(db));g[:k]=1;b=x*g;a=x*G(db);R.append((lv(a)-lv(b),db,f,lv(a),np.abs(b).max(),np.abs(a).max()))
    d=np.array([r[0] for r in R]);h=np.array([r[1] for r in R]);q=np.array([r[3] for r in R]);med=np.median(q)
    print(f'\n## {s}: 音と大きさの組 {len(R)}  頭の0.1秒 {h.min():.1f}〜{h.max():+.1f}dB(中央 {np.median(h):.1f}) / 音の一番強い所 {d.min():.1f}〜{d.max():+.1f}dB(中央 {np.median(d):.1f}) 直した後の強さ中央 {med:.0f}dB','無いファイル' if miss else '',sorted(miss)[:4])
    w=sorted([r for r in R if r[3]<med-10 and r[0]<-6],key=lambda r:r[3]);print('  聞こえにくい候補',len(w));[print(f'    {r[2]} 指定{r[1]:.1f} 強い所の変化{r[0]:.1f} 後{r[3]:.0f}dB') for r in w[:12]]
