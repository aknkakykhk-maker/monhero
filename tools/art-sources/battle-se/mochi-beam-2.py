# モッチ砲3つの作り直し(2026-12-23 社長「機械音的だからもっとエフェクトにあった音にしたい」)。
#   python3 mochi-beam-2.py <opengameart のフォルダ> <出す先> <A|B>   A = 風と息が主役 / B = 水と粒が主役
#   一定の高さで鳴り続ける合成の音は使わない。主役は録音(波・空気・息・布・水しぶき・小石)。合成は、一瞬の低い響き(sub)と頭の弾き(click)だけ
#   ためる(粒が口へ集まる)→ 放つ(ぽふっ・ドンと空気が抜ける)→ 走る(太い風や水が前へ流れて太る)→ 当たる(重い打撃+粒)→ 余韻(粒が散る)
#   音の名前と時刻は mochi-beam.py と同じ(m1 金・m2 青・m3 赤)。まだ案なので monsuc/ と表には入れていない。決まったら入れる
#   入れる時の表の大きさ(両案とも): cannon-fire-m1 -6・m2 -5・m3 -4 / ray-hit-m3 +1 / fin の ray-burst +2。ほかは今の表のまま。この大きさで final.py は 1.0 以下
import sys
V=sys.argv.pop(3)
from selib import *
A_=V=='A';TH='thwack-sounds/thwack-';WV='beach-ocean-waves/wave_0{}_cc0-18363__jasinski__alkaibeach.ogg';TN='fantasy-sound-effects-tinysized-sfx/';ST='different-steps-on-wood-stone-leaves-gravel-and-mud/'
AIR=S2+'air_01.ogg';AIR2=S2+'air_02.ogg';WAT=W+'loop_water_03.ogg';WAT2=W+'loop_water_02.ogg';FLOW='30-cc0-sfx-loops/water_flowing.ogg'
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
    x=o[N:N+n];z=int(.03*SR);s=np.sqrt(np.convolve(x*x,np.ones(z)/z,'same'))+.02*np.abs(x).max();x=x/s**.6   # 録音の大小をならしてから、こちらの強さを掛ける
    e=np.interp(np.arange(n)/SR,*zip(*env));x=x*e*(1+gust*wander(n,hz*1.6));return m.add(fade(x/(np.abs(x).max()+1e-9),.002,.012),t,db)
def grains(m,fs,t,dur,n,db,rate=(.8,1.6),shape=1,len_=.12,drop=6,hp=0):   # 粒: 1つずつ高さ・強さ・間を変える。shape>1 = はじめに寄る・<1 = 終わりに寄る
    for i in range(n):
        u=RNG.random()**shape;m.rec(fs[int(RNG.integers(len(fs)))],t+dur*u,db-drop*(u if shape>=1 else 1-u)-4*RNG.random(),rate[0]*(rate[1]/rate[0])**RNG.random(),hp=hp,dur=len_,r=len_*.6)
    return m
