# ビートクエストの層。python3 build.py <opengameart のフォルダ> <出す先>
from selib import *
# --- ボスの登場: せり上がり(山は 0.285)→ 一瞬の静けさ → 落ちる
m=M('boss-rise',.34);m.rec(S+'gong_01.ogg',.27,-4,.6,rev=True,align='pk',hp=150).whoosh(.27,.26,.03,-3,300,1800).rec(R+'creature_roar_02.ogg',.02,-8,1.3,drive=3);m.gate(.283).out(-6)
m=M('boss-slam',1.5);m.click(0,-4).sub(0,0,200,55,.6).rec(F+'cannon_01.ogg',0,-1,.8).rec(B+'metal_hit_04.ogg',0,-4,.6).rec(S+'gong_02.ogg',.004,-3,.62).rec(S+'gong_01.ogg',.01,-7,.5).rec(B+'rock_falling_03.ogg',.12,-11,.8).rec(K+'roar_03.ogg',.16,-7,.62,drive=2.5,hp=120);m.verb(1.1,.3).out(-1.5,1.8)
# --- 敵の全体攻撃(巻貝ホルン・水): 笛のうなり → 波 → 3体へ順に
m=M('foe-horn',1.0)
for f,d in((147,0),(220,-3),(294,-6)):m.tone(0,[f,f*1.006],.8,d-3,.035,.42,.006,saw=7)
m.x=filt(m.x,120,2600);m.whoosh(.15,.15,.3,-5,350,1500).rec(W+'loop_water_01.ogg',.0,-12,.9,dur=.5,r=.3);m.verb(.8,.25).out(-3)
for i,(sp,h) in enumerate((('splash_14.ogg','hit_08.ogg'),('splash_12.ogg','hit_06.ogg'),('splash_08.ogg','hit_08.ogg'))):
    p=1-.07*i;m=M(f'foe-hit-{i+1}',.75);m.click(0,-8).sub(0,-1,210*p,66*p,.34).rec(B+h,0,-2,.85*p).rec(W+sp,0,-2,.85*p,r=.15).rec(B+'metal_hit_02.ogg',.003,-5,.9*p).rec(W+'splash_02.ogg',.0,-3,1.1*p,r=.2).rec(W+'splash_13.ogg',.09,-13,p);m.verb(.5,.18).out(-1.5,1.6)
# --- 光線(レイ): 溜め → 放つ → 当たり続ける → はじける
def beam(v,big):
    p=1+.045*v
    m=M(f'beam-charge{"-big" if big else ""}-{v+1}',.42 if big else .2);L=.385 if big else .165
    m.tone(0,[520*p,783*p,1046*p],L,-5,L*.8,9,g=.9,saw=3).whoosh(L-.02,L-.03,.02,-4,700,3800);m.sparks(0,L,14 if big else 6,-10,2400,6000,.03,.7)
    if big:m.rec(E_+'chargestart.ogg',0,-12,1.5,hp=300,dur=L)
    m.gate(L-(.03 if big else .004),8).out(-6 if big else -8)
    D=.52 if big else .47;m=M(f'beam-fire{"-big" if big else ""}-{v+1}',D+.12)
    m.click(0,-3,1800,14).rec(F+'cannon_05.ogg',0,-4,1.25*p).sub(.0,-3,320,90,.25)                       # 放つ
    n=int(D*SR);u=np.arange(n)/SR;car=np.zeros(n)
    for f in (174*p,175.4*p,348*p,523*p,699*p):car+=((u*f*(1+.05*np.exp(-u/.03)))%1-.5)
    car=filt(car,220,4200);nz=filt(RNG.normal(size=n),1800,7500);trem=.72+.28*np.sin(2*np.pi*31*u)
    x=(car/np.abs(car).max()+.5*nz/np.abs(nz).max())*trem*np.minimum(1,u/.006)*np.exp(-u/.9);m.add(fade(x,.001,.03),0,-5)
    for k,t in enumerate(np.arange(.035,D-.05,.1)):m.sub(t,-7,260,110,.1).rec(B+('hit_10.ogg','hit_03.ogg')[k%2],t,-7,1+.05*k,dur=.09)  # 当たり続ける
    m.verb(.3,.12).out(-3,1.5)
    m=M(f'beam-burst{"-big" if big else ""}-{v+1}',1.15 if big else .85)
    m.click(0,-2).sub(0,0,230*p,60,.5 if big else .34).rec('explosion-0/explosion.wav',0,-3,(.85 if big else 1.15)*p,r=.3).rec(R+'spell_01.ogg',0,-3,p).rec(B+'glass_breaking_04.ogg',.012,-9,.8*p)
    if big:m.rec(F+'cannon_01.ogg',0,-2,.9).rec(E_+'hit.ogg',.0,-7,1.1,dur=.9,r=.4)
    m.sparks(.03,.55 if big else .32,22 if big else 11,-13);m.verb(.9 if big else .5,.28 if big else .2).out(-1.5,1.9 if big else 1.5)
