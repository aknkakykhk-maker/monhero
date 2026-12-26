import librosa,numpy as np,matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
y,sr=librosa.load('m.wav',sr=22050); hop=256
on=librosa.onset.onset_strength(y=y,sr=sr,hop_length=hop); ft=librosa.times_like(on,sr=sr,hop_length=hop)
best=[]
for bpm in np.arange(97.9,98.11,0.01):
  P=60/bpm
  for ph in np.arange(0,P,0.01):
    g=np.arange(ph+30*P,300,P); best.append((np.interp(g,ft,on).mean(),bpm,ph))
best.sort(reverse=True); print(best[:4]); _,bpm,ph=best[0]; P=60/bpm
beats=np.arange(ph,325,P)
# downbeat: low-frequency + chroma change
C=librosa.feature.chroma_cqt(y=y,sr=sr,hop_length=512); Cb=np.stack([C[:,int(a*sr/512):int((a+P)*sr/512)].mean(1) for a in beats[:-1]]); Cb/=np.linalg.norm(Cb,axis=1,keepdims=True)+1e-9
d=1-(Cb[1:]*Cb[:-1]).sum(1); print('down',[round(d[(np.arange(len(d))+1)%4==i].mean(),4) for i in range(4)])
low=librosa.feature.melspectrogram(y=y,sr=sr,hop_length=hop,fmax=150,n_mels=8).sum(0); print('low',[round(float(np.interp(beats[i::4]+.03,ft,low).mean()),2) for i in range(4)])
i0=int(np.argmax([d[(np.arange(len(d))+1)%4==i].mean() for i in range(4)])); bars=beats[i0::4]; print('bar0',bars[0],'bar',4*P,len(bars))
B=np.stack([Cb[i0+4*k:i0+4*k+4].ravel() for k in range(len(bars)-1) if i0+4*k+4<=len(Cb)]); B/=np.linalg.norm(B,axis=1,keepdims=True)
S=B@B.T; n=len(B)
r=[]
for lag in range(8,n-8):
  dd=np.diag(S,lag)
  for s in range(0,len(dd)-8): r.append((dd[s:s+8].mean(),lag,s))
r.sort(reverse=True); seen=set()
for v,lag,s in r:
  if lag in seen: continue
  seen.add(lag); print(round(float(v),3),'lag',lag,'bars',s,'->',s+lag,'t',round(bars[s],2),round(bars[s+lag],2))
  if len(seen)>9: break
for k in range(n): 
  a=bars[k]; m=y[int(a*sr):int((a+4*P)*sr)]; print(k,round(a,1),round(20*np.log10(np.sqrt((m**2).mean())+1e-6),1),end=' | ')
plt.figure(figsize=(9,9)); plt.imshow(S,origin='lower'); plt.savefig('S.png',dpi=90); np.savez('g.npz',bars=bars,P=P,S=S)
