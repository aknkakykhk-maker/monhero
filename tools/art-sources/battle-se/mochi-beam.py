# モッチ砲3つ(m1 金・m2 青・m3 赤)= 口からの太い光線。python3 mochi-beam.py <opengameart のフォルダ> <出す先>
#   もち・水・爆発・火・雷・氷・魔法に聞こえる材料は使わない。時刻は docs/progress/monsuc-bout-20261222/sound-times.json(枝 claude/monsuc-boutfx-20261223)
#   cannon-charge-mN 溜め(頭 = 溜めはじめ・終わり = 放つ) / cannon-fire-mN 光線(頭 = 放つ。0.09 が当たり) / ray-hit-mN 体を押す当たり(頭 = 当たり)
#   ray-tick-{1,2,3} 続けて当たる1発ずつ / ray-fade 光が消える(頭 = 光線の終わり) / ray-burst とどめの光のはじけ
from selib import *
TH='thwack-sounds/thwack-'
def swell(f0,f1,n,k=6,det=.004):   # 高さが上がる厚い音。倍音は k 本
    u=np.linspace(0,1,n);f=f0*(f1/f0)**(u**1.7);x=np.zeros(n)
    for d in(-det,0,det):
        q=2*np.pi*np.cumsum(f*(1+d))/SR;x+=sum(np.sin(q*h+h*d*900)/h**1.15 for h in range(1,k+1))
    return x/np.abs(x).max()
def streak(m,t,db,f0,f1,dur):      # 光の筋が飛んで遠ざかる: 高さが落ちながら細くなる風と、細い音
    n=int(dur*SR);u=np.arange(n)/SR;e=np.minimum(1,u/.006)*np.exp(-u/(dur*.28));w=RNG.normal(size=n)
    a=filt(w,f0*.75,f0*1.5);b=filt(w,f1*.7,f1*1.5);c=np.clip(u/dur*1.6,0,1);x=(a/a.std()*(1-c)+b/b.std()*c)*.22
    q=2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-u/(dur*.35)))/SR;return m.add(fade((x+.32*np.sin(q))*e,.001,.03),t,db)
#        溜め  当たり続ける 高さ  光線の上の端
SPEC={1:(.64,.43,1.0,4600),2:(1.08,.52,.84,4000),3:(1.19,.62,.667,3500)}
for k,(G,S_,p,top) in SPEC.items():
    # 溜め: まわりの光の線が口へ集まる。だんだん速く・高く → 放つ直前に息を止める
    m=M(f'cannon-charge-m{k}',G+.03);n=int(G*SR);u=np.linspace(0,1,n)
    m.add(filt(swell(98*p,294*p,n,7),120,2600)*(.12+.88*u**1.5)*(1+.18*np.sin(2*np.pi*np.cumsum(5+13*u)/SR)),0,-3)
    m.add(filt(swell(392*p,1176*p,n,3,.003),300,5000)*u**2.6,0,-9)
    N=(5,8,9)[k-1]
    for i in range(N):
        t=G*(1-(1-(i+.8)/N)**1.45)-.02;m.whoosh(max(.05,t),min(.13,max(.05,t)),.02,-13+8*i/N,700+90*i,2300+230*i)
        m.sub(max(0,t-.02),-15+7*i/N,(150+14*i)*p,85*p,.08)
    m.gate(G-(.045,.06,.075)[k-1],16).out(-6)
    # 光線: 太い芯(低い和音)+ まわりを流れる光(高い風)。終わりの 0.15 秒前から細くなり、終わりの時刻で消える
    D=.09+S_+.01;E=D-.16;m=M(f'cannon-fire-m{k}',D+.12);n=int(D*SR);u=np.arange(n)/SR;x=np.zeros(n)
    for f,g in((98,1),(98.9 if k<3 else 98.7,1),(147,.55 if k<3 else .9),(196,.9),(294,.6),(392,.55),(588,.3)):
        q=2*np.pi*np.cumsum(f*p*(1+.22*np.exp(-u/.035)-.10*np.clip((u-E)/.16,0,1)))/SR;x+=g*sum(np.sin(q*h+f)/h**1.15 for h in range(1,9))
    x=np.tanh(filt(x/np.abs(x).max(),130,top)*(2.0,2.4,3.0)[k-1])
    w=RNG.normal(size=n);air=filt(w,1100,5200);air/=np.abs(air).max()
    if k==1:mod=.86+.14*np.sin(2*np.pi*17*u);am=mod
    elif k==2:                     # 青: 光がらせんに巻く = 明るさがぐるぐる回る
        r=.5+.5*np.sin(2*np.pi*7.7*u);a=filt(w,700,1700);b=filt(w,2300,5600);air=(a/a.std()*(1-r)+b/b.std()*r)*.3;mod=.8+.2*r;am=np.ones(n)
    else:mod=.78+.22*np.sin(2*np.pi*11.5*u)*np.cos(2*np.pi*3.1*u);am=.85+.15*np.sin(2*np.pi*23*u)
    env=np.minimum(1,u/.004)*(1+.35*np.exp(-u/.07))*np.where(u<E,1,np.clip(1-(u-E)/.16,0,1)**1.6)
    m.add((x*mod+(.34,.42,.36)[k-1]*air*am)*env,0,-3)
    m.click(0,-3,1600,14).sub(0,-1,320*p,84*p,.26).rec(S2+'air_03.ogg',0,-6,(1.1,.95,.8)[k-1],hp=300,dur=.4,r=.25).rec('swishes-sound-pack/swish-9.wav',.02,-6,(1,.85,.7)[k-1],align='pk').rec(S+'slam_03.ogg',0,-6,(1.15,1,.82)[k-1],dur=.22,r=.14)
    m.verb(.35,.1).out(-2.5,(1.7,1.8,2.6)[k-1])
    # 当たり: 光の太さで体が押される。段が上がるほど低く・長い
    q=(1,.88,.76)[k-1];m=M(f'ray-hit-m{k}',.75+.2*k);m.click(0,-1,2200,10).sub(0,(0,1,1)[k-1],225*q,(62,54,47)[k-1],(.34,.44,.58)[k-1]).rec(B+'hit_08.ogg',0,-1,.72*q).rec(B+'hit_01.ogg',0,-1,.75*q).rec(TH+'07.wav',0,-3,.95*q).rec(B+'hit_06.ogg',0,(-6,-3,-1)[k-1],.7*q)
    m.tone(0,[f*p for f in(588,882,1176)],.4,-9,.002,.11,saw=3).whoosh(.02,.02,.28,-7,600,2700)
    m.verb((.45,.6,.8)[k-1],.17).out(-1.5,1.8)
