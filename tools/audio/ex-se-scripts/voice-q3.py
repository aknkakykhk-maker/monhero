import sys;sys.path.insert(0,'/home/user/monhero/tools/audio');import importlib;B=importlib.import_module('rhythm-result-voice-build');import numpy as np,pyworld as pw
SR=48000;ed=np.geomspace(150,10000,25);W=np.hanning(2048);qf=np.fft.rfftfreq(2048,1/SR)
def world(x,f,t,r,om):
    sp=pw.cheaptrick(x,f,t,SR);ap=pw.d4c(x,f,t,SR);T=np.arange(0,om[-1],.005);ti=np.interp(T,om,t)/.005;i=np.clip(np.round(ti).astype(int),0,len(f)-1);return pw.synthesize((f*r)[i].copy(),sp[i].copy(order='C'),ap[i].copy(order='C'),SR,5.)
def env(x,c):
    a=np.abs(np.fft.rfft(np.pad(x,(1024,3072))[c:c+2048]*W))**2;k=np.exp(-((np.log2(np.maximum(qf,1))[None]-np.log2(ed)[:,None])/.28)**2);return 10*np.log10((k*a).sum(1)/k.sum(1)+1e-10)
def hurt(x,y,I):  # 母音(声あり)と子音(声なし)に分けた声色の差
    f,t,om=I['f'],I['t'],I['om'];o=[[],[]]
    for i in range(0,len(t),3):
        a,b=env(x,int(t[i]*SR)),env(y,int(om[i]*SR))
        if a.max()<-32:continue
        d=(a-a.mean())-(b-b.mean());o[0 if f[i]>0 else 1].append(np.sqrt((d**2).mean()))
    return [float(np.mean(v)) if v else 0 for v in o]
for w in B.TUNE:
    R=[]
    for l in(1,2):
        x=B.load('in/%s_am_1.mp3'%w);y,tc,I=B.tension(x,w,'am',0,l);z,_,_=B.tension(x,w,'am',0,l,world);g,u=B.f0of(y);s=12*np.log2(I['r'][I['f']>0]);R.append('高さの動き%+.1f〜%+.1f 長さ%.2f→%.2f 傷み 母音/子音 PSOLA %.1f/%.1f WORLD %.1f/%.1f'%(s.min(),s.max(),len(x)/SR,len(y)/SR,*hurt(x,y,I),*hurt(x,z,I)))
    print(w.ljust(9),' || '.join(R))