DUST=[B+'rock_falling_04.ogg',B+'rock_falling_08.ogg',ST+'leaves01.ogg',S2+'stones_01.ogg',B+'rock_falling_06.ogg'];SOFT=[ST+'leaves01.ogg',ST+'leaves02.ogg',ST+'gravel.ogg']
DROP=[TN+'water-drop-02.wav',TN+'water-drop-03.wav',W+'bubble_03.ogg',W+'splash_15.ogg',W+'splash_06.ogg'];SPL=[W+'splash_14.ogg',W+'splash_15.ogg',W+'splash_12.ogg',W+'splash_03.ogg']
P=DUST if A_ else DROP
SPEC={1:(.64,.43,1.18,.045),2:(1.08,.52,.92,.06),3:(1.19,.62,.7,.13)}   # 溜め・当たり続ける・重さ(小さいほど低い)・放つ前の静けさ
for k,(G,S_,p,gap) in SPEC.items():
    # ためる: 息を吸いこむ + 粒が口へ集まる(だんだん詰まる)+ 口もとがふくらむ
    m=M(f'cannon-charge-m{k}',G+.03);g=G-gap
    m_env=((0,.05),(g*.55,.35),(g*.93,1),(g,.8))
    flow(m,WV.format(3) if A_ else WAT2,0,g,-2 if A_ else -4,.35,((0,1.0*p),(g,2.3*p)),((0,260*p),(g,700*p)),((0,900*p),(g,4200*p)),m_env,.18,.3,5,rev=A_)
    flow(m,AIR,0,g,-7 if A_ else -10,.05,((0,.45*p),(g,.95*p)),((0,500),(g,1300)),((0,1500),(g,5200)),((0,.02),(g*.6,.25),(g,1)),.15,.4,9)
    if A_:m.rec(K+'breath.ogg',max(0,g-.5),-5,.95*p,rev=True,dur=.5,r=.04)
    N=(9,17,20)[k-1]
    for i in range(N):
        u=((i+RNG.random())/N)**.62;m.rec(P[int(RNG.integers(len(P)))],g*u*.96,-17+9*u-3*RNG.random(),(.9+.9*u)*p**.5*(1+.25*RNG.random()),dur=.07+.04*(1-u),r=.05)
    m.rec('rpg-sound-pack/cloth-heavy.wav',max(0,g-.34),-8,1.15*p,dur=.32,r=.05).rec(W+'slime_09.ogg',max(0,g-.3),-13,.9*p,dur=.28,r=.05)
    m.gate(g,18).out(-6)
    # 放つ → 走る
    D=.09+S_+.01;E=D-.16;m=M(f'cannon-fire-m{k}',D+.1);run=((0,.55),(.05,.75),(.16,1),(E*.75,.95),(E,.9),(D-.02,.12),(D,.0))
    m.click(0,-8,1200,16).rec(S+'plop_01.ogg',0,-4,.62*p**.6,dur=.16,r=.1).rec('rpg-sound-pack/cloth-heavy.wav',0,-5,.9*p,align='pk',dur=.3,r=.15).rec(B+'hit_08.ogg',0,-4,.6*p,dur=.2,r=.12).sub(0,(-5,-3,0)[k-1],230*p,72*p,.2)   # ぽふっ・ドン
    m.rec(AIR2,0,-5,.8*p,align='pk',dur=.35,r=.25)
    base=WV.format((3,2,1)[k-1]) if A_ else (FLOW,WAT,WAT2)[k-1]
    fat=((0,420*p),(.18,190*p),(E,170*p),(D,420*p));top=((0,1300*p),(.12,(4600,3600,2700)[k-1]),(E,(3900,3200,2300)[k-1]),(D,1100*p))
    flow(m,base,0,D,0,.38,((0,1.0*p),(.14,1.75*p),(E,1.5*p),(D,.95*p)),fat,top,run,.16,.4,8)
    flow(m,WV.format(1) if A_ else WV.format(4),0,D,(-7,-3,0)[k-1],.4,((0,.8*p),(.2,1.25*p),(D,.7*p)),((0,130),),((0,500),(.2,900*p),(D,400)),((0,.2),(.2,1),(E,1),(D,0)),.2,.45,6)   # 太い下
    flow(m,AIR if A_ else WAT,.02,D-.02,(-8,-9,-11)[k-1],.12,((0,.7*p),(.15,1.0*p),(D,.6*p)),((0,1500),),((0,5500*p**.4),),((0,.3),(.1,1),(E,.7),(D-.02,0)),.2,.5,11)
    if k==1:grains(m,[W+'bubble_03.ogg',S+'plop_02.ogg',B+'hit_10.ogg'] if A_ else [W+'bubble_03.ogg',TN+'water-drop-02.wav','bubbles-pop/pop.ogg'],.05,E-.05,11,-8,(1.2,2.3),1,.07,2)            # 金: 軽くはじける
    if k==2:flow(m,WAT if A_ else W+'loop_water_01.ogg',.03,D-.03,-4 if A_ else -3,.55,((0,.55),(.2,.9),(D,.5)),((0,240),),((0,1500),(.2,2600),(D,900)),((0,.2),(.2,1),(E,.9),(D-.03,0)),.25,.5,6)   # 青: 厚く流れる
    if k==3:m.rec(B+'rock_falling_07.ogg',.06,-11,.45,dur=.4,r=.3).rec(S+'slam_03.ogg',0,-4,.62,dur=.3,r=.2);grains(m,DUST,.1,E-.1,8,-14,(.5,.9),1,.12,2)
    x=m.x;m.x=np.tanh(x/np.abs(x).max()*(1.4,1.6,2.0)[k-1]);m.verb(.3,.08).out(-2.5,(1.5,1.6,1.9)[k-1])
    # 当たる: 重い打撃 + 粒
    q=(1,.88,.74)[k-1];m=M(f'ray-hit-m{k}',.85+.2*k);m.click(0,-2,2000,10).sub(0,(0,1,1)[k-1],225*q,(62,54,46)[k-1],(.28,.36,.46)[k-1]).rec(B+'hit_08.ogg',0,-1,.72*q).rec(B+'hit_01.ogg',0,0,.75*q).rec(TH+'07.wav',0,-3,.95*q).rec(B+'hit_06.ogg',0,(-6,-3,0)[k-1],.7*q)
    if A_:m.rec(AIR2,0,-6,.7*q,align='pk',dur=.5,r=.4).rec(S2+'stones_02.ogg',.01,-7,.8*q).rec(ST+'gravel.ogg',.02,-6,.9*q)
    else:m.rec(W+('splash_14.ogg','splash_12.ogg','splash_02.ogg')[k-1],0,-1,(1.05,.85,.62)[k-1]).rec(W+'splash_03.ogg',.005,-5,.9*q)
    grains(m,P if A_ else SPL+DROP,.03,.32+.08*k,(9,13,17)[k-1],-9,(.8*q,1.7*q),1.5,.12);m.verb((.35,.45,.6)[k-1],.13).out(-1.5,1.8)
