import json,subprocess,os,numpy as np
SR=44100;A='/home/user/monhero/monster-hero/audio/';C={}
def ld(f):
    if f not in C:C[f]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',A+f+'.mp3','-ac','1','-ar','44100','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
    return C[f]
rms=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-9)
def big(x):
    n=int(.4*SR);return max(rms(x[i:i+n]) for i in range(0,len(x)-n,n//4))
os.makedirs('combo',exist_ok=True)
for name,l in json.load(open('combo.json')).items():
    N=int((max(t for t,_,_ in l)/1000+1.8)*SR);r={}
    for v in('前','後'):
        x=np.zeros(N)
        for t,f,db in l:
            if not os.path.exists(A+f+'.mp3'):print('無い',f);continue
            y=ld(f);g=np.full(len(y),10**(max(-24,min(6,db))/20))
            if v=='前':g[:int(.1*SR)]=1
            y=y*g;a=int(t*SR/1000);y=y[:max(0,N-a)];x[a:a+len(y)]+=y
        r[v]=x
    print(name,'%.1f秒'%(N/SR),*[f'{v}: 山{np.abs(x).max():.2f} 割れた点{int((np.abs(x)>=1).sum())} 全体{rms(x):.1f}dB 一番強い0.4秒{big(x):.1f}dB' for v,x in r.items()],'差 全体%.1f 決め%.1f'%(rms(r['後'])-rms(r['前']),big(r['後'])-big(r['前'])),'割れずに上げられる幅 +%.1fdB'%(20*np.log10(.97/np.abs(r['後']).max())))
    y=np.clip(np.concatenate([r['前'],np.zeros(SR),r['後']]),-1,1).astype(np.float32);subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','44100','-ac','1','-i','-','-b:a','160k',f'combo/{name}_前のあとに後.mp3'],input=y.tobytes(),check=True)
