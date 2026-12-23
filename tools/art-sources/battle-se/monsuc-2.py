# モンサクの技の音の作り直し(2026-12-23 社長「機械音的だからもっとエフェクトにあった音にしたい」→ モッチ砲は「A 風と息」)
#   python3 monsuc-2.py <opengameart のフォルダ> <出す先>。録音を主役に、技の名前と体に合う材料で。一定の高さで鳴り続ける合成の音は使わない
#   ga- 溜め(頭 = 溜めはじめ・0.45秒で息を止める) / g2- 放つ(頭 = 放つ時) / h2- 当たり(頭 = 当たり。1・2 を替える) / band-cloth 大技の帯(頭 = 帯の出はじめ)
from flowlib import *
TH='thwack-sounds/thwack-';WV='beach-ocean-waves/wave_0{}_cc0-18363__jasinski__alkaibeach.ogg';TN='fantasy-sound-effects-tinysized-sfx/';FW='fantasy-weapons-and-apparel-sfx-library/';ST='different-steps-on-wood-stone-leaves-gravel-and-mud/'
AIR=S2+'air_01.ogg';AIR2=S2+'air_02.ogg';CL='rpg-sound-pack/cloth-heavy.wav';CL2='rpg-sound-pack/cloth.wav';STM='steam-release-sounds/steam_hisses_-_Marker_#{}.ogg';HB='heartbeat-sounds/heartbeat_slow_0.ogg'
FEA=[FW+'arrow-feathers-02.wav',FW+'arrow-feathers-03.wav',TN+'arrow-feathers-01.wav'];PAP=[S+f'paper_0{i}.ogg' for i in(1,2,3,4)];PEB=[B+'rock_falling_04.ogg',B+'rock_falling_08.ogg',S2+'stones_01.ogg',S2+'stones_03.ogg',B+'rock_falling_06.ogg']
WOOD=['100-cc0-metal-and-wood-sfx/wood_hit_02.ogg',B+'wood_falling_02.ogg',B+'wood_hit_01.ogg'];GL=[B+'glass_falling_01.ogg',B+'glass_falling_04.ogg',B+'glass_hit_02.ogg']
def flap(m,t,db,p=1):   # 羽ばたき1回: 布の重さ + 羽 + 押された空気
    m.rec(CL,t,db,.75*p,align='pk',dur=.3,r=.18).rec(FEA[int(RNG.integers(3))],t,db-5,.7*p,align='pk',dur=.25,r=.15);return flow(m,AIR,max(0,t-.06),.24,db-4,.2*RNG.random(),((0,.5*p),(.06,.8*p),(.24,.35*p)),((0,180),),((0,900),(.06,2600),(.24,600)),((0,0),(.06,1),(.24,0)),.1,.2)
def body(m,p,db=0):     # どの当たりにも入れる、体に当たる芯
    return m.click(0,db-5).rec(B+'hit_08.ogg',0,db-1,.75*p).rec(B+'hit_01.ogg',0,db-3,.8*p).sub(0,db-1,220*p,68*p,.28)
def two(name,sec,f):
    for i,p in((1,1),(2,.93)):m=M(f'{name}-{i}',sec);f(m,p)
# ---- 溜め ----
m=M('ga-wing',.48)      # 天使: 羽をひろげて、大きく2回あおぐ
flap(m,.1,-6,1.1);flap(m,.33,-1,.9);flow(m,WV.format(3),0,.45,-7,.3,((0,1.2),(.45,2)),((0,400),),((0,1200),(.45,4200)),((0,.1),(.45,1)),.15,.3);grains(m,FEA+PAP[:2],.05,.36,7,-14,(1.1,1.9),1,.08);m.gate(.45,30).out(-8)
m=M('ga-small',.48)     # 小さい子: すっと息を吸って、足もとの草がそよぐ
flow(m,AIR,0,.44,-2,.08,((0,.8),(.44,1.7)),((0,700),(.44,1700)),((0,2200),(.44,7000)),((0,.05),(.3,.6),(.44,1)),.15,.35);m.rec(K+'breath.ogg',.05,-6,1.5,rev=True,dur=.38,r=.04);grains(m,[ST+'leaves01.ogg',ST+'leaves02.ogg']+PAP[:2],.05,.36,8,-9,(1.2,2.2),.7,.07);m.gate(.44,20).out(-10)
m=M('ga-stone',.48)     # 念・岩: 足もとの小石がふるえて浮く。空気が重くなる
flow(m,WV.format(1),0,.45,-1,.3,((0,.5),(.45,1.3)),((0,110),),((0,350),(.45,1100)),((0,.1),(.45,1)),.2,.4)
for i in range(22):u=(i+RNG.random())/22;m.rec(PEB[int(RNG.integers(5))],.43*u**.8,-14+10*u-3*RNG.random(),.8+.9*u+.3*RNG.random(),dur=.06,r=.04)
m.gate(.45,25).out(-9)
m=M('ga-slab',.48)      # 石の板: 重い板がずれて開く
flow(m,B+'rock_falling_01.ogg',0,.44,-1,.05,((0,.35),(.44,.7)),((0,140),),((0,1400),(.44,3000)),((0,.3),(.1,.8),(.44,1)),.2,.45,12);grains(m,PEB,.02,.4,8,-10,(.5,1),.8,.12);m.rec(B+'hit_06.ogg',.02,-8,.6,dur=.15);m.gate(.45,25).out(-8)
m=M('ga-ghost',.48)     # おばけ: ひゅう、と細い息。杖の木がかたかた鳴る
flow(m,'ghost-breath/ghostbreath.ogg',0,.45,-3,.3,((0,1.1),(.2,1.7),(.45,1.4)),((0,500),),((0,2500),(.45,5000)),((0,.1),(.45,1)),.3,.3,5);grains(m,WOOD,.02,.4,8,-7,(1.4,2.4),.7,.06);flow(m,AIR,0,.45,-8,.2,((0,.6),(.45,1.2)),((0,700),),((0,4500),),((0,0),(.45,1)));m.gate(.45,25).out(-9)
# ---- 放つ ----
for i,p in((1,1),(2,1.09)):   # 投げキッス: ちゅっ + ふうっと吹いて送る
    m=M(f'g2-kiss-{i}',.4);m.rec(W+'slime_12.ogg',0,-3,1.7*p,hp=900,dur=.07,r=.03).rec(K+'spit_03.ogg',.012,-6,2.0*p,hp=1200,dur=.07,r=.04).rec(S+'plop_02.ogg',.05,0,2.0*p,dur=.09,r=.05);flow(m,AIR,.08,.28,-7,.1,((0,1),(.28,.7)),((0,600),),((0,3500),(.28,1500)),((0,0),(.05,1),(.28,0)));m.rec(CL2,.1,-12,1.8,dur=.2);m.out(-7)
