import os
import numpy as np,wave,json
S=os.environ['WORK']+'/ms/'
def rd(n):
    w=wave.open(S+n+'.wav');return np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768.
for n in('old_m','new_m'):
    x=rd(n);P=np.abs(np.fft.rfft(x))**2;f=np.fft.rfftfreq(len(x),1/44100);g=1/(1+(400/np.maximum(f,1))**4)
    print(n,'帯[〜200 〜800 〜2k 〜5k 5k〜]',[round(100*P[(f>=a)&(f<b)].sum()/P.sum()) for a,b in((0,200),(200,800),(800,2000),(2000,5000),(5000,2e4))],'小さいスピーカー %.1fdB'%(10*np.log10((P*g).sum()/P.sum())))
# 当たりの立ち上がり(2kHz より上の急な増え)と絵の時刻
x=rd('new_se');X=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/44100);X[f<1500]=0;y=np.fft.irfft(X,len(x));h=88;e=20*np.log10(np.sqrt((y[:len(y)//h*h].reshape(-1,h)**2).mean(1))+1e-5)
o=[]
for k,t in dict(もちき=4.382,でこぴん=6.328,ガード=10.321,さくら1=14.715,さくら3=14.935,のびーる=16.66,会心=19.25,爆ぜる=19.68,大爆発=25.14,落下=26.05,KO=26.97).items():
    c=int(t*44100/h);w=e[c-20:c+20];d=[np.mean(w[i:i+3])-np.mean(w[i-4:i]) for i in range(4,37)];o.append('%s%+d'%(k,(int(np.argmax(d))+4-20)*2))
print('絵とのずれ(ms)',' '.join(o))
b=rd('song');s=rd('new_se');r=[];
for i in range(0,31):
    A=np.sqrt((b[i*44100:(i+1)*44100]**2).mean());B=np.sqrt((s[i*44100:(i+1)*44100]**2).mean());r.append(round(20*np.log10(B/A)))
print('曲より効果音が大きい量(1秒ごと dB)',r)