for i in(1,2,3):                   # 押し続ける1発ずつ。少しずつ高く詰まる
    p=1+.07*(i-1);m=M(f'ray-tick-{i}',.3);m.click(0,-3,2400,7).rec(B+'hit_08.ogg',0,0,.95*p,dur=.14).rec(TH+'07.wav',0,-3,1.1*p,dur=.12).sub(0,-2,235*p,92,.12).tone(0,[784*p,1176*p],.14,-10,.002,.04,saw=2);m.out(-4,1.5)
m=M('ray-fade',.7);m.whoosh(.03,.03,.5,0,420,2100).tone(0,[392,588,784],.6,-6,.012,.15,.004,2,g=-.18);m.verb(.6,.25).out(-9)
# とどめ: 白く光って大きくはじける → 筋が四方へ飛ぶ。火の玉が爆ぜる音(長い低いごう音・ぱちぱち)にしない
m=M('ray-burst',2.1);m.click(0,3,1700,18).rec(TH+'04.wav',0,1,.75).rec(S+'slam_03.ogg',0,0,.7,dur=.5,r=.3).rec(B+'hit_01.ogg',0,0,.55).rec(B+'hit_08.ogg',0,-1,.5).sub(0,1,240,46,.62)
n=int(.9*SR);u=np.arange(n)/SR;x=np.zeros(n)
for f in(196,293.7,392,587.3,784,1174.7):
    for d in(-.005,.004):
        q=2*np.pi*np.cumsum(f*(1+d)*(1+.5*np.exp(-u/.03)))/SR;x+=sum(np.sin(q*h+f)/h**1.1 for h in range(1,6))/(f/196)**.25
m.add(fade(filt(x/np.abs(x).max(),160,6500)*np.minimum(1,u/.003)*np.exp(-u/.2),.001,.05),0,-2)
m.whoosh(.02,.02,.5,-1,700,3600)
for i,t in enumerate((.03,.06,.085,.12,.15,.19,.24,.30)):streak(m,t,-3-1.1*i,(5200,4300,6000,3700,4900,3300,4300,2900)[i],(1300,900,1600,800,1200,700,1000,650)[i],.34+.035*i)
m.verb(1.1,.24,6500).out(-1,2)
save_sources()