for i,p in((1,1),(2,.93)):    # 細い光線: 細く強い息が、しゅうっと一直線に。こげる粒
    m=M(f'g2-ray-{i}',.62);m.click(0,-5,2500,8).rec(AIR2,0,-2,1.3*p,align='pk',dur=.18,r=.12);flow(m,STM.format(2),0,.56,0,.1,((0,1.5*p),(.06,1.15*p),(.56,.85*p)),((0,900),(.1,1500),(.56,900)),((0,8000),(.56,4200)),((0,1),(.08,.75),(.42,.7),(.56,0)),.12,.4,13);flow(m,WV.format(3),0,.56,-5,.4,((0,1.8*p),(.56,1.1*p)),((0,350),),((0,1500),),((0,.4),(.12,1),(.56,0)),.2,.4);grains(m,PAP+[ST+'leaves02.ogg'],.12,.4,10,-13,(1.6,2.8),1,.04);m.out(-5)
m=M('g2-wand',.45);m.rec('swishes-sound-pack/swish-9.wav',.05,-2,1.2,align='pk').rec(TN+'arrow-feathers-01.wav',.05,-4,1.2,align='pk');flow(m,AIR,.02,.38,-4,.15,((0,1.3),(.12,1.8),(.38,.8)),((0,900),),((0,7000),(.38,2500)),((0,.2),(.06,1),(.38,0)));grains(m,WOOD[:2]+PAP,.03,.3,9,-9,(1.6,2.8),1.3,.05);m.out(-6)
# ---- 当たり ----
def bless(m,p):         # 祈り: 上から大きな羽と空気が、ふわりと、でも重く降りる → 羽が舞う
    m.sub(0,1,150*p,58,.42).rec(CL,0,0,.5*p,align='pk',dur=.6,r=.35).rec(B+'hit_08.ogg',0,-2,.55*p).rec(B+'hit_06.ogg',0,-6,.6*p)
    flow(m,WV.format(2),0,1.15,-1,.42,((0,1.7*p),(.2,1.2*p),(1.15,.6*p)),((0,220),),((0,4800),(.3,2600),(1.15,700)),((0,1),(.12,.8),(.45,.35),(1.15,0)),.2,.35,5);flap(m,.24,-7,.8*p);flap(m,.5,-11,.85*p);grains(m,FEA+PAP,.08,.95,17,-9,(.9,1.9),1.2,.12,8);m.verb(.9,.22).out(-2,1.7)
two('h2-bless',1.35,bless)
def kiss(m,p):          # ハート: ぽよんと当たって、どきっ、と鳴る → 花びらのような紙が散る
    m.click(0,-7).rec(S+'plop_01.ogg',0,0,.95*p).rec(CL,0,-2,.95*p,align='pk',dur=.25).rec(W+'slime_16.ogg',0,-4,1.0*p,dur=.2).sub(0,-2,230*p,86,.2).rec(B+'hit_08.ogg',0,-3,.9*p)
    m.rec(B+'hit_08.ogg',.17,-5,.55*p,lp=900).sub(.17,-5,130,62,.16).rec(B+'hit_08.ogg',.33,-10,.5*p,lp=700).sub(.33,-10,115,58,.16)
    grains(m,PAP+FEA[:1],.03,.55,14,-10,(1.4,2.5),1.3,.07,7);m.verb(.4,.13).out(-2,1.6)
two('h2-kiss',.9,kiss)
def lift(m,p):          # 念: 浮いた岩がまとめてぶつかる → くずれて落ちる
    body(m,.85*p,0).rec(B+'rock_breaking_01.ogg',0,-1,.75*p).rec(B+'hit_06.ogg',0,-1,.6*p).rec(AIR2,0,-6,.6*p,align='pk',dur=.5,r=.4);flow(m,WV.format(1),0,.6,-6,.4,((0,1.1*p),(.6,.5)),((0,120),),((0,1600),(.6,400)),((0,1),(.2,.5),(.6,0)))
    for t,g,r in((.075,-5,1.0),(.15,-8,1.2)):m.rec(B+'rock_breaking_03.ogg',t,g,r*p,dur=.25,r=.15).sub(t,g,190*p,75,.13)
    grains(m,PEB,.12,.7,15,-8,(.6,1.4),1.3,.16,8);m.verb(.6,.17).out(-1.5,1.8)
two('h2-lift',1.2,lift)
def ray(m,p):           # 細い光線の当たり: 一点に強い息が当たって、じゅっとはね返る
    body(m,1.1*p,-1).rec(TH+'07.wav',0,-3,1.2*p).rec(AIR2,0,-2,1.0*p,align='pk',dur=.4,r=.3);flow(m,STM.format(4),0,.6,-4,.15,((0,1.3*p),(.6,.7*p)),((0,800),),((0,6500),(.6,2200)),((0,1),(.15,.5),(.6,0)),.15,.45,12);grains(m,PEB[:2]+PAP,.02,.45,13,-9,(1.1,2.2),1.3,.07,8);m.verb(.4,.13).out(-1.5,1.7)