for v in(0,1):beam(v,False)
beam(0,True)
# --- 噛みつき(会心)
m=M('bite-growl',.6);m.rec(K+'monster_06.ogg',0,-2,.85,drive=3,dur=.52,r=.2).rec(K+'roar_03.ogg',.05,-4,.9,drive=2,r=.2);m.out(-6)
m=M('bite-dash',.36);m.whoosh(.2,.2,.14,0,350,2400).rec('swishes-sound-pack/swish-9.wav',.2,-3,.7,align='pk');m.gate(.33,30).out(-5)
m=M('bite-hit-1',1.0);m.click(0,-1).rec(B+'wood_hit_03.ogg',0,-2,1.2).rec(B+'wood_breaking_03.ogg',.004,-4,.9).rec(B+'hit_01.ogg',0,1,.75).rec(B+'breaking_02.ogg',.0,-2,.9).sub(0,0,220,58,.42).rec(K+'eat_02.ogg',.02,-5,.7).rec(K+'eat_04.ogg',.05,-8,.8).rec(B+'rock_breaking_01.ogg',.03,-9,.9);m.verb(.6,.2).out(-1.5,2)
m=M('bite-release',.4);m.rec(K+'eat_03.ogg',0,-3,.8).whoosh(.06,.06,.18,-4,500,1800);m.out(-9)
# --- 会心で当たりに重ねる1枚(どの技にも)
m=M('crit-ring',1.3);m.rec(F+'bang_01.ogg',0,-2,.85).rec(B+'metal_hit_04.ogg',0,-4,.9).tone(0,[1174,1760,2349],1.1,-10,.002,.3).tone(0,[587,881],.9,-9,.002,.22,saw=4);m.sub(0,-2,170,50,.6).sparks(.05,.7,18,-15,2600,7000);m.verb(1.1,.25).out(-3,1.6)
# --- ツバはき(水のとどめ)
m=M('spit-gather',.5);m.rec(W+'bubble_01.ogg',.0,-3,.9).rec(W+'slime_09.ogg',.12,-4,1).whoosh(.44,.3,.03,-7,350,1500);m.gate(.465,15).out(-7)
m=M('spit-shoot',.34);m.rec(K+'spit_01.ogg',0,0,1.05,dur=.25).rec(W+'splash_10.ogg',0,-3,1.1).sub(0,-5,380,140,.12).whoosh(.1,.1,.08,-6,600,2600);m.out(-4)
m=M('water-hit-1',1.1);m.click(0,-5).rec(W+'splash_02.ogg',0,0,.75,r=.2).rec(W+'splash_03.ogg',0,-2,.9).rec(W+'slime_04.ogg',0,-3,.8).rec(B+'hit_08.ogg',0,-1,.8).sub(0,0,240,56,.45).rec(W+'splash_13.ogg',.11,-10,.9).rec(W+'bubble_03.ogg',.25,-15,1.1);m.verb(.7,.2).out(-1.5,1.8)
# --- 撃破: 震えながら白くなる(0.6秒)→ 静けさ → はじける
m=M('ko-rise',.68);L=.6;m.rec(S+'gong_01.ogg',L,-3,.8,rev=True,align='pk',hp=300).tone(0,[392,587,784],L,-6,L*.9,9,.02,3,g=1.0).whoosh(L,L-.02,.03,-5,400,4200)
for i in range(9):m.sub(L*(1-(1-i/9)**1.5),-17+1.3*i,240+18*i,120,.07)
m.gate(.6,10).out(-5)
m=M('ko-burst',1.9);m.click(0,0).sub(0,0,210,46,.9).rec('mechanical-explosion/mechanical_explosion.ogg',0,-1,.9).rec(F+'fw_03.ogg',.0,-2,.85).rec(B+'glass_breaking_06.ogg',.02,-8,.8).tone(.02,[784,1174,1568,2349],1.7,-9,.004,.45);m.sparks(.08,1.2,40,-13,2000,7000,.07);m.verb(1.4,.25).out(-1,2)
save_sources()
