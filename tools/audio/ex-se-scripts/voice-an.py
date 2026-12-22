import subprocess,numpy as np,glob,pyworld as pw,sys
SR=48000
def load(f,ch=1,ss=None,t=None):
    c=['ffmpeg','-v','error']+(['-ss',str(ss),'-t',str(t)] if ss is not None else [])+['-i',f,'-f','f32le','-ac',str(ch),'-ar',str(SR),'-']
    x=np.frombuffer(subprocess.run(c,capture_output=True).stdout,np.float32).astype(np.float64);return x.reshape(-1,ch) if ch>1 else x
def f0of(x,lo=70,hi=800):
    f,t=pw.harvest(x,SR,f0_floor=lo,f0_ceil=hi,frame_period=5.0);return pw.stonemask(x,f,t,SR),t
def bright(x):
    S=np.abs(np.fft.rfft(x*np.hanning(len(x))))**2;q=np.fft.rfftfreq(len(x),1/SR);b=lambda a,c:S[(q>=a)&(q<c)].sum();return 10*np.log10(b(2000,5000)/b(250,1500))
def feat(x):
    f,t=f0of(x);v=f[f>0];m=np.median(v);s=12*np.log2(v/m);return m,np.percentile(s,10),np.percentile(s,90),bright(x)
def center(x):  # 真ん中に置かれた音だけ残す(歌の声の近似)
    n=4096;h=1024;w=np.hanning(n);o=np.zeros(len(x));k=np.zeros(len(x))+1e-9
    for i in range(0,len(x)-n,h):
        L,R=np.fft.rfft(x[i:i+n,0]*w),np.fft.rfft(x[i:i+n,1]*w);M=(L+R)/2;D=np.abs(L-R)/(np.abs(L)+np.abs(R)+1e-9);g=np.clip(1-D*4,0,1);q=np.fft.rfftfreq(n,1/SR);g[(q<180)|(q>9000)]=0
        o[i:i+n]+=np.fft.irfft(M*g)*w;k[i:i+n]+=w*w
    return o/k
if __name__=='__main__':
    for w in 'mua kiki momosuke dra atsu kyuko sorashido erubin'.split():
        F=[feat(load(f)) for f in sorted(glob.glob('in/%s_*.mp3'%w))];a=np.array(F);print(w.ljust(10),'高さ %3.0fHz 幅 %.1f〜%.1f半音 明るさ %.1f'%tuple(np.median(a,0)),' am:',['%d'%F[i][0] for i in(2,3)])
    A='/home/user/monhero/monster-hero/audio/bgm-'
    for w,s in(('mua','brand-new-sky'),('mua','matane-no-atode'),('kiki','zenbu-hissatsuwaza'),('kiki','kiki-issen-short'),('momosuke','kimimachi-loop'),('momosuke','datte-sukidamon'),('erubin','desert-crown'),('atsu/mua','beyond-the-same-sky')):
        try:
            x=load(A+s+'.mp3',2,50,40);c=center(x);f,t=f0of(c,80,900)
            e=np.array([np.sqrt((c[int(q*SR):int(q*SR)+480]**2).mean()) for q in t[:-3]]);k=(f[:len(e)]>0)&(e>np.percentile(e,55));v=f[:len(e)][k];print(s.ljust(22),w,'高さ 中央 %.0fHz (%.0f〜%.0f)'%(np.median(v),np.percentile(v,10),np.percentile(v,90)),'明るさ %.1f'%bright(c),'声らしい割合 %.2f'%k.mean())
        except Exception as x:print(s,x)
