import soundfile as sf,numpy as np,subprocess
subprocess.run('ffmpeg -loglevel error -y -i src.mp3 -c:a pcm_f32le st.wav',shell=True)
x,sr=sf.read('st.wav'); m=x.mean(1); bar=240/98; b0=0.8022449
def corr(tA,L,name):
  lag=70*bar; w=int(.06*sr); a=m[int(tA*sr):int((tA+L)*sr)]; r=[]
  for d in range(-w,w+1,4):
    s=int((tA+lag)*sr)+d; c=m[s:s+len(a)]; r.append((np.dot(a,c)/np.sqrt((a@a)*(c@c)+1e-9),d/sr*1000))
  print(name,max(r))
for k in (44,46,47,48,49,50,51,52): corr(b0+k*bar,bar,k)
# energy around splice, 50ms
for T,n in ((b0+50*bar,'A50'),(b0+120*bar,'B120')):
  print(n,round(T,3),[round(20*np.log10(np.sqrt((m[int((T+o)*sr):int((T+o+.1)*sr)]**2).mean())+1e-6),1) for o in np.arange(-1.2,1.2,.1)])
