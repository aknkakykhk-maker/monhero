import numpy as np, subprocess, sys, json
SR=44100
rng=np.random.default_rng(7)
def t_(d): return np.arange(int(d*SR))/SR
def modes(dur, lst, at=0.0):
    # lst: (freq, decay_s, amp)
    t=t_(dur); y=np.zeros_like(t)
    for f,dec,a in lst:
        ph=rng.uniform(0,2*np.pi)
        y+=a*np.sin(2*np.pi*f*t+ph)*np.exp(-t/dec)
    # soft 0.3ms attack
    y*=np.minimum(1,t/0.0003)
    return shift(y,at,dur)
def shift(y,at,dur):
    n=int(at*SR); out=np.zeros(int(dur*SR)); m=min(len(y),len(out)-n); out[n:n+m]=y[:m]; return out
def biquad(x,kind,f,q=0.707):
    w=2*np.pi*f/SR; c=np.cos(w); s=np.sin(w); al=s/(2*q)
    if kind=='hp': b=[(1+c)/2,-(1+c),(1+c)/2]
    elif kind=='lp': b=[(1-c)/2,1-c,(1-c)/2]
    else: b=[al,0,-al]  # bp
    a=[1+al,-2*c,1-al]; b=np.array(b)/a[0]; a=np.array(a)/a[0]
    y=np.zeros_like(x); x1=x2=y1=y2=0.0
    for i,v in enumerate(x):
        o=b[0]*v+b[1]*x1+b[2]*x2-a[1]*y1-a[2]*y2
        x2=x1;x1=v;y2=y1;y1=o;y[i]=o
    return y
def burst(dur,length,f,kind='hp',q=0.7,at=0.0,amp=1.0):
    n=int(length*SR); nz=rng.standard_normal(n)*np.exp(-np.arange(n)/(n/4+1))
    nz=biquad(nz,kind,f,q)
    return shift(amp*nz/ (np.abs(nz).max()+1e-9),at,dur)
def ir(rt, predelay, bright, ch):
    n=int((rt*1.2)*SR); t=np.arange(n)/SR
    r=np.random.default_rng(100+ch).standard_normal(n)*np.exp(-6.91*t/rt)
    r=biquad(r,'lp',bright); r=biquad(r,'hp',120)
    r[:int(0.004*SR)]*=np.linspace(0,1,int(0.004*SR))
    # sparse early reflections
    er=np.zeros(n)
    for k in range(8):
        d=int((0.008+0.006*k+np.random.default_rng(ch*10+k).uniform(0,0.004))*SR); er[d]+=0.5*0.8**k*(1 if (k+ch)%2 else -1)
    return np.concatenate([np.zeros(int(predelay*SR)), r/np.sqrt((r**2).sum())*3 + er])[:n]
def conv(x,h):
    N=len(x)+len(h); n=1<<(N-1).bit_length()
    return np.fft.irfft(np.fft.rfft(x,n)*np.fft.rfft(h,n),n)[:N]
def hit(P, tock):
    dur=0.6
    k=P['tock_k'] if tock else 1.0
    g=P['tock_gain'] if tock else 1.0
    gap=P['gap_tock'] if tock else P['gap_tick']
    # 1) 脱進機: 外れる小さなカチ(unlock) → 落ちる本打ち(drop)
    metal=[(f*k*P['metal_k'],d,a) for f,d,a in P['metal']]
    ma=P.get('metal_amt',1.0)
    y = ma*0.35*modes(dur,metal,0.0) + 0.35*burst(dur,0.0015,3500*k,'hp',at=0.0,amp=0.5)
    y+= ma*modes(dur,metal,gap) + ma*burst(dur,0.002,2800*k,'hp',at=gap,amp=P['noise'])
    # 2) 木の箱の「コッ」(drop で鳴る)
    wood=[(f*k*P['wood_k'],d,a) for f,d,a in P['wood']]
    y+= P['wood_amt']*modes(dur,wood,gap+0.0005)
    y+= P['wood_amt']*0.5*burst(dur,0.006,700*k,'bp',q=1.2,at=gap,amp=0.6)
    # 3) 低い胴鳴り
    tt=t_(dur); th=np.sin(2*np.pi*(P['thump']*k)*tt)*np.exp(-tt/0.05)*np.minimum(1,tt/0.002)
    y+= P['thump_amt']*shift(th,gap,dur)
    return g*y