two('h2-ray',.95,ray)
def wand(m,p):          # 杖: ぽんっとはじけて、紙ふぶきと木のおもちゃが散る
    m.click(0,-3).rec(S+'plop_01.ogg',0,0,1.25*p).rec(B+'wood_hit_03.ogg',0,-1,1.1*p).rec(AIR2,0,-5,1.2*p,align='pk',dur=.3,r=.2).rec(B+'hit_08.ogg',0,-2,1.0*p).sub(0,-2,250*p,88,.2);grains(m,PAP,.02,.6,15,-7,(1.2,2.4),1.3,.09,8);grains(m,WOOD,.07,.5,8,-8,(1.2,2.2),1.2,.09,7);grains(m,GL,.1,.5,4,-15,(.8,1.3),1,.09,6);m.verb(.45,.15).out(-2,1.6)
two('h2-wand',1.0,wand)
def veil(m,p):          # 幕: 大きな布がばさっと包んで、ばんっとはね返す → ゆらゆら揺れる
    body(m,.85*p,-1).rec(CL,0,1,.6*p,align='pk',dur=.6,r=.35).rec(CL2,.0,-2,.75*p,align='pk').rec('50-rpg-sound-effects/cloth4.ogg',.0,-3,.8*p,align='pk').rec(AIR2,0,-4,.55*p,align='pk',dur=.7,r=.5)
    flow(m,WV.format(4),0,.95,-4,.3,((0,1.6*p),(.3,1.0*p),(.95,.6*p)),((0,200),),((0,3600),(.95,700)),((0,1),(.15,.6),(.3,.75),(.5,.3),(.95,0)),.3,.4,5)
    for t,g in((.2,-7),(.38,-10),(.58,-14)):m.rec(CL,t,g,.8*p,align='pk',dur=.24,r=.14)
    m.verb(.6,.17).out(-2,1.7)
two('h2-veil',1.2,veil)
# ---- 大技の帯の別の案: 大きな旗がばさっと開いて、どんと止まる。あとは風だけ残して、溜めの音の場所をあける ----
m=M('band-cloth',1.75);flow(m,WV.format(2),0,1.5,-3,.3,((0,1.4),(.13,2.1),(.5,1.3),(1.5,1.1)),((0,250),),((0,2500),(.13,5200),(.5,2200),(1.5,1500)),((0,.1),(.12,1),(.3,.4),(.7,.26),(1.3,.2),(1.5,0)),.18,.4,7);m.rec(CL,.1,-1,.8,align='pk',dur=.4,r=.2).rec(CL2,.07,-4,.9,align='pk').rec('swishes-sound-pack/swish-9.wav',.09,-4,.75,align='pk')
m.click(.13,-5,1500,14).rec(B+'hit_06.ogg',.13,0,.58).rec(B+'hit_01.ogg',.13,-2,.55).rec(B+'wood_hit_03.ogg',.13,-1,.6).sub(.13,1,170,52,.5).rec(S+'slam_03.ogg',.13,-3,.7,dur=.4,r=.3)
for t,g in((.3,-8),(.5,-11),(.74,-13),(1.0,-15)):m.rec(CL,t,g,.95,align='pk',dur=.2,r=.12)
m.verb(.8,.2).out(-2,1.7)
# ==== 広げた分(12/23 社長「この方向で広げる」)。上の見本6技と帯の音が変わらないよう、必ずこの後ろに足す ====
FIRE='fireplace-sound-loop/fire.ogg';PG=['50-rpg-sound-effects/bookFlip1.ogg','50-rpg-sound-effects/bookFlip2.ogg','50-rpg-sound-effects/bookFlip3.ogg',TN+'book-page-02.wav'];LEA=[ST+'leaves01.ogg',ST+'leaves02.ogg'];LEATHER=FW+'quiver-leather-squeeze-0{}.wav';EAT=[K+'eat_01.ogg',K+'eat_03.ogg','rpg-sound-pack/bite-small2.wav'];SNARE='an-interesting-snare-drum-sound/best_snare.wav';COINS=['50-rpg-sound-effects/handleCoins2.ogg',R+'item_coins_01.ogg',R+'item_coins_03.ogg'];THU=S2+'thunder_01.ogg';GHO='ghost-breath/ghostbreath.ogg';CRK=['100-cc0-metal-and-wood-sfx/wood_cracking_0%d.ogg'%i for i in(1,2,3)]
def gust(m,t,dur,db,p=1,top=3800,wv=2,low=220):   # ひと吹きの風: 立ち上がって、散る
    return flow(m,WV.format(wv),t,dur,db,.42,((0,1.6*p),(dur*.3,1.15*p),(dur,.6*p)),((0,low),),((0,top),(dur*.35,top*.55),(dur,700)),((0,1),(dur*.12,.8),(dur*.45,.35),(dur,0)),.2,.35,5)
def puff(m,t,db,p=1):return m.rec(AIR2,t,db,p,align='pk',dur=.45,r=.32)
def beat(m,t,db,p=1):   # どきっ(2つで1回)
    m.rec(B+'hit_08.ogg',t,db,.55*p,lp=900).sub(t,db,130*p,62*p,.16);return m.rec(B+'hit_08.ogg',t+.15,db-4,.5*p,lp=700).sub(t+.15,db-4,115*p,58*p,.15)
