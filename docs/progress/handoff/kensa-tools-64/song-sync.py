import sys,json,subprocess,numpy as np
S=sys.argv[1]; N=json.load(open(S+'/notes.json'))
F={'kanon':S+'/kan/monster-hero_audio_bgm-kanon.mp3','kanon_short':S+'/kan/monster-hero_audio_bgm-kanon-short.mp3'}
def env(p):
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar','24000','-f','f32le','-'],capture_output=True).stdout,np.float32)
    h=120;w=512;n=(len(a)-w)//h; win=np.hanning(w); fl=np.zeros(n);prev=None
    for i in range(0,n,4000):
        m=min(n,i+4000); idx=(np.arange(i,m)*h)[:,None]+np.arange(w); X=np.log1p(80*np.abs(np.fft.rfft(a[idx]*win,axis=1)))
        Y=np.vstack([prev,X]) if prev is not None else np.vstack([X[:1]]*4+[X]); d=np.maximum(0,Y[4:]-Y[:-4]).sum(1); fl[i:m]=d[-(m-i):]; prev=X[-4:]
    t=(np.arange(n)*h+w/2-2*h)/24.0   # ms: 差を取った真ん中
    k=np.ones(200)/200; loc=np.convolve(fl,k,'same')+1e-6
    return t,fl/loc,len(a)/24
O=np.arange(-240,241,5)
def prof(t,e,x): 
    return np.array([np.interp(np.array(x)+o,t,e).mean() for o in O])
for id in N:
    p=F.get(id) or f"{S}/wt/monster-hero/audio/{ {'sayonara_no_mae_ni':'bgm-sayonara-no-mae-ni','heroes_horizon':'bgm-heroes-horizon','burning_flower':'bgm-burning-flower','winter_fall':'bgm-winter-fall'}[id]}.mp3"
    t,e,L=env(p)
    if len(t)<10: print(id,'音が読めない',p); continue
    for d in ('EASY','MASTER'):
        x=np.array(N[id]['d'][d]['t']); q=prof(t,e,x); b=O[q.argmax()]
        seg=[]
        for s in np.arange(0,L,20000):
            y=x[(x>=s)&(x<s+20000)]
            if len(y)>=8: r=prof(t,e,y); m=(abs(O)<=90); rr=np.where(m,r,-9); seg.append((int(s/1000),int(O[rr.argmax()]),round(float(r[O==0][0]/r.mean()),2)))
        print(id,d,'全体の山',b,'ms 強さ(0ms/平均)',round(float(q[O==0][0]/q.mean()),2),'山/平均',round(float(q.max()/q.mean()),2)); print('   20秒ごと [秒:ずれms:0msの強さ]',' '.join(f'{a}:{c}:{r}' for a,c,r in seg))