for i in(1,2,3):                   # 続けて当たる: 毎回ちがう粒で
    p=(1,1.1,.94)[i-1];m=M(f'ray-tick-{i}',.32);m.click(0,-6,2400,7).rec(B+('hit_08.ogg','hit_06.ogg','hit_08.ogg')[i-1],0,-1,(.95,1.15,.85)[i-1],dur=.15,r=.08).rec(TH+('07.wav','10.wav','07.wav')[i-1],0,-3,1.1*p,dur=.12).sub(0,-3,235*p,92,.11)
    m.rec((S2+f'stones_0{i}.ogg') if A_ else SPL[i-1],0,-4 if A_ else -2,1.15*p,dur=.2,r=.14);grains(m,P,.02,.14,4,-9,(1,1.8),1.2,.08);m.out(-4,1.5)
m=M('ray-fade',.95);flow(m,WV.format(2) if A_ else FLOW,0,.6,-3,.5,((0,1.3),(.6,.6)),((0,350),),((0,3200),(.6,900)),((0,1),(.15,.5),(.6,0)),.2,.4,6);grains(m,SOFT+DUST[:2] if A_ else DROP,0,.7,15,-5,(.9,1.9),1.4,.13,9);m.verb(.5,.18).out(-9)
# とどめのはじけ: 空気が一気に押し出される + 重い打撃 → 筋が四方へ → 粒が降る
m=M('ray-burst',2.2);m.click(0,0,1500,18).rec(TH+'04.wav',0,0,.7).rec(S+'slam_03.ogg',0,0,.66,dur=.5,r=.3).rec(B+'hit_01.ogg',0,0,.55).rec(B+'hit_08.ogg',0,-1,.5).sub(0,1,240,46,.5).rec(AIR2,0,-3,.5,align='pk',dur=1,r=.8)
flow(m,WV.format(1) if A_ else WAT2,0,1.1,0,.42,((0,2.3),(.12,1.5),(1.1,.6)),((0,300),(.3,180),(1.1,300)),((0,6500),(.25,3200),(1.1,700)),((0,1),(.07,.9),(.3,.38),(1.1,0)),.2,.4,6)
if not A_:m.rec(W+'splash_07.ogg',0,-1,.62,dur=1.3,r=.7).rec(W+'splash_02.ogg',0,-1,.55)
for i,t in enumerate((.03,.07,.10,.145,.19,.24,.30)):m.rec('swishes-sound-pack/swish-9.wav' if i%2 else 'swishes-sound-pack/swish-3.wav',t+.03,-5-1.2*i,(1.5,1.1,1.75,.95,1.35,.8,1.15)[i],align='pk');flow(m,AIR,t,.3+.03*i,-9-i,.05+.1*i,((0,1.5-.1*i),(.3,.55)),((0,1400),(.3,500)),((0,6500),(.3,1600)),((0,0),(.012,1),(.3+.03*i,0)),.1,.3,8)
grains(m,DUST if A_ else SPL+DROP,.1,1.2,30,-6,(.6,1.6),1.5,.18,9);m.verb(.9,.18,5500).out(-1,2)
save_sources()