def cloth(m,t,db,p=.8):return m.rec(CL,t,db,p,align='pk',dur=.45,r=.28).rec(CL2,t,db-3,p*1.15,align='pk')
def one(name,sec,f,peak=-2,dr=1.6,verb=.45,wet=.15):m=M(name,sec);f(m);m.verb(verb,wet).out(peak,dr)
def gather(name,f,peak=-9,g=.45):m=M(name,.48);f(m);m.gate(g,25).out(peak)
def rise(m,db,f0=250,f1=1200,t0=1200,t1=4500,wv=3,r0=1,r1=2):return flow(m,WV.format(wv),0,.45,db,.3,((0,r0),(.45,r1)),((0,f0),(.45,f1)),((0,t0),(.45,t1)),((0,.06),(.28,.45),(.45,1)),.18,.35,6)
# ---- 溜め: 体と技の種類ごと ----
def f(m):rise(m,-1,120,350,700,3800,1,.6,1.5);cloth(m,.12,-8,.6);cloth(m,.34,-5,.75);grains(m,PEB,.05,.38,9,-15,(.7,1.5),.6,.08)
gather('ga-big',f)            # 大きな光: まわりの空気をまるごと吸いこむ
def f(m):rise(m,-5,500,1500,2200,6500);m.rec(PG[0],.0,-3,1.1,dur=.42,r=.05);grains(m,PG,.05,.36,6,-5,(1.1,1.9),.7,.1)
gather('ga-book',f)           # 魔法の本: ページが風でめくれる
def f(m):flow(m,THU,0,.45,0,.02,((0,.7),(.45,1.1)),((0,90),),((0,500),(.45,1800)),((0,.2),(.25,.6),(.45,1)),.15,.4,8);rise(m,-9,700,1500,2000,5500)
gather('ga-cloud',f)          # 稲妻の前: 遠い雲がごろごろ鳴る(名前が稲妻の技だけ)
def f(m):flow(m,FIRE,0,.45,0,.2,((0,.9),(.45,1.5)),((0,220),),((0,3000),(.45,7000)),((0,.3),(.45,1)),.15,.4,9);rise(m,-5,200,600,900,2600,2)
gather('ga-ember',f)          # 炎の技: 息を吹きこんで、火がぱちぱち起きる(名前が火の技だけ)
def f(m):
    for i in range(9):u=(i+RNG.random()*.5)/9;m.rec(FEA[int(RNG.integers(3))],.42*u,-9+7*u,.9+.5*u,dur=.12,r=.08)
    flow(m,FIRE,0,.45,-6,.5,((0,.8),(.45,1.2)),((0,300),),((0,4500),),((0,.2),(.45,1)));rise(m,-7,250,700,1200,3000)
gather('ga-tails',f)          # 九本の尾: 毛の束が1本ずつひろがる
def f(m):flow(m,E_+'crackleelectricityloop.wav',0,.45,-3,.1,((0,.8),(.45,1.4)),((0,900),),((0,7000),),((0,.1),(.45,1)),.3,.8,16);rise(m,-3,250,900,1300,4000)
gather('ga-static',f)         # 電気の技: 毛が逆立って、ぱちっ
def f(m):m.rec(LEATHER.format(2),.0,-2,.85,dur=.42,r=.06).rec(K+'breath.ogg',.06,-4,.8,rev=True,dur=.38,r=.04);cloth(m,.1,-8,.8);rise(m,-8,150,400,700,2200,1,.6,1.2)
gather('ga-body',f)           # 体をしぼる: 息を吸って、腰を落とす
def f(m):beat(m,.02,-3,.9);m.rec(HB,.02,-6,1.4,dur=.4);flow(m,GHO,0,.45,-6,.5,((0,.7),(.45,1)),((0,250),),((0,1800),(.45,3000)),((0,.2),(.45,1)),.2,.3)
gather('ga-eye',f)            # 目: まわりが静かになって、心音だけが近づく
def f(m):
    for t,g in((.0,-6),(.13,-5),(.25,-3),(.36,-1)):m.rec(B+'hit_08.ogg',t,g,.62,lp=1100,dur=.12).sub(t,g-2,140,68,.1)
    cloth(m,.3,-9,1.1);flow(m,AIR,0,.45,-10,.1,((0,.8),(.45,1.4)),((0,700),),((0,4500),),((0,0),(.45,1)))
gather('ga-heart',f)          # 好き: 胸がとくとく速くなる
def f(m):cloth(m,.08,-3,.55);cloth(m,.3,-1,.65);rise(m,-4,250,700,1200,3000,2,.7,1.4);grains(m,FEA,.05,.36,7,-10,(1,1.7),.8,.09)
gather('ga-dream',f)          # 夢: 大きなまくらがふくらむ
def f(m):rise(m,-5,500,1300,2500,6500);grains(m,LEA,.0,.43,16,-3,(.8,1.6),.6,.12);m.rec(CRK[0],.2,-9,1.1)
gather('ga-leaf',f)           # 木や葉の子: 枝葉がざわざわ集まる
def f(m):
    for i,t in enumerate((0,.11,.2,.28,.35,.4)):m.rec(WOOD[i%2],t,-7+i,1.5+.12*i,dur=.06).rec(PAP[i%4],t,-8+i,1.6,dur=.06)
    rise(m,-7,700,1700,2500,6500)
gather('ga-baton',f)          # 指揮棒・ステッキ: こつこつ合図して、すっと振り上げる
def march(dark):
    def f(m):
        for i in range(4):t=.11*i;m.rec(B+'hit_08.ogg',t,-4+i*.7,.7 if dark else 1.05,dur=.1).rec(SNARE,t+.055,-10+i,.8 if dark else 1.25,dur=.09).rec(ST+'gravel.ogg',t,-9,1.3,dur=.08)
        rise(m,-9,300,900,1500,4500)
    return f
gather('ga-march',march(0),-8);gather('ga-march-d',march(1),-8)   # 行進: 小さな足音と小太鼓が近づく
def f(m):flow(m,AIR,0,.45,-3,.1,((0,.7),(.45,1.6)),((0,900),(.45,2200)),((0,2500),(.45,7500)),((0,.05),(.45,1)));flap(m,.14,-6,1.2);flap(m,.33,-3,1.1);grains(m,GL,.1,.32,4,-17,(.8,1.2),.7,.07)
gather('ga-fairy',f)          # 妖精・双子の姫: 薄い羽をふるわせて、息を吸う
def f(m):
    for i,t in enumerate((0,.13,.24,.33,.4)):m.rec(B+'metal_hit_01.ogg',t,-6+i,.75+.05*(i%2),dur=.05,r=.04).rec(WOOD[0],t,-6+i,1.8,dur=.04)
    rise(m,-5,200,300,900,1200,1,1.3,.5)
