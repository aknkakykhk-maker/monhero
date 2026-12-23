# 録音を主役にする時の道具(mochi-beam-2.py と monsuc-2.py で使う)
#   flow = 録音の流れ(波・空気・水・息)を、高さ・通す帯・強さを揺らしながら流す / grains = 粒を1つずつ変えて散らす
from selib import *
def wander(n,hz):                 # -1〜1 を、なめらかに行ったり来たり(くり返しの無い揺れ)
    k=max(4,int(n/SR*hz)+4);return np.clip(np.interp(np.linspace(0,k-3,n),np.arange(k),RNG.normal(size=k)*.6),-1,1)
def curve(pts,n,dur):             # [(秒, 値), …] を対数でつなぐ
    t,v=zip(*pts);return np.exp(np.interp(np.arange(n)/SR,t,np.log(v)))
def flow(m,f,t,dur,db,at=.2,rate=1,lo=((0,200),),hi=((0,5000),),env=((0,1),),wob=.12,gust=.35,hz=7,rev=False):
    # 録音の流れを、高さを揺らしながら流す。lo・hi は通す高さの動き、env は強さの動き
    y=src(f);n=int(dur*SR);r=curve(rate,n,dur) if isinstance(rate,tuple) else np.full(n,float(rate));r=r*2**(wob*wander(n,hz));p=at*len(y)+np.cumsum(r);x=np.interp(p%(len(y)-1),np.arange(len(y)),y)
    if rev:x=x[::-1]
    N=1024;H=256;w=np.hanning(N+1)[:N];q=np.pad(x,(N,N));o=np.zeros(len(q));L=curve(lo,n,dur);U=curve(hi,n,dur);fr=np.fft.rfftfreq(N,1/SR)+1e-6
    for i in range(0,len(q)-N,H):
        c=min(n-1,max(0,i+N//2-N));o[i:i+N]+=np.fft.irfft(np.fft.rfft(q[i:i+N]*w)/np.sqrt(1+(L[c]/fr)**4)/np.sqrt(1+(fr/U[c])**4))*w
    x=o[N:N+n];z=int(.03*SR);s=np.sqrt(np.convolve(x*x,np.ones(z)/z,'same'))+.02*np.abs(x).max();x=x/np.maximum(s,1e-9)**.6   # 録音の大小をならしてから、こちらの強さを掛ける
    e=np.interp(np.arange(n)/SR,*zip(*env));x=x*e*(1+gust*wander(n,hz*1.6));return m.add(fade(x/(np.abs(x).max()+1e-9),.002,.012),t,db)
def grains(m,fs,t,dur,n,db,rate=(.8,1.6),shape=1,len_=.12,drop=6,hp=0):   # 粒: 1つずつ高さ・強さ・間を変える。shape>1 = はじめに寄る・<1 = 終わりに寄る
    for i in range(n):
        u=RNG.random()**shape;m.rec(fs[int(RNG.integers(len(fs)))],t+dur*u,db-drop*(u if shape>=1 else 1-u)-4*RNG.random(),rate[0]*(rate[1]/rate[0])**RNG.random(),hp=hp,dur=len_,r=len_*.6)
    return m
