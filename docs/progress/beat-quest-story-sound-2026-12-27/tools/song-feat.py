import json,subprocess,sys,numpy as np
A='/home/user/monhero/monster-hero/audio/'
def med(S,k,ax):
    pad=[(k//2,k//2) if a==ax else (0,0) for a in range(2)]; P=np.pad(S,pad,mode='edge'); return np.median(np.lib.stride_tricks.sliding_window_view(P,k,axis=ax),axis=-1)
for f in sys.argv[1:]:
    y=np.frombuffer(subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-i',A+f,'-ac','1','-ar','11025','-f','f32le','-'],capture_output=True).stdout,np.float32); n=len(y)/11025
    a=int(max(0,min(n*.35,n-40))*11025); z=y[a:a+40*11025]; fr=np.lib.stride_tricks.sliding_window_view(z,1024)[::256]*np.hanning(1024); S=np.abs(np.fft.rfft(fr,axis=1))
    H=med(S,17,0); P=med(S,17,1); m=P**2/(H**2+P**2+1e-9); perc=float((m*S**2).sum()/(S**2).sum()); fq=np.arange(513)*11025/1024; cen=float((S*fq).sum()/S.sum())
    o=np.maximum(0,np.diff(np.log1p(30*S),axis=0)).sum(1); o=o-o.mean(); ac=np.correlate(o,o,'full')[len(o)-1:]; r=11025/256; b=np.arange(60,181); v=np.array([ac[int(round(60/x*r))]+.5*ac[min(len(ac)-1,int(round(120/x*r)))] for x in b]); bpm=int(b[v.argmax()])
    e=np.array([np.sqrt((y[i:i+11025]**2).mean()) for i in range(0,len(y)-11025,11025)]); intro=int(np.argmax(e>0.5*np.median(e)))
    # 頭の15秒の打楽器の割合(静かな入りか)
    print(json.dumps(dict(f=f,sec=round(n),bpm=bpm,perc=round(perc,2),cen=round(cen),beat=round(float(ac[1:].max()/ac[0]),2),dyn=round(float(20*np.log10(np.percentile(e,90)/max(1e-5,np.percentile(e,10)))),1),intro=intro)),flush=True)