gather('ga-clock',f)          # 時計: かちこちが詰まって、止まる
# ---- 放つ ----
def kissgo(name,p,wet,ts=(0,),low=0):
    m=M(name,.55)
    for i,t in enumerate(ts):
        q=p*(1+.12*i);m.rec(W+('slime_08.ogg' if wet else 'slime_12.ogg'),t,-3,1.5*q,hp=600 if low or wet else 900,dur=.09,r=.04).rec(K+'spit_03.ogg',t+.012,-6,1.8*q,hp=900,dur=.08,r=.05).rec(S+'plop_02.ogg',t+.05,0,1.7*q,dur=.1,r=.06)
        flow(m,AIR if not low else WV.format(1),t+.07,.28,-6,.1,((0,1*p),(.28,.7*p)),((0,150 if low else 600),),((0,3200*p),(.28,1200)),((0,0),(.05,1),(.28,0)))
    m.out(-7)
kissgo('g2-kiss-big',.62,1);kissgo('g2-kiss-dual',1.12,0,(0,.14));kissgo('g2-kiss-low',.7,0,(0,),1);kissgo('g2-kiss-water',1.05,1)
def raygo(name,p,st,extra,lo=900,dur=.56):
    m=M(name,dur+.06);m.click(0,-5,2300,8);puff(m,0,-3,1.2*p);flow(m,STM.format(st),0,dur,0,.12,((0,1.4*p),(.06,1.1*p),(dur,.8*p)),((0,lo*p),(.1,lo*1.5*p),(dur,lo*p)),((0,7500*p**.5),(dur,3800*p**.5)),((0,1),(.08,.75),(dur*.75,.7),(dur,0)),.14,.45,13);gust(m,0,dur,-5,1.1*p,1700,3,300);extra(m);m.out(-5)
raygo('g2-ray-wide',1.12,1,lambda m:(flap(m,.1,-7,1.3),grains(m,GL+PAP,.1,.4,8,-14,(1,1.8),1,.05)))          # ルミナス: 明るく広い
raygo('g2-ray-holy',.8,3,lambda m:(flap(m,.05,-3,.8),flap(m,.27,-6,.9),grains(m,FEA,.1,.4,7,-10,(1,1.6),1,.09)),600)   # セイクリッド: 羽を広げて太く
raygo('g2-ray-soul',.85,5,lambda m:flow(m,GHO,0,.54,-1,.35,((0,1.7),(.2,1.3),(.54,1.8)),((0,350),),((0,3200),),((0,.5),(.1,1),(.54,0)),.35,.35,6),700)   # ソウル: 細い声のような息
raygo('g2-ray-leaf',1.0,4,lambda m:grains(m,LEA,.02,.48,18,-4,(1.1,2),1,.08),800)                          # グリーン: 葉がいっしょに走る
def trio(name,p,ts):
    m=M(name,.68)
    for i,t in enumerate(ts):
        q=p*(1,.84,1.2,.92,1.1,.78)[i%6];m.rec(B+'rock_hit_01.ogg',t,-3,.7*q).rec(B+'hit_08.ogg',t,-5,.8*q,dur=.12);puff(m,t,-7,1.2*q);d=.62-t;flow(m,STM.format(1+i%5),t,d,-3,.1+.1*i,((0,1.3*q),(d,.85*q)),((0,1000*q),),((0,6800*q),(d,3000*q)),((0,1),(.08,.7),(d*.8,.6),(d,0)),.14,.45,12)
    m.out(-5)
for n,p in(('x',1.12),('y',.98),('z',.84)):trio('g2-trio-'+n,p,(0,.05,.1))
trio('g2-trio-inf',.9,(0,.04,.08,.13,.19,.26))
one('g2-flip',.55,lambda m:(m.rec(TN+'coinflip-01.wav',0,-2,1,dur=.45,r=.2),puff(m,.02,-8,1.4),m.rec(CL2,.02,-8,1.5)),-7)
one('g2-gift',.5,lambda m:(m.rec(TN+'cover-paper-tear-01.wav',0,-3,1.5,dur=.3,r=.12).rec(CL2,.05,-4,1.3),puff(m,.08,-8,1.3)),-7)
one('g2-baton',.42,lambda m:(m.rec('swishes-sound-pack/swish-9.wav',.05,0,1.45,align='pk').rec(WOOD[0],0,-5,2,dur=.05),gust(m,.02,.36,-5,1.4,6500,3,900),grains(m,PAP,.05,.25,6,-9,(1.8,2.8),1.2,.04)),-6)
# ---- 当たり: 1技ずつ ----
def sukui(m):body(m,.6,1).sub(0,1,130,44,.6);cloth(m,0,0,.4);gust(m,0,1.5,-1,.65,2400,1,120);flap(m,.42,-8,.55);grains(m,FEA,.3,1,9,-13,(.7,1.2),1,.16);m.rec(B+'falling_04.ogg',.25,-14,.6)
one('t2-sukui',1.7,sukui,verb=1.1,wet=.24)          # 終焉に救いを: 大きな翼がゆっくり閉じる
def harai(m):
    body(m,.85,-1);puff(m,0,-1,.8)
    for t,p,g in((0,1.2,-1),(.2,.95,-4),(.42,1.35,-8)):gust(m,t,.42,g,p,5200,3,450);grains(m,LEA+[ST+'gravel.ogg'],t,.25,6,-8+g,(.8,1.6),1.2,.12)
one('t2-harai',1.15,harai)                         # 汚れを祓え: 大きなほうきのように、さっ、さっと掃く
def wa(m):
    body(m,.75,0);cloth(m,0,-1,.6)
    for i,t in enumerate((.02,.24,.42,.56,.67,.75)):flap(m,t,-3-2*i,.75+.1*i);gust(m,t,.24,-6-2*i,1+.12*i,2600+500*i)
one('t2-wa',1.2,wa,verb=.7,wet=.2)                 # 輪廻の環: 羽の風が輪をえがいて、だんだん速く回る
def chikai(m):m.sub(0,0,170,64,.35).rec(B+'hit_08.ogg',0,-2,.62);cloth(m,0,0,.7);gust(m,0,1,-5,.9,3000);grains(m,FEA+PAP[:2],.02,1.1,30,-6,(1,2),1.1,.1,7);beat(m,.3,-9,.9);beat(m,.75,-13,.85)
one('t2-chikai',1.4,chikai,verb=.8,wet=.2)         # 白き誓い: 白い羽がいっせいに舞い、胸の音が残る
def michi(m):
    body(m,.9,-1);puff(m,0,-3,1)
    for i,t in enumerate((.13,.26,.39,.52)):m.rec(B+'hit_06.ogg',t,-5-1.8*i,.7+.13*i,dur=.16).sub(t,-5-2*i,160+22*i,70+9*i,.13);puff(m,t,-8-2*i,.9+.15*i)
    gust(m,0,1,-5,1.1,4500)
