import soundfile as sf,numpy as np
x,sr=sf.read('st.wav'); bar=240/98; b0=0.8022449; lag=int(round(70*bar*sr))+2
T=int((b0+51*bar)*sr)-int(.012*sr); n=int(.05*sr); s0=int(2.35*sr); e=int(321.0*sr)
a=x[s0:T+n].copy(); b=x[T+lag:e].copy()
f=np.linspace(0,1,n)[:,None]; mix=a[-n:]*np.cos(f*np.pi/2)+b[:n]*np.sin(f*np.pi/2)
o=np.vstack([a[:-n],mix,b[n:]]); k=int(.02*sr); o[:k]*=np.linspace(0,1,k)[:,None]; k=int(1.0*sr); o[-k:]*=np.linspace(1,0,k)[:,None]
sf.write('cut.wav',o,sr,subtype='FLOAT'); print('len',len(o)/sr,'splice',(T-s0)/sr)
j=T-s0; d=np.abs(np.diff(o.mean(1))); print('max step near',d[j-2000:j+4000].max(),'overall p99.99',np.quantile(d,.9999))