def render(P, tock):
    dry=hit(P,tock); out=[]
    for ch in (0,1):
        h=ir(P['rt'],P['pre'],P['bright'],ch)
        wet=conv(dry,h)
        d=np.concatenate([dry,np.zeros(len(wet)-len(dry))])
        # 少しだけ左右差(時計は部屋の片側)
        pan=P.get('pan',0.15); dg=(1-pan) if ch==0 else (1+pan)
        out.append(d*dg*P['dry']+wet*P['wet'])
    y=np.stack(out,1)
    # 末尾を -60dB でフェード
    L=int((P['tail'])*SR); y=y[:L]; f=int(0.25*SR); y[-f:]*=np.linspace(1,0,f)[:,None]
    return y/np.abs(y).max()*0.7
def wav(path,y):
    import wave
    a=(np.clip(y,-1,1)*32767).astype('<i2')
    with wave.open(path,'wb') as w: w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes(a.tobytes())
CANDS={
 # A 書斎の柱時計: 真鍮のカチッ+木の箱のコッ+ほどよい部屋
 'A':dict(metal=[(2310,0.010,1.0),(3720,0.007,0.8),(5180,0.005,0.6),(6950,0.004,0.4),(8800,0.003,0.25)],metal_k=1.0,noise=0.6,
   wood=[(205,0.06,0.9),(318,0.05,0.8),(476,0.04,0.7),(690,0.03,0.5),(1020,0.02,0.3)],wood_k=1.0,wood_amt=0.9,
   thump=95,thump_amt=0.35,gap_tick=0.011,gap_tock=0.015,tock_k=0.93,tock_gain=0.88,rt=1.1,pre=0.012,bright=4500,dry=1.0,wet=0.22,tail=1.5,metal_amt=1.5),
 # B 広間の大きな古時計: 暗く重い。木の箱を厚く、低く、部屋を広く
 'B':dict(metal=[(1850,0.012,1.0),(2980,0.008,0.7),(4150,0.006,0.45),(5600,0.004,0.25)],metal_k=1.0,noise=0.4,
   wood=[(150,0.09,1.0),(232,0.07,0.9),(355,0.055,0.7),(520,0.04,0.5),(760,0.03,0.3)],wood_k=1.0,wood_amt=1.2,
   thump=72,thump_amt=0.55,gap_tick=0.013,gap_tock=0.018,tock_k=0.9,tock_gain=0.9,rt=1.9,pre=0.02,bright=3200,dry=0.9,wet=0.32,tail=2.2),
 # C 明るい真鍮: 金属の鳴りを長く、箱は小さめ、部屋は短い
 'C':dict(metal=[(2650,0.030,1.0),(4100,0.022,0.7),(5900,0.015,0.5),(7600,0.010,0.3)],metal_k=1.0,noise=0.5,
   wood=[(260,0.04,0.6),(410,0.035,0.6),(640,0.025,0.4)],wood_k=1.0,wood_amt=0.6,
   thump=110,thump_amt=0.2,gap_tick=0.009,gap_tock=0.012,tock_k=0.92,tock_gain=0.9,rt=0.8,pre=0.008,bright=6000,dry=1.0,wet=0.18,tail=1.2),
}
if __name__=='__main__':
    for name,P in CANDS.items():
        for tock in (0,1):
            wav(f'{name}-{"tock" if tock else "tick"}.wav', render(P,tock))
    print('ok')