one('t2-michi',1.2,michi)                          # 導け道標: 足もとの光が、前へ1つずつともっていく
def jihi(m):gust(m,0,.5,0,1.5,6000,4,600);body(m,.7,0);cloth(m,.0,-3,.8);m.rec(B+'hit_06.ogg',.2,-3,.5).sub(.2,-1,150,50,.45);cloth(m,.2,-2,.45);gust(m,.2,1,-4,.8,2200,1,150);grains(m,FEA,.25,.9,14,-9,(1,1.8),1,.12)
one('t2-jihi',1.4,jihi,verb=.9,wet=.22)            # 天の慈悲: 高い所から風が降り、あとから重さがふわりと着く
def mezame(m):m.click(0,-1);cloth(m,0,2,.5);cloth(m,.03,0,.7);m.rec(TH+'04.wav',0,-3,.7);body(m,.7,0);puff(m,0,0,.55);gust(m,.04,1.1,0,1.35,6500,2,250);flap(m,.3,-5,.65);flap(m,.55,-9,.7);grains(m,PEB+FEA,.08,.8,12,-11,(.8,1.5),1.2,.12)
one('t2-mezame',1.4,mezame,-1.5,1.8,.8,.2)         # 目醒め: 翼が一気にひらく、ばんっ
def bigkiss(m):m.click(0,-6).rec(S+'plop_01.ogg',0,0,.6).rec(W+'slime_04.ogg',0,-1,.75).rec(W+'slime_16.ogg',0,-2,.7).sub(0,0,200,60,.32).rec(B+'hit_01.ogg',0,-3,.7);cloth(m,0,-5,.7);m.rec(W+'slime_08.ogg',.12,-7,.8,dur=.3,r=.2);beat(m,.3,-7,.8);grains(m,[W+'slime_12.ogg',S+'plop_02.ogg'],.12,.6,7,-11,(.9,1.7),1.2,.09)
one('t2-kiss-big',1.05,bigkiss)                    # スエゾーのキッス: 大きな口でぶちゅっ
def dualkiss(m):
    for t,p,g in((0,1.05,0),(.14,1.2,-1)):m.click(t,-7).rec(S+'plop_01.ogg',t,g,p).rec(CL,t,g-3,p,align='pk',dur=.2).sub(t,g-2,235*p,90,.17).rec(B+'hit_08.ogg',t,g-3,.95*p,dur=.2)
    beat(m,.34,-7,1);grains(m,PAP+FEA[:1],.05,.65,18,-9,(1.4,2.5),1.3,.07,7)
one('t2-kiss-dual',1.0,dualkiss)                   # デュアルキッス: ふたりで、ちゅちゅっ
def eclkiss(m):body(m,.65,0).rec(S+'plop_01.ogg',0,-1,.55);cloth(m,0,-1,.45);gust(m,0,1,-2,.7,1700,1,110);flow(m,WV.format(3),.05,.55,-7,.4,((0,.8),(.55,1.6)),((0,300),),((0,1200),(.55,3200)),((0,.1),(.5,1),(.55,0)));beat(m,.42,-6,.75)
one('t2-kiss-ecl',1.25,eclkiss,verb=.8,wet=.22)    # エクリプスキッス: 影のマントが包んで、光を吸いこむ
def aqkiss(m):m.click(0,-6).rec(W+'splash_14.ogg',0,0,.85).rec(S+'plop_01.ogg',0,-1,1.05).rec(W+'bubble_03.ogg',0,-2,.8).sub(0,-1,235,76,.25).rec(B+'hit_08.ogg',0,-3,.85).rec(W+'splash_12.ogg',.03,-6,1.1);grains(m,[TN+'water-drop-02.wav',TN+'water-drop-03.wav',W+'bubble_03.ogg'],.1,.6,11,-8,(.9,1.8),1.2,.12);beat(m,.3,-10,1)
one('t2-kiss-aqua',1.05,aqkiss)                    # アクアキッス: 水の玉がぱしゃっ(名前が水の技)
def gift(m):m.click(0,-3).rec(TN+'cover-paper-tear-02.wav',0,-2,1.6,dur=.35,r=.2).rec(B+'wood_hit_03.ogg',0,-1,.95).rec(S+'plop_01.ogg',.02,0,1.1).rec(B+'hit_08.ogg',0,-2,.85).sub(0,-1,230,74,.25);puff(m,.02,-4,1);cloth(m,.05,-5,1.2);grains(m,PAP,.05,.7,20,-7,(1.2,2.4),1.3,.08,8);beat(m,.36,-9,1)
one('t2-gift',1.1,gift)                            # プレゼントキッス: 包みがやぶれて、ふたが飛ぶ
def dream(m):body(m,.7,-2);cloth(m,0,1,.5);cloth(m,.02,-1,.65);puff(m,0,-3,.6);gust(m,0,1,-5,.85,2600);grains(m,FEA,.03,1.1,26,-7,(.8,1.6),1.1,.13,7);[m.rec(S+'plop_02.ogg',t,-10-i,.8+.12*i,dur=.1) for i,t in enumerate((.2,.36,.55))]
one('t2-dream',1.35,dream,verb=.7,wet=.18)         # ドリームパワー: まくらがはじけて、羽が降る
def darkdream(m):body(m,.55,0).rec(B+'hit_06.ogg',0,-1,.5);cloth(m,0,0,.4);gust(m,0,1.2,-2,.7,1700,1,110);m.rec(CRK[1],.06,-6,.7).rec(CRK[2],.3,-10,.6);flow(m,GHO,.1,.9,-9,.4,((0,.9),(.9,.6)),((0,200),),((0,1600),),((0,0),(.2,1),(.9,0)),.3);cloth(m,.45,-9,.5)
one('t2-dream-d',1.5,darkdream,verb=.9,wet=.22)    # ダークパワー: 黒い大きな布がかぶさり、木がきしむ
def kyuai(m):body(m,.85,-2);cloth(m,0,0,.95);m.rec('50-rpg-sound-effects/cloth1.ogg',.02,-3,1.1);gust(m,0,.8,-6,1.1,3500);beat(m,.2,-4,.95);beat(m,.55,-8,.95);grains(m,PAP,.05,.8,14,-11,(1.3,2.2),1.1,.09)
one('t2-love-silk',1.2,kyuai)                      # 求愛: 絹の袖がひるがえって、胸が鳴る
def lovehit(m):body(m,.7,1).rec(B+'hit_06.ogg',0,-1,.6).rec(W+'slime_04.ogg',0,-3,.7);puff(m,0,-2,.65);beat(m,.19,-2,.65);beat(m,.52,-7,.6);gust(m,0,.7,-6,.8,2200,1,150);grains(m,PEB,.06,.5,8,-13,(.7,1.4),1.2,.1)
one('t2-love-hit',1.15,lovehit,-1.5,1.8)           # ラブインパクト: 重い体当たりのような、どくん
def melo(m):
    for i,t in enumerate((0,.12,.23,.33,.42)):m.rec(S+'plop_01.ogg',t,-1.6*i,.85+.13*i,dur=.16).rec(CL2,t,-4-1.5*i,1.2+.1*i,dur=.18).sub(t,-2-2*i,220+25*i,82+8*i,.14)
    body(m,.9,-2);grains(m,PAP,.08,.7,13,-10,(1.5,2.6),1.2,.07);beat(m,.55,-9,1.05)
