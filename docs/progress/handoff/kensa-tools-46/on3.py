# 新旧の譜面の時刻が音の山に乗っているか(曲全体と30秒ごと)。使い方: python3 on3.py <写し>
import numpy as np,json,subprocess,sys
from multiprocessing import Pool
T=json.load(open('times.json'));W=sys.argv[1];F={'erfolg':'erfolg','kimimachi_loop':'kimimachi-loop','mou_hitotsu_no_sekai_e':'mou-hitotsu-no-sekai-e','sparkling_pink_overture':'sparkling-pink-overture'}
D=np.arange(-120,121,5)
def run(it):
    s,f=it;out=['== '+s]
    r=subprocess.run(['ffmpeg','-v','error','-i',f'{W}/monster-hero/audio/bgm-{f}.mp3','-ac','1','-ar','22050','-f','s16le','-'],capture_output=True).stdout
    x=np.frombuffer(r,np.int16).astype(np.float32)/32768;H=110;N=512;n=(len(x)-N)//H;w=np.hanning(N);o=np.zeros(n);prev=None
    for a in range(0,n,8000):
        idx=np.arange(a,min(n,a+8000))[:,None]*H+np.arange(N);S=np.log1p(30*np.abs(np.fft.rfft(x[idx]*w,axis=1))).astype(np.float32)
        P=np.vstack([S[:1] if prev is None else prev,S[:-1]]);o[a:a+len(S)]=np.maximum(S-P,0).sum(1);prev=S[-1:]
    t=(np.arange(n)*H+N/2)/22.05;z=o/(np.convolve(o,np.ones(200)/200,'same')+1e-6)
    def c(q):return np.array([np.interp(q+d,t,z).mean() for d in D])
    for d in ['Easy','Normal','Hard','Expert','Master','Hell']:
        for v in '旧新':
            k=c(np.unique(np.array(T[f'{s}|{d}|{v}'],float)));out.append(f'{d:7}{v} 山 {D[k.argmax()]:+d}ms {k.max():.2f}倍 | 0ms {k[24]:.2f} 平ら {np.median(k):.2f}')
    end=max(T[f'{s}|Master|新']);
    for v in '旧新':
        row=[]
        q0=np.unique(np.array(T[f'{s}|Master|{v}'],float))
        for a in np.arange(0,end,20e3):
            q=q0[(q0>=a)&(q0<a+20e3)]
            if len(q)>15:k=c(q);row.append(f'{int(a/1e3)}s {D[k.argmax()]:+d}/{k.max():.1f}')
        out.append('MASTER 20秒ごと '+v+' '+' '.join(row))
    return '\n'.join(out)
if __name__=='__main__':
    with Pool(3) as p:
        for r in p.imap(run,F.items()):print(r,flush=True)
