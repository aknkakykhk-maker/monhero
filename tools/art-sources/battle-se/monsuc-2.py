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
save_sources()