one('t2-love-melo',1.1,melo)                       # メロメロハート: 小さなハートがぽよぽよ続けて当たる
def yuuwaku(m):
    body(m,.8,-3);cloth(m,0,-1,.6)
    for t,p,g in((0,.8,0),(.27,.95,-3),(.55,.75,-6)):gust(m,t,.42,g-1,p,2600,2,260);m.rec(FEA[1],t+.05,g-5,.6*p,align='pk',dur=.4,r=.25)
    m.rec(K+'breath.ogg',.32,-9,.9);beat(m,.7,-9,.8)
one('t2-love-tail',1.35,yuuwaku,verb=.7,wet=.18)   # ゆうわく: 長い尾がゆっくりなでていく
def arch(m):body(m,1,-1).rec(S+'plop_01.ogg',0,-1,1.2).rec(SNARE,0,-3,1);puff(m,0,-3,1);[m.rec(SNARE,t,-9-i,1.1+.05*i,dur=.14) for i,t in enumerate((.14,.21,.28,.42))];grains(m,PAP,.03,1,28,-6,(1.1,2.3),1.2,.09,7);gust(m,0,.8,-8,1.2,5000,3,500)
one('t2-parade-arch',1.35,arch)                    # マリーランドアーチ: 小太鼓と紙ふぶき
def sweet(m):
    body(m,1,-1);grains(m,EAT,.0,.6,9,-3,(1,1.6),1.2,.16,6);[m.rec(S+'plop_02.ogg',t,-4-i,1+.15*i,dur=.1).rec(B+'hit_08.ogg',t,-7-i,1.1,dur=.1) for i,t in enumerate((.1,.2,.3,.4))];grains(m,PAP,.1,.7,10,-11,(1.5,2.5),1.2,.06)
one('t2-parade-sweet',1.15,sweet)                  # スウィートパレード: おかしがさくさく、ぽんぽん
def night(m):body(m,.65,0).rec(SNARE,0,-3,.65);cloth(m,0,-2,.45);[m.rec(B+'hit_06.ogg',t,-4-2*i,.6,dur=.2).sub(t,-3-2*i,140,52,.16) for i,t in enumerate((.18,.36,.54))];grains(m,WOOD+CRK,.05,.9,13,-8,(.6,1.2),1.1,.13);gust(m,0,1,-6,.7,1700,1,120)
one('t2-parade-dark',1.35,night,verb=.8,wet=.2)    # 悪夢フィナーレ: 低い太鼓と、木のおもちゃがくずれる
def leafveil(m):body(m,.85,-1);cloth(m,0,0,.75);puff(m,0,-4,.8);grains(m,LEA,.0,.9,34,-3,(.7,1.6),1.3,.16,8);gust(m,0,.9,-3,1.1,5200,3,400);m.rec(CRK[2],.03,-7,.9);cloth(m,.36,-9,.9)
one('t2-veil-leaf',1.2,leafveil)                   # オーロラハック: 葉のカーテンがざあっと打ちつける
def darkveil(m):body(m,.6,0);cloth(m,0,1,.42);gust(m,0,1.1,-2,.7,1900,1,120);cloth(m,.27,-4,.5);cloth(m,.6,-9,.45);m.rec(LEATHER.format(3),.08,-9,.7);grains(m,PEB,.1,.6,6,-14,(.5,1),1,.14)
one('t2-veil-dark',1.45,darkveil,verb=.9,wet=.22)  # ダークオーロラ: 重い黒幕が落ちて、もう一度あおる
def tele(m):
    body(m,.8,-2)
    for i,t in enumerate((0,.17,.34,.51)):m.rec(B+'hit_08.ogg',t,-1-2.5*i,.5,lp=1000).sub(t,-2.5*i,125,56,.15);flow(m,WV.format(1),t,.17,-3-2.5*i,.3+.1*i,((0,1.3),(.17,.7)),((0,200),),((0,2200),(.17,600)),((0,1),(.17,0)))
    flow(m,GHO,.0,.85,-10,.6,((0,1),(.85,.7)),((0,300),),((0,2500),),((0,.2),(.3,1),(.85,0)),.3)
