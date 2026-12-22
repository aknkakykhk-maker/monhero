# ビートクエストの当たりの音(技の種類ごと)と、強さで足す重み・撃破。python3 beatquest.py <opengameart のフォルダ> <出す先>
from selib import *
P=(1,.92)
for i,p in enumerate(P):
    n=i+1
    m=M(f'k-strike-{n}',.75);m.click(0,-3).rec('thwack-sounds/thwack-07.wav',0,-1,p).rec(B+'hit_01.ogg',0,0,.8*p).rec(B+'hit_06.ogg',0,-2,.9*p).sub(0,-1,220*p,68,.28).rec(B+'breaking_02.ogg',0,-7,p);m.verb(.45,.14).out(-1.5,1.7)
    m=M(f'k-slash-{n}',.75);m.click(0,-3,3500,8).rec(R+f'blade_0{n}.ogg',0,0,.85*p).whoosh(.02,.02,.1,-3,900,4200).rec(B+'hit_10.ogg',0,-2,.75*p).sub(0,-3,260*p,90,.2);m.verb(.5,.17).out(-1.5,1.6)
    m=M(f'k-claw-{n}',.7)
    for k in range(3):m.rec(R+f'blade_0{k+1}.ogg',.018*k,-2-2*k,(1.15-.1*k)*p,dur=.2).click(.018*k,-6-k,3000,6)   # 3本の爪は0.018秒ずつ(絵と同じ)
    m.rec(B+'hit_03.ogg',0,-1,.8*p).rec(B+'wood_breaking_03.ogg',.01,-6,1.1*p).sub(0,-3,240*p,80,.22);m.verb(.45,.15).out(-1.5,1.7)
    m=M(f'k-bite-{n}',.85);m.click(0,-1).rec(B+'wood_hit_03.ogg',0,-1,1.2*p).rec(B+'wood_breaking_03.ogg',.004,-3,.9*p).rec(B+'hit_01.ogg',0,1,.75*p).rec(B+'breaking_02.ogg',0,-3,.9*p).sub(0,-1,220*p,62,.35).rec(K+'eat_02.ogg',.02,-6,.7*p).rec(B+'rock_breaking_01.ogg',.03,-10,.9*p);m.verb(.5,.15).out(-1.5,1.9)
    m=M(f'k-beam-{n}',.8);m.click(0,-2).sub(0,-1,260*p,80,.3).rec('explosion-0/explosion.wav',0,-3,1.15*p,r=.3).rec(B+'hit_03.ogg',0,-3,.85*p).tone(0,[620*p,930*p,1240*p],.5,-7,.002,.14,saw=3);m.verb(.6,.2).out(-1.5,1.6)
    m=M(f'k-sound-{n}',.95);m.click(0,-5).tone(0,[392*p,587*p,784*p],.9,-1,.003,.24,.004,4).tone(.07,[784*p,1174*p],.7,-6,.003,.18).sub(0,-2,196*p,98,.3).rec(B+'hit_08.ogg',0,-5,.9*p);m.verb(.8,.28).out(-2,1.5)
    m=M(f'k-burst-{n}',.9);m.click(0,-3).sub(0,0,220*p,60,.36).rec('explosion-0/explosion.wav',0,-2,1.0*p,r=.3).rec(B+'hit_06.ogg',0,-1,.8*p).rec(B+'rock_falling_04.ogg',.06,-12,p);m.verb(.6,.2).out(-1.5,1.7)
    m=M(f'k-lick-{n}',.6);m.rec(W+'slime_05.ogg',0,-1,1.2*p).rec(W+'slime_16.ogg',0,-1,p).rec(W+'splash_14.ogg',.02,-6,1.1*p).sub(0,-5,280*p,120,.12);m.out(-3)
    m=M(f'k-spit-{n}',.95);m.click(0,-6).rec(W+'splash_02.ogg',0,0,.85*p,r=.2).rec(W+'splash_03.ogg',0,-2,.95*p).rec(W+'slime_04.ogg',0,-3,.85*p).rec(B+'hit_08.ogg',0,-3,.9*p).sub(0,-2,240*p,72,.28).rec(W+'splash_13.ogg',.11,-12,p);m.verb(.5,.16).out(-1.5,1.6)
# 強さで足す重み。2 = 強い / 3 = 見せ場
m=M('w-2',.9);m.sub(0,0,200,52,.5).rec(F+'cannon_04.ogg',0,-2,.9).rec(B+'rock_falling_03.ogg',.1,-12,.9);m.verb(.7,.2).out(-3,1.7)
m=M('w-3',1.5);m.click(0,-2).sub(0,0,205,44,.8).rec(F+'cannon_01.ogg',0,-1,.8).rec(S+'slam_03.ogg',0,-1,.7).rec(B+'metal_hit_04.ogg',0,-5,.7).rec(B+'rock_falling_03.ogg',.14,-11,.8);m.verb(1.1,.28).out(-2,1.9)
# 属性の音が無い風(ほかの属性は OK済みの音を使う)
for tag,sec,d in(('wind-h',.7,0),('wind-b',1.4,1)):
    m=M(tag,sec);m.whoosh(.02,.02,.3 if not d else .6,0,500,3000)
    for k in range(3 if not d else 6):m.whoosh(.09+.09*k,.05,.09,-5-1.5*k,450,2300-120*k)
    m.verb(.6,.25).out(-4)
# 敵の全体攻撃: 押し寄せる波(山が当たり)
m=M('foe-wave',.75);m.whoosh(.5,.48,.2,0,220,1900).rec(S2+'thunder_01.ogg',.05,-9,1.4,dur=.45,lp=600);m.out(-6)
# 撃破: 0.40秒で震えが速くなる → 0.07秒の静けさ → 砕ける(当たり + 0.47秒)
m=M('ko-shake',.45);L=.39;m.whoosh(L,L-.02,.02,-5,400,3800).tone(0,[392,587,784],L,-7,L*.9,9,.02,3,g=.9)
for k in range(8):m.sub(L*(1-(1-k/8)**1.4),-12+k,220+18*k,115,.06).rec(B+'hit_08.ogg',L*(1-(1-k/8)**1.4),-14+k,1+.06*k,dur=.05)
m.gate(.4,10).out(-5)
m=M('ko-shatter',2.0);m.click(0,0).sub(0,0,210,46,.85).rec('mechanical-explosion/mechanical_explosion.ogg',0,-1,.85).rec(B+'glass_breaking_06.ogg',.0,-6,.75).rec(B+'rock_breaking_01.ogg',0,-3,.8).rec(F+'cannon_01.ogg',0,-2,.9).tone(.02,[784,1174,1568],1.5,-11,.004,.4)
for k in range(10):m.rec(B+('glass_falling_04.ogg','rock_falling_04.ogg')[k%2],.12+.1*k+.04*RNG.random(),-12-k*.8,.8+.5*RNG.random(),dur=.15)
m.verb(1.3,.3).out(-1,2)
save_sources()
