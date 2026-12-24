import sys,subprocess,numpy as np,json,re,os
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import stft,istft
import onnxruntime as ort
A='/home/user/monhero/monster-hero/audio/bgm-%s.mp3';SR=44100
K='title title-theme home-2 market profile event-01 event-02 close-to-your-heart-alt close-to-your-heart erfolg-piano erfolg amakakeru-tsubasa hopes-and-dreams hopes-and-dreams-short monster-hero-theme monster-hero-theme-alt anima almagest seasons-of-a-little-plaza eiyuu-no-akashi journey altar-world-tree-short mou-hitotsu-no-sekai-e home-ichika clear-ichika monsuc-menu monsuc-rest fusion senjou-no-shippuu battle menu boss the-city-beneath-the-comets nothing-without-you matane-no-atode almagest game-over'.split()
if len(sys.argv)>1:K=sys.argv[1:]
def load(k):
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',A%k,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).T
o=ort.SessionOptions();o.intra_op_num_threads=1
S=ort.InferenceSession('uvr/m.onnx',o,providers=['CPUExecutionProvider'])
N=7680;H=1024;DT=256;DF=3072;W=np.hanning(N+1)[:-1].astype(np.float32);L=H*(DT-1)
def voc(x):
    p=np.pad(x,((0,0),(N//2,N//2)),mode='reflect')
    F=np.stack([np.stack([np.fft.rfft(p[c][i*H:i*H+N]*W)[:DF] for i in range(DT)],1) for c in range(2)])
    X=np.stack([F[0].real,F[0].imag,F[1].real,F[1].imag])[None].astype(np.float32);X[:,:,:3]=0
    Y=S.run(None,{S.get_inputs()[0].name:X})[0][0]
    # 比は同じ帯の中の大きさで比べる
    return float(np.sqrt((Y**2).sum()/((X**2).sum()+1e-9)))
def feats(k):
    x=load(k);d=x.shape[1]/SR;m=x.mean(0)
    e=subprocess.run(['ffmpeg','-nostats','-i',A%k,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr.split('Summary')[-1]
    I=float(re.search(r'I:\s*(-?[\d.]+)',e)[1]);LRA=float(re.search(r'LRA:\s*([\d.]+)',e)[1])
    r=np.sqrt(np.convolve(m**2,np.ones(2205)/2205,'same')[::441]);lead=float(np.argmax(r>10**(-45/20)))/100
    n=2048;h=512;fr=np.lib.stride_tricks.sliding_window_view(m[:SR*120],n)[::h]
    P=np.abs(np.fft.rfft(fr*np.hanning(n),axis=1));fq=np.fft.rfftfreq(n,1/SR)
    cen=float((P*fq).sum()/P.sum());on=np.maximum(np.diff(np.log1p(P*20),axis=0),0).sum(1);on-=on.mean();fps=SR/h
    ac=np.correlate(on,on,'full')[len(on)-1:];b=np.arange(60,180.5,.5);lg=60*fps/b
    s=np.interp(lg,np.arange(len(ac)),ac)+.5*np.interp(2*lg,np.arange(len(ac)),ac);s*=np.exp(-.5*(np.log2(b/105)/.9)**2);bpm=float(b[s.argmax()])
    n=8192;fr=np.lib.stride_tricks.sliding_window_view(m[:SR*120],n)[::4096];P=(np.abs(np.fft.rfft(fr*np.hanning(n),axis=1))**2).sum(0)**.5;fq=np.fft.rfftfreq(n,1/SR);C=np.zeros(12)
    g=(fq>100)&(fq<2500);np.add.at(C,np.round(12*np.log2(fq[g]/440)+69).astype(int)%12,P[g])
    MJ=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88];MN=[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17]
    a=max((np.corrcoef(C,np.roll(MJ,i))[0,1],i) for i in range(12));c=max((np.corrcoef(C,np.roll(MN,i))[0,1],i) for i in range(12));nm='C C# D D# E F F# G G# A A# B'.split()
    # 拍のはっきり度: 1秒あたりの強い立ち上がりの数
    pk=((on[1:-1]>on[:-2])&(on[1:-1]>on[2:])&(on[1:-1]>on.std())).sum()/(len(on)/fps)
    v=[voc(x[:,int(q*(x.shape[1]-L-SR))+SR//2:][:,:L]) for q in ([.12,.45,.8] if d>30 else [.1,.6])]
    return f"{k}|{d:.0f}s|{I:.1f}LUFS LRA{LRA:.0f}|頭{lead:.2f}s|{bpm:.0f}bpm|{nm[a[1]]}長{a[0]:.2f}/{nm[c[1]]}短{c[0]:.2f}|重心{cen:.0f}|音数{pk:.1f}/s|声 平均{np.mean(v):.3f} 最大{max(v):.3f} {[round(q,2) for q in v]}"
for k in dict.fromkeys(K):
    try:print(feats(k),flush=True)
    except Exception as e:print(k,'NG',repr(e)[:200],flush=True)