one('t2-telepathy',1.15,tele)                      # テレパシー: 頭の中を、どん、どん、と押される
def gaze(m):body(m,.75,-1);puff(m,0,-2,.6);m.rec(LEATHER.format(4),.03,-6,.7,dur=.7,r=.3);beat(m,.2,-3,.75);beat(m,.62,-8,.7);gust(m,0,.7,-6,.7,1700,1,140)
one('t2-gaze',1.15,gaze)                           # 我が瞳の真理を見よ: 体がきしっと固まって、心音だけ残る
def nine(m):
    body(m,.8,-1)
    for i in range(9):t=.062*i;m.rec(FEA[i%3],t,-3-.7*i,.75+.06*i,align='pk',dur=.16,r=.1).rec(B+'hit_08.ogg',t,-6-.7*i,.8+.05*i,dur=.07);flow(m,AIR,t,.12,-9-.6*i,.05*i,((0,1),(.12,.6)),((0,350),),((0,3500),),((0,0),(.02,1),(.12,0)))
    m.rec(B+'hit_01.ogg',.56,-3,.7).sub(.56,-2,190,60,.25);puff(m,.56,-6,.7)
one('t2-nine',1.15,nine)                           # 九重神眼: 九本の尾が続けて打つ
def triohit(name,p,ts):
    def f(m):
        for i,t in enumerate(ts):q=p*(1,.88,1.14,.95,1.08,.8)[i%6];g=-1.2*i;m.click(t,g-5).rec(B+'rock_breaking_03.ogg',t,g-2,.95*q,dur=.3,r=.2).rec(B+'hit_08.ogg',t,g-1,.85*q,dur=.25).sub(t,g-1,215*q,68*q,.2);puff(m,t,g-5,.95*q);flow(m,STM.format(1+i%5),t,.35,g-9,.2,((0,1.2*q),(.35,.7*q)),((0,800),),((0,6000),(.35,2000)),((0,1),(.35,0)))
        grains(m,PEB,.12,.5,9,-10,(.7*p,1.4*p),1.2,.12)
    one(name,1.05,f,-1.5,1.7)
for n,p in(('x',1.12),('y',.98),('z',.84)):triohit('t2-trio-'+n,p,(0,.05,.1))
triohit('t2-trio-inf',.9,(0,.04,.08,.13,.19,.26))   # トリオビーム: 三つの石の面から。X は軽く、Z は重く、∞ は続けて
def pink(m):m.click(0,-1).rec(S+'plop_01.ogg',0,1,.8).rec(TH+'04.wav',0,-3,.95);body(m,.9,0);cloth(m,0,-2,.8);puff(m,0,-1,.8);grains(m,PAP,.02,.9,26,-5,(1.2,2.5),1.3,.09,8);[m.rec(S+'plop_02.ogg',t,-6-i,1.1+.13*i,dur=.09) for i,t in enumerate((.13,.22,.33,.47))]
one('t2-pink',1.2,pink,-1.5,1.7)                   # ピンクバースト: 大きくぽんっ、リボンと紙が飛ぶ
def rayh(p,extra,wv=3):
    def f(m):body(m,p,-1).rec(TH+'07.wav',0,-3,1.1*p);puff(m,0,-2,.95*p);flow(m,STM.format(wv),0,.55,-5,.2,((0,1.2*p),(.55,.7*p)),((0,700*p),),((0,6000),(.55,2000)),((0,1),(.15,.5),(.55,0)),.15,.45,12);extra(m)
    return f
one('t2-ray-wide',1.05,rayh(1.05,lambda m:(cloth(m,0,-5,1.2),grains(m,GL,.05,.6,7,-13,(.8,1.4),1.1,.1),grains(m,PAP,.03,.6,9,-10,(1.3,2.4),1.2,.07))),-1.5)
one('t2-ray-holy',1.25,rayh(.78,lambda m:(cloth(m,0,-1,.55),flap(m,.25,-6,.75),grains(m,FEA,.05,.9,13,-9,(.9,1.7),1.1,.12))),-1.5)
one('t2-ray-soul',1.2,rayh(.88,lambda m:(flow(m,GHO,.03,.85,-3,.4,((0,1.5),(.85,.8)),((0,280),),((0,3000),(.85,1200)),((0,.7),(.15,1),(.85,0)),.35,.3,5),m.rec(B+'hit_06.ogg',0,-4,.6))),-1.5)
one('t2-ray-leaf',1.1,rayh(1,lambda m:(grains(m,LEA,.0,.75,20,-4,(.9,1.8),1.3,.11,8),m.rec(CRK[0],.02,-5,1))),-1.5)
def coin(m):body(m,.75,0).rec(B+'hit_06.ogg',0,-1,.65).rec(R+'chain_02.ogg',0,-7,.7,dur=.25);puff(m,.0,-6,.7);grains(m,COINS,.05,.75,9,-7,(.75,1.3),1.3,.16,7);grains(m,PEB,.03,.4,7,-10,(.7,1.3),1.2,.1)
one('t2-coin',1.15,coin,-1.5,1.7)                  # 運命のコイン: 大きなコインがどすん、小銭が散る
def baton(name,p,extra):one(name,1.05,lambda m:(m.click(0,-3).rec(B+'wood_hit_03.ogg',0,-1,1.15*p).rec(S+'plop_01.ogg',0,-1,1.15*p),body(m,.95*p,-2),puff(m,0,-4,1.1*p),extra(m)))
baton('t2-baton',1.05,lambda m:(grains(m,PAP,.02,.7,18,-6,(1.3,2.5),1.3,.08,8),[m.rec(SNARE,t,-8-2*i,1.2,dur=.12) for i,t in enumerate((.13,.26))]))      # メロディタクト: 合図でぽんっ、小太鼓2つ
baton('t2-baton-l',1.2,lambda m:(grains(m,PAP,.02,.5,13,-7,(1.7,2.9),1.3,.06,8),gust(m,0,.5,-6,1.4,6500,3,800)))                                  # …ライト: 軽く明るい
baton('t2-baton-d',.75,lambda m:(cloth(m,0,-2,.55),grains(m,WOOD+CRK,.05,.7,10,-7,(.7,1.4),1.2,.12),gust(m,0,.8,-6,.75,1900,1,140)))                   # ブラックノート: 低く、黒い布と木
save_sources()
