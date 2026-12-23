# 1技ずつ絵を作り込んだ技の音。python3 monsuc-moves.py <opengameart のフォルダ> <出す先>
#   絵: 枝 claude/monsuc-boutfx-20261223 の 56-monsuc-boutfx-moves.jsx。瞬間の名前と時刻は、そこの marks(当たりを 0 とした ms)
#   音の名前 = v-<技>-<瞬間>。頭 = その瞬間。録音が主役・一定の高さで鳴り続ける合成は使わない。技を足す時は、必ず後ろに足す(前の音が変わらないように)
from flowlib import *
TH='thwack-sounds/thwack-';WV='beach-ocean-waves/wave_0{}_cc0-18363__jasinski__alkaibeach.ogg';TN='fantasy-sound-effects-tinysized-sfx/';FW='fantasy-weapons-and-apparel-sfx-library/';ST='different-steps-on-wood-stone-leaves-gravel-and-mud/';RP='50-rpg-sound-effects/';SW='swishes-sound-pack/swish-'
AIR=S2+'air_01.ogg';AIR2=S2+'air_02.ogg';CL='rpg-sound-pack/cloth-heavy.wav';CL2='rpg-sound-pack/cloth.wav';STM='steam-release-sounds/steam_hisses_-_Marker_#{}.ogg';LEATHER=FW+'quiver-leather-squeeze-0{}.wav'
PEB=[B+'rock_falling_04.ogg',B+'rock_falling_08.ogg',S2+'stones_01.ogg',S2+'stones_03.ogg',B+'rock_falling_06.ogg'];PAP=[S+f'paper_0{i}.ogg' for i in(1,2,3,4)];PG=[RP+'bookFlip1.ogg',RP+'bookFlip2.ogg',RP+'bookFlip3.ogg',TN+'book-page-02.wav'];DROP=[TN+'water-drop-02.wav',TN+'water-drop-03.wav',W+'splash_15.ogg'];NEEDLE=[B+'metal_falling_03.ogg',B+'metal_falling_05.ogg',B+'metal_hit_01.ogg']
def puff(m,t,db,p=1):return m.rec(AIR2,t,db,p,align='pk',dur=.45,r=.32)
def body(m,p,db=0,t=0):return m.click(t,db-5).rec(B+'hit_08.ogg',t,db-1,.75*p).rec(B+'hit_01.ogg',t,db-3,.8*p).sub(t,db-1,220*p,68*p,.28)
def gust(m,t,dur,db,p=1,top=3800,wv=2,low=220):return flow(m,WV.format(wv),t,dur,db,.42,((0,1.6*p),(dur*.3,1.15*p),(dur,.6*p)),((0,low),),((0,top),(dur*.35,top*.55),(dur,700)),((0,1),(dur*.12,.8),(dur*.45,.35),(dur,0)),.2,.35,5)
def fall(m,t,p,db=0):   # 岩の体が地面に落ちる・すわる
    m.click(t,db-7).rec(B+'hit_06.ogg',t,db,.55*p).rec(B+'rock_breaking_01.ogg',t,db-5,.7*p).rec(B+'hit_08.ogg',t,db-2,.6*p).sub(t,db,165*p,50*p,.36);grains(m,PEB,t+.04,.45,9,db-10,(.6*p,1.3*p),1.3,.14);return gust(m,t,.45,db-10,.8*p,1800,1,150)
def heavy(m,p,t,w=2):   # 当たりを強く(12/23 社長「絵と当たりを強く」): 頭の重さ + 止めが解けた時(t 秒)に、足もとの砂と石が飛ぶ
    m.rec(S+'slam_03.ogg',0,-5+w,.75*p,dur=.3,r=.2).rec(B+'hit_06.ogg',0,-5+w,.6*p,dur=.3,r=.15).sub(0,-3+w,190*p,48*p,.4)
    m.rec(ST+'gravel.ogg',t,-11+2*w,.8*p);return grains(m,PEB,t,.4,4+4*w,-12+1.5*w,(.7*p,1.5*p),1.3,.13)
def snd(name,sec,f,peak=-2,dr=1.6,verb=.4,wet=.12):m=M('v-'+name,sec);f(m);m.verb(verb,wet).out(peak,dr)
# ==== 正拳(ハム): 腰を落として息を止める → まっすぐ1発 → ひと呼吸おいて風が背中へ抜け、相手が立ったまますべる
def f(m):m.rec(ST+'gravel.ogg',0,-1,.8).rec(B+'hit_08.ogg',0,-6,.6,dur=.18).rec(K+'breath.ogg',.05,-3,.85,rev=True,dur=.33,r=.05).rec(LEATHER.format(2),.04,-6,.8,dur=.35,r=.1);cloth=m.rec(CL,.03,-9,.7,align='pk');grains(m,PEB,.0,.3,5,-12,(1,1.7),1,.08)
snd('seiken-stance',.5,f,-9,1.4,.3,.08)
snd('seiken-hit',.85,lambda m:heavy(body(m,.85,0),.95,.09,2).rec(TH+'04.wav',0,0,.85).rec(TH+'07.wav',0,-1,.9).rec(B+'hit_06.ogg',0,-3,.75,dur=.25).rec(B+'rock_breaking_03.ogg',0,-7,.9,dur=.15),-1.5,1.9,.25,.08)
def f(m):puff(m,0,0,.75);gust(m,0,.55,0,1.3,5200,3,350);m.rec(SW+'9.wav',.02,-6,.7,align='pk')
snd('seiken-gust',.65,f,-5)
def f(m):flow(m,B+'rock_falling_01.ogg',0,.47,0,.05,((0,.7),(.47,.4)),((0,160),),((0,3200),(.47,1300)),((0,.4),(.06,1),(.3,.6),(.47,0)),.18,.45,13);flow(m,ST+'gravel.ogg',0,.47,-4,.2,((0,.9),(.47,.5)),((0,300),),((0,5000),(.47,1500)),((0,.5),(.1,1),(.47,0)),.2,.4,12);grains(m,PEB,.03,.45,9,-9,(.8,1.6),1,.1)
snd('seiken-skid',.7,f,-6)
# ==== 大パンチ(ゴースト): 手がゴムのようにぷうっとふくらむ → 巨大な手でばいん → 転がる → 空気が抜けてしぼむ
def f(m):
    flow(m,LEATHER.format(3),0,.34,-1,.1,((0,.7),(.34,1.9)),((0,300),),((0,3500),(.34,6000)),((0,.3),(.3,1),(.34,.8)),.2,.5,14);flow(m,AIR,0,.34,-5,.1,((0,.6),(.34,1.5)),((0,500),),((0,2500),(.34,6000)),((0,.4),(.34,1)))
    for i in range(5):m.rec(LEATHER.format(7),.02+.065*i,-5+i,1+.22*i,dur=.09,r=.05)
snd('daipunch-swell',.42,f,-7,1.5,.25,.08)
def f(m):body(m,.55,1).rec(B+'hit_06.ogg',0,0,.5).rec(S+'plop_01.ogg',0,-1,.45).rec(CL,0,0,.42,align='pk',dur=.5,r=.3).rec(TH+'04.wav',0,-3,.6).sub(0,1,190,46,.5);heavy(m,.75,.105,3);puff(m,0,-1,.55);gust(m,0,.5,-6,.8,2200,1,140);m.rec(LEATHER.format(7),.05,-9,.8,dur=.25,r=.15)
snd('daipunch-hit',1.15,f,-1.5,1.9)
for i,(p,g) in enumerate(((.9,0),(1.05,-3),(1.2,-6))):snd(f'daipunch-roll-{i+1}',.5,lambda m:(m.rec(B+'hit_06.ogg',0,g,.62*p,dur=.3).rec(B+'rock_hit_01.ogg',0,g-2,.6*p).rec(B+'hit_08.ogg',0,g-3,.65*p).sub(0,g-1,170*p,56*p,.2),grains(m,PEB,.02,.25,5,g-9,(.7,1.4),1.2,.1)),-4+g/2)
def f(m):
    flow(m,STM.format(3),0,.4,-1,.1,((0,1.5),(.4,.55)),((0,500),),((0,6500),(.4,1300)),((0,1),(.25,.7),(.4,0)),.15,.5,15)
    for i in range(11):t=.03+.034*i;m.rec(LEATHER.format(8),t,-7-.5*i,1.6-.09*i,dur=.035,r=.02)   # ぶぶぶ、とゴムの口がふるえる
    m.rec(S+'plop_02.ogg',.39,-8,.9,dur=.1)
snd('daipunch-deflate',.55,f,-8)
# ==== ストレート(ダークの妖精): すっと踏みこむ → 腕が一直線に伸びて顔を打ちぬく → ひざから崩れて尻もち
snd('straight-step',.3,lambda m:(m.rec(FW+'boots-leather-step-03.wav',0,0,1.3,dur=.15).rec(B+'wood_hit_03.ogg',0,-7,1.5,dur=.08).rec(CL2,.03,-4,1.3,align='pk'),flow(m,AIR,.02,.18,-6,.1,((0,1),(.18,1.9)),((0,900),),((0,6500),),((0,.1),(.18,1)))),-8,1.4,.2,.06)
def f(m):m.click(0,1,2600,8).rec(TH+'07.wav',0,0,1.15).rec(TH+'10.wav',0,-1,1.05).rec(B+'hit_05.ogg',0,-3,.95);body(m,1.05,-2);heavy(m,1.1,.1,2);m.rec(SW+'9.wav',.03,-3,1.3,align='pk');gust(m,0,.3,-6,1.7,7000,3,900);grains(m,DROP,.05,.45,8,-11,(1.2,2),1.2,.09)
snd('straight-hit',.95,f,-1.5,1.8,.3,.1)
def f(m):m.rec(B+'rock_hit_01.ogg',0,-5,.8);fall(m,.05,.95,0);m.rec(B+'rock_falling_01.ogg',.03,-7,.7,dur=.5,r=.3)
snd('straight-knee',.85,f,-4)
# ==== バックナックル(ハム): ふり向きざまに手の甲 → 相手がこまのように回る → 目を回してぐらぐら
snd('back-swing',.3,lambda m:(m.rec(SW+'9.wav',.12,0,.85,align='pk').rec(CL2,.06,-3,1.1,align='pk').rec(ST+'gravel.ogg',0,-7,1.4,dur=.12),flow(m,WV.format(3),0,.19,-3,.3,((0,1),(.19,2.2)),((0,400),),((0,1800),(.19,5500)),((0,.1),(.19,1)))),-7,1.4,.2,.06)
def f(m):m.click(0,0).rec(TH+'10.wav',0,0,.95).rec(B+'hit_10.ogg',0,-1,.8).rec(B+'rock_hit_01.ogg',0,-1,.75);body(m,.95,-1);heavy(m,1.0,.095,2);m.rec(SW+'3.wav',.05,-6,.9,align='pk');grains(m,PEB,.03,.3,6,-11,(1,1.8),1.2,.09)
snd('back-hit',.85,f,-1.5,1.8,.3,.1)
def f(m):
    t=0
    for i in range(6):d=.075+.013*i;flow(m,WV.format(2+i%2),t,d*1.7,-2-1.6*i,.2+.1*i,((0,1.6-.12*i),(d*1.7,1.0-.08*i)),((0,350),),((0,1200),(d*.8,3800-350*i),(d*1.7,900)),((0,0),(d*.8,1),(d*1.7,0)),.1,.2);m.rec(ST+'gravel.ogg',t+d*.6,-9-i,1.2-.08*i,dur=.09);t+=d
snd('back-spin',.85,f,-6)
def f(m):   # ぐらぐら: 石の板が左右にゆれて、だんだん細かくなって止まる
    t=0
    for i in range(9):m.rec(B+('rock_hit_01.ogg','hit_08.ogg')[i%2],t,-1-1.3*i,(.62,.8)[i%2]*(1+.03*i),dur=.12).sub(t,-6-1.5*i,150+30*(i%2),70,.07);t+=.105*.88**i
snd('back-dizzy',.85,f,-9,1.4)
# ==== 超バックナックル(ハム): 空中で2回転 → 1発目で浮かせ、2発目でたたき落とす → 地面にひび → はずむ
def f(m):
    t=0
    for i in range(6):flow(m,WV.format(1+i%3),t,.23,-5+.9*i-(3 if i==5 else 0),.15+.12*i,((0,1+.1*i),(.1,1.7+.12*i),(.23,1)),((0,250),),((0,1000),(.1,3600+500*i),(.23,900)),((0,0),(.11,1),(.23,0)),.12,.25);m.rec(CL2,t+.1,-7+.5*i,.9+.07*i,align='pk',dur=.14);t+=.128
snd('superback-whirl',.95,f,-6)
def f(m):body(m,.9,0).rec(TH+'10.wav',0,0,.85).rec(B+'hit_10.ogg',0,-2,.7);heavy(m,.95,.08,1);puff(m,0,-4,.9);flow(m,AIR,.02,.25,-6,.1,((0,.8),(.25,1.8)),((0,500),),((0,5000),),((0,.4),(.25,0)))
snd('superback-hit-1',.55,f,-2,1.8,.25,.08)
def f(m):body(m,.72,1).rec(TH+'04.wav',0,0,.72).rec(B+'hit_06.ogg',0,-1,.65,dur=.3).rec(TH+'10.wav',0,-2,.7);heavy(m,.85,.05,3);puff(m,0,-3,.7)
snd('superback-hit-2',.5,f,-1.5,1.9,.25,.08)
def f(m):fall(m,0,.72,1);m.rec(B+'rock_breaking_01.ogg',0,-1,.55).rec(S+'slam_03.ogg',0,-2,.6,dur=.5,r=.3).rec(B+'rock_breaking_02.ogg',.03,-6,.7).rec(B+'rock_falling_03.ogg',.12,-7,.75);gust(m,0,.9,-6,.7,2000,1,120)
snd('superback-slam',1.4,f,-1.5,1.9,.7,.17)
snd('superback-bound',.75,lambda m:fall(m,0,1.0,0),-5)
# ==== クロノキネシス(スエゾー): 針が進む → がちっと止まり、音も止まる → 印を置く → 動き出してまとめて当たる → 針が飛び散る → 落ちる
TK='ticking-clock/ticking_clock.wav' if 'ticking-clock/ticking_clock.wav' in IDX else B+'metal_hit_01.ogg'
def f(m):
    for i,t in enumerate((0,.095,.18,.255)):m.rec(TK,t,0,1+.04*i,dur=.07,r=.04).rec('100-cc0-metal-and-wood-sfx/wood_hit_02.ogg',t,-7,1.5-.2*(i%2),dur=.05)
    flow(m,AIR,0,.31,-14,.1,((0,.8),(.31,1.3)),((0,600),),((0,4000),))
snd('chrono-tick',.36,f,-8,1.3,.3,.1)
def f(m):m.click(0,-4).rec(B+'metal_hit_04.ogg',0,-1,.75,dur=.12,r=.08).rec(B+'hit_06.ogg',0,-1,.6,dur=.25).rec(B+'wood_hit_03.ogg',0,-2,.7).sub(0,-1,150,52,.3);flow(m,WV.format(1),0,.4,-4,.4,((0,1.4),(.4,.3)),((0,130),),((0,3000),(.12,900),(.4,250)),((0,1),(.4,0)),.05,.2)
snd('chrono-stop',.5,f,-5,1.6,.4,.12)
for i,p in enumerate((1,1.12,.92)):snd(f'chrono-mark-{i+1}',.2,lambda m:(m.rec(B+'rock_hit_01.ogg',0,-1,1.3*p).rec('100-cc0-metal-and-wood-sfx/wood_hit_02.ogg',0,-3,1.9*p,dur=.05).rec(B+'glass_hit_02.ogg',0,-12,.8*p,dur=.07)),-11,1.3,.15,.06)
for i,p in enumerate((1,1.12,.86)):
    def f(m):body(m,p,-1).rec(TH+('07.wav','10.wav','04.wav')[i],0,-1,p).rec(B+'rock_breaking_03.ogg',0,-5,p,dur=.18);puff(m,0,-6,p)
    snd(f'chrono-hit-{i+1}',.45,f,-3,1.7,.25,.08)
def f(m):m.rec(B+'metal_hit_04.ogg',0,-4,1,dur=.15).rec(B+'rock_breaking_03.ogg',0,-3,1.1);puff(m,0,-4,1.1);grains(m,NEEDLE,.0,.6,16,-4,(.7,1.5),1.3,.09,9);[m.rec(SW+'9.wav',.05+.06*i,-7-1.5*i,1.6-.15*i,align='pk') for i in range(4)]
snd('chrono-shatter',.85,f,-6)
snd('chrono-fall',.85,lambda m:fall(m,0,.88,0),-4)
# ==== 恨み帳メテオ(クロミー): かりかり書く → ほうり上げる → 巨大な帳面が落ちてくる → バタンと閉じる → 開く → ぺらぺらの紙で舞う → ぽんっともどる
def f(m):   # 5行書く。1行ごとに、行って帰る短いこすれ
    for j in range(5):
        for i in range(4):t=.084*j+.019*i;m.rec(TN+('handsaw-knife-scrape-01.wav','handsaw-knife-scrape-02.wav')[i%2],t,-2-2*RNG.random(),2.1+.5*RNG.random(),hp=1500,dur=.022,r=.01).rec(PAP[i%4],t,-8,2.4,dur=.02,r=.01)
snd('urami-write',.48,f,-10,1.4,.15,.05)
snd('urami-throw',.4,lambda m:(m.rec(RP+'bookClose.ogg',0,-4,1.4,dur=.12).rec(SW+'9.wav',.08,-1,1.1,align='pk'),grains(m,PG,.03,.25,4,-5,(1.4,2),1,.08),gust(m,.02,.3,-5,1.5,5500,3,500)),-8,1.4,.2,.06)
def f(m):flow(m,WV.format(2),0,.25,0,.3,((0,.8),(.25,1.9)),((0,200),),((0,900),(.25,4200)),((0,.05),(.12,.35),(.25,1)),.1,.25);m.rec(PG[0],.0,-6,.8,dur=.24,r=.03);flow(m,CL,0,.25,-5,.1,((0,.6),(.25,1.1)),((0,150),),((0,2500),),((0,.1),(.25,1)))
snd('urami-drop',.27,f,-6,1.5,.1,.03)
def f(m):body(m,.62,0).rec(RP+'bookPlace1.ogg',0,0,.55).rec(CL,0,-2,.5,align='pk',dur=.4,r=.2).rec(S+'slam_03.ogg',0,-4,.65,dur=.35,r=.2);heavy(m,.8,.065,2);puff(m,0,-2,.7);grains(m,PAP,.02,.3,6,-10,(1,1.7),1.2,.08)
snd('urami-hit',.7,f,-2,1.8)
def f(m):m.click(0,-1,1600,12).rec(RP+'bookClose.ogg',0,1,.6).rec(B+'wood_hit_03.ogg',0,-1,.65).rec(S+'slam_02.ogg',0,0,.75,dur=.4,r=.25).rec(B+'hit_08.ogg',0,-1,.55).sub(0,1,170,52,.4);puff(m,0,0,.8)
snd('urami-shut',.8,f,-1.5,1.9,.5,.14)
snd('urami-open',.55,lambda m:(m.rec(RP+'bookOpen.ogg',0,-1,.75).rec(RP+'bookFlip1.ogg',.02,-1,.8,dur=.4,r=.2),puff(m,.03,-6,1),flow(m,CL,0,.3,-6,.1,((0,.6),(.3,1)),((0,150),),((0,3000),),((0,.3),(.1,1),(.3,0)))),-7,1.4,.3,.08)
def f(m):   # ぺらぺら: 1枚の大きな紙がひるがえる。間はだんだん長く
    t=0
    for i in range(6):m.rec(PG[1+i%3],t,-1-1.1*i,(1.25,1.0,1.4)[i%3],dur=.13,r=.07).rec(PAP[i%4],t+.02,-4-i,1.1,dur=.08);t+=.075+.014*i
snd('urami-paper',.75,f,-8,1.4,.3,.08)
snd('urami-pop',.45,lambda m:(m.rec(S+'plop_01.ogg',0,0,1.05).rec(CL2,0,-4,1.2,align='pk').rec(B+'hit_08.ogg',0,-4,.9,dur=.15).sub(0,-4,240,90,.13),puff(m,0,-6,1.3)),-7,1.4,.3,.08)
# ==== どの技でも使う、相手の体の動き(落ちる・着く)。c-fall は重さちがいの4つ。技の音はここに頼らず、1つずつ作る ====
for i,(p,t) in enumerate(((.95,.05),(.8,0),(1.15,0),(.68,0))):
    def f(m):
        if t:m.rec(B+'rock_hit_01.ogg',0,-5,.8)
        fall(m,t,p,0);m.rec(B+('rock_falling_01.ogg','rock_falling_02.ogg','rock_falling_08.ogg','rock_falling_03.ogg')[i],.05,-7,.75*p,dur=.5,r=.3)
    snd(f'c-fall-{i+1}',.85,f,-4)
snd('c-paws',.35,lambda m:(m.rec(ST+'gravel.ogg',0,-2,1.35,dur=.14).rec(B+'hit_08.ogg',0,-3,1.05,dur=.12).rec(CL2,0,-8,1.2,align='pk'),grains(m,PEB,.02,.15,3,-12,(1.2,1.9),1,.06)),-9,1.4,.2,.05)   # 四つ足の着地
# ==== ライガー(tiger)16技。稲妻・氷・吹雪は、名前がそう言う技だけ ====
SNAP=E_+'snaploop.ogg';CRKL=E_+'crackleelectricityloop.wav';THU=S2+'thunder_01.ogg';ICE=[B+'glass_falling_01.ogg',B+'glass_falling_04.ogg',B+'glass_breaking_02.ogg',B+'glass_hit_01.ogg'];BITE=['rpg-sound-pack/bite-small.wav','rpg-sound-pack/bite-small2.wav','rpg-sound-pack/bite-small3.wav'];CLOTH='rpg-sound-pack/cloth-heavy.wav'
def leap(m,t,p,db=0):return flow(m,WV.format(3),t,.28,db,.3,((0,1*p),(.1,1.9*p),(.28,1.2*p)),((0,350),),((0,1500),(.1,5000),(.28,1600)),((0,.1),(.1,1),(.28,0)),.12,.25).rec(ST+'gravel.ogg',t,db-4,1.2*p,dur=.12).rec(CL2,t+.05,db-6,1.1*p,align='pk')
def zap(m,t,dur,db,p=1,lo=700):   # 電気が走る: ぱちぱちの粒 + ざらざら。長さで消える
    flow(m,SNAP,t,dur,db,.1+.6*RNG.random(),((0,1.2*p),(dur,.9*p)),((0,lo),),((0,8500),(dur,4500)),((0,1),(dur*.7,.7),(dur,0)),.25,.8,19);return flow(m,CRKL,t,dur,db-3,.1,((0,1.1*p),(dur,.8*p)),((0,lo),),((0,7000),(dur,3000)),((0,1),(dur*.6,.5),(dur,0)),.3,.8,15)
def strike(m,t,p,db=0):   # 稲妻が落ちる: 裂ける音 → 低い雷鳴が転がる
    m.click(t,db+1,1500,18).rec(E_+'hit.ogg',t,db-3,1.1*p,dur=.35,r=.25).rec(B+'breaking_01.ogg',t,db-2,1.1*p,dur=.3,r=.2).rec(S+'slam_03.ogg',t,db-1,.8*p,dur=.4,r=.25).sub(t,db,200*p,46*p,.45);zap(m,t,.22,db-3,1.2*p);return flow(m,THU,t,.75,db-3,.12+.1*RNG.random(),((0,1.2*p),(.75,.8*p)),((0,70),),((0,4500),(.75,700)),((0,1),(.15,.6),(.75,0)),.12,.4,9)
def slash(m,t,p,db=0):return m.rec(R+'blade_02.ogg',t,db-6,1.5*p,hp=1500,dur=.12).rec(SW+'9.wav',t,db-2,1.4*p,align='pk').rec(FW+'seax-sheathe-01.wav',t,db-7,1.5*p,dur=.12)
def growl(m,t,db,p,dur=.4,f='roar_03.ogg'):return m.rec(K+f,t,db,p,lp=2600,dur=dur,r=.12)
# かみつき: うなる → 飛びつく → がぶり → ぶんぶん振る → ぽいと離す
snd('kami-growl',.45,lambda m:(growl(m,0,0,.8,.42,'monster_06.ogg'),m.rec(ST+'gravel.ogg',.05,-9,.9)),-10,1.4,.2,.06)
snd('kami-jump',.34,lambda m:leap(m,0,1.05),-8,1.4,.15,.05)
def f(m):body(m,.95,-1);heavy(m,.95,.09,1);m.rec(BITE[0],0,1,.75).rec(BITE[2],.005,-1,.9).rec(B+'rock_breaking_03.ogg',0,-3,1).rec(K+'eat_03.ogg',.0,-3,.8);growl(m,.05,-8,.95,.3)
snd('kami-hit',.85,f,-1.5,1.8,.3,.1)
for i,p in enumerate((1,.88,1.12)):snd(f'kami-shake-{i+1}',.3,lambda m:(m.rec(CLOTH,.04,0,1.0*p,align='pk',dur=.2).rec(B+'rock_falling_04.ogg',.03,-4,.8*p,dur=.15).rec(SW+'9.wav',.05,-4,.8*p,align='pk'),growl(m,0,-7,1.1*p,.16)),-8,1.4,.15,.05)
snd('kami-letgo',.5,lambda m:(m.rec(SW+'9.wav',.05,-2,.75,align='pk').rec(BITE[1],0,-7,1.2),flow(m,WV.format(2),0,.4,-3,.3,((0,1.6),(.4,.9)),((0,300),),((0,3600),(.4,900)),((0,.4),(.06,1),(.4,0))),grains(m,PEB,.1,.3,5,-10,(.8,1.5),1,.1)),-8)
# ひっかき: 横へはねる → 前足をふり上げる → 3本の爪
snd('hikka-hop',.35,lambda m:leap(m,0,1.25),-9,1.4,.15,.05)
snd('hikka-rise',.22,lambda m:(m.rec(CL2,.07,-2,1.2,align='pk'),flow(m,AIR,0,.19,-3,.1,((0,.8),(.19,1.6)),((0,600),),((0,2500),(.19,6000)),((0,.1),(.19,1)))),-11,1.3,.12,.04)
def f(m):
    body(m,1.05,-2);heavy(m,1.1,.07,1)
    for i,t in enumerate((0,.022,.045)):slash(m,t,1+.12*i,0-i);m.rec(B+'rock_breaking_03.ogg',t,-5-i,1.3+.15*i,dur=.12)
snd('hikka-hit',.75,f,-1.5,1.8,.25,.08)
snd('hikka-tear',.4,lambda m:(flow(m,TN+'handsaw-knife-scrape-01.wav',0,.2,-1,.1,((0,.9),(.2,.6)),((0,500),),((0,5000),(.2,1800)),((0,1),(.2,0)),.15,.4,14),grains(m,PEB,.02,.3,7,-6,(1,1.8),1.2,.08)),-9,1.4,.2,.06)
# 体当たり: 四つ足で2歩 → 肩からどすん → 足をふんばってすべる
for i,p in enumerate((1,1.12)):snd(f'taiatari-run-{i+1}',.25,lambda m:m.rec(B+'hit_08.ogg',0,-1,.85*p,dur=.14).rec(ST+'gravel.ogg',0,-1,1.1*p,dur=.13).rec(B+'hit_08.ogg',.055,-4,1*p,dur=.1).rec(ST+'gravel.ogg',.06,-4,1.3*p,dur=.1),-8+i*2,1.4,.15,.05)
def f(m):body(m,.72,1);heavy(m,.8,.08,3);m.rec(CLOTH,0,-2,.65,align='pk',dur=.35).rec(TH+'10.wav',0,-2,.7);puff(m,0,-3,.7)
snd('taiatari-hit',.95,f,-1.5,1.9)
def f(m):flow(m,B+'rock_falling_09.ogg',0,.42,0,.05,((0,.6),(.42,.38)),((0,120),),((0,2600),(.42,1000)),((0,1),(.3,.6),(.42,0)),.15,.4,11);flow(m,ST+'gravel.ogg',0,.42,-3,.3,((0,.75),(.42,.45)),((0,250),),((0,4200),(.42,1200)),((0,.8),(.42,0)),.2,.45,12);m.rec(ST+'gravel.ogg',.36,-5,.8,dur=.12)
snd('taiatari-skid',.6,f,-6)
# 雷撃: 角に火花をためる → 押し当てて電気が体じゅうをめぐる → へたりこむ
def f(m):
    for i in range(9):t=.5*(i/9)**.8;zap(m,t,.05+.004*i,-10+1.1*i,1.1+.06*i,1200)
    flow(m,CRKL,0,.52,-7,.1,((0,.7),(.52,1.4)),((0,900),),((0,6500),),((0,.05),(.52,1)),.3,.7,14)
snd('rai-charge',.55,f,-10,1.4,.2,.06)
def f(m):body(m,1,-2);heavy(m,1,.06,1);m.rec(E_+'hit.ogg',0,-1,1.25,dur=.3,r=.2).rec(B+'breaking_02.ogg',0,-1,1.2)
snd('rai-hit',.75,f,-1.5,1.8,.3,.1)
snd('rai-shock',.58,lambda m:(zap(m,0,.53,0,1,500),grains(m,PEB,.05,.45,10,-8,(1.2,1.9),1,.05)),-6,1.5,.2,.06)
snd('rai-slump',.8,lambda m:(fall(m,.04,.9,-2),flow(m,STM.format(4),.05,.6,-9,.1,((0,.9),(.6,.6)),((0,700),),((0,4500),(.6,1500)),((0,.2),(.1,1),(.6,0)))),-7)
# ワンツー: 立ち上がる → 左でぱしっ → 右をどすっ → 下がる
snd('wantsu-stand',.4,lambda m:(m.rec(CLOTH,.12,-2,.95,align='pk',dur=.25).rec(ST+'gravel.ogg',0,-3,1),flow(m,AIR,0,.3,-6,.1,((0,.6),(.3,1.1)),((0,400),),((0,3500),),((0,.2),(.3,1)))),-10,1.4,.15,.05)
snd('wantsu-hit-1',.45,lambda m:body(m,1.2,-3).rec(TH+'07.wav',0,0,1.25).rec(B+'hit_10.ogg',0,-1,1.05).rec(SW+'3.wav',0,-5,1.2),-3,1.6,.2,.07)
def f(m):body(m,.78,1);heavy(m,.85,.05,2);m.rec(TH+'04.wav',0,-1,.8).rec(K+'grunt_02.ogg',.03,-13,.7)
snd('wantsu-hit-2',.85,f,-1.5,1.9)
snd('wantsu-slide',.5,lambda m:flow(m,ST+'gravel.ogg',0,.38,0,.1,((0,.9),(.38,.6)),((0,250),),((0,3800),(.38,1300)),((0,.7),(.1,1),(.38,0)),.2,.5,9).rec(B+'rock_falling_08.ogg',.1,-6,.8),-9)
# 影撃: とぷんと沈む → 影が地面を走る → 下から斬り上げる
snd('kage-sink',.45,lambda m:(m.rec(S+'plop_01.ogg',0,-1,.6).sub(0,-2,180,60,.2),flow(m,WV.format(1),0,.34,-1,.4,((0,1.1),(.34,.4)),((0,100),),((0,1600),(.34,300)),((0,.6),(.08,1),(.34,0)))),-9,1.4,.3,.12)
snd('kage-run',.45,lambda m:(flow(m,WV.format(2),0,.4,0,.2,((0,.6),(.4,1.3)),((0,120),),((0,900),(.4,2200)),((0,.2),(.4,1)),.2,.5,8),flow(m,CL,0,.4,-4,.1,((0,.5),(.4,.9)),((0,120),),((0,1500),),((0,.3),(.4,1)))),-9,1.4,.2,.08)
snd('kage-burst',.3,lambda m:(m.rec(SW+'9.wav',.04,0,.9,align='pk'),flow(m,WV.format(3),0,.2,-1,.3,((0,1.2),(.2,2.4)),((0,300),),((0,3000),(.2,7000)),((0,.6),(.05,1),(.2,0)))),-7,1.5,.15,.05)
def f(m):body(m,.9,-1);heavy(m,.95,.08,1);slash(m,0,.85,1);m.rec(R+'blade_01.ogg',0,-4,.8,dur=.25);puff(m,0,-3,.8);flow(m,WV.format(1),0,.5,-5,.4,((0,.9),(.5,1.5)),((0,150),),((0,1500),(.5,3000)),((0,1),(.5,0)))
snd('kage-hit',.9,f,-1.5,1.8)
# 冷気弾: 息を深く吸う → ふうっと吹く → 当たって足もとから凍る → 氷をふり落とす
snd('reiki-breathe',.55,lambda m:(flow(m,AIR,0,.46,0,.05,((0,.6),(.46,1.3)),((0,500),(.46,1400)),((0,2000),(.46,6500)),((0,.1),(.46,1)),.12,.3,6),m.rec(K+'breath.ogg',0,-4,1,rev=True,dur=.45,r=.04)),-9,1.4,.15,.05)
snd('reiki-blow',.34,lambda m:(puff(m,.02,0,1.2),flow(m,AIR,0,.25,-1,.2,((0,1.2),(.25,1.6)),((0,700),),((0,6500),),((0,.5),(.05,1),(.25,.4))),grains(m,ICE[:2],.03,.2,4,-15,(1.2,1.8),1,.05)),-8,1.4,.15,.05)
def f(m):body(m,.95,-2);heavy(m,.95,.055,1);puff(m,0,0,1);m.rec(B+'glass_breaking_04.ogg',0,-4,.9,lp=7000).rec(B+'rock_breaking_03.ogg',0,-4,1.1)
snd('reiki-hit',.75,f,-1.5,1.8,.3,.1)
def f(m):
    for i in range(12):t=.42*(i/12)**1.1;m.rec(ICE[i%4],t,-3-.5*i,.55+.06*i+.1*RNG.random(),dur=.09,r=.05,lp=6000).rec(['100-cc0-metal-and-wood-sfx/wood_cracking_01.ogg','100-cc0-metal-and-wood-sfx/wood_cracking_02.ogg'][i%2],t,-7,1.3+.05*i,dur=.05)
snd('reiki-freeze',.6,f,-8,1.4,.25,.08)
snd('reiki-crack',.65,lambda m:(m.rec(B+'glass_breaking_01.ogg',0,-2,.8,lp=7500).rec(B+'rock_breaking_03.ogg',0,-3,1.2).rec(CLOTH,0,-5,1.1,align='pk',dur=.2),grains(m,ICE,.03,.4,10,-6,(.7,1.3),1.3,.12)),-7)
# 超雷撃: 跳ぶ → 角で稲妻を受ける → 地面をたたく → 足もとから天へ突きぬける
snd('chorai-leap',.4,lambda m:leap(m,0,.85),-8,1.4,.15,.05)
snd('chorai-catch',.6,lambda m:strike(m,0,1.35,0),-6,1.6,.4,.13)
snd('chorai-stamp',.4,lambda m:(m.rec(B+'hit_06.ogg',0,0,.8).rec(B+'rock_breaking_03.ogg',0,-3,.9).sub(0,-1,180,58,.2),zap(m,.02,.12,-3,1.3)),-5,1.6,.2,.06)
for i,p in enumerate((.95,.78)):snd(f'chorai-hit-{i+1}',(.6,1.15)[i],lambda m:(body(m,p,-1),strike(m,0,p,0),grains(m,PEB,.06,.5,8,-7,(.7,1.5),1.2,.12)),(-2.5,-1.5)[i],1.9,.5,.14)
snd('chorai-pillar',.8,lambda m:(flow(m,WV.format(3),0,.6,-1,.3,((0,.9),(.6,2)),((0,250),(.6,700)),((0,2500),(.6,7500)),((0,1),(.2,.7),(.6,0)),.15,.4),zap(m,0,.6,-2,1.1)),-8)
# コンビネーション: 走りこむ → 爪 → 尾 → 頭でかち上げ → 宙返りの蹴り → はずむ
snd('combi-run',.45,lambda m:[m.rec(B+'hit_08.ogg',t,-3+i,.95+.06*i,dur=.1).rec(ST+'gravel.ogg',t,-3+i,1.2,dur=.1) for i,t in enumerate((0,.11,.2,.28,.35))],-9,1.4,.15,.05)
snd('combi-hit-1',.4,lambda m:slash(body(m,1.15,-2),0,1.15,1).rec(B+'rock_breaking_03.ogg',0,-4,1.4,dur=.12),-3,1.7,.2,.06)
def f(m):body(m,.95,-2).rec(CLOTH,0,0,.75,align='pk',dur=.3).rec(TH+'10.wav',0,-1,.85).rec(SW+'9.wav',0,-3,.7,align='pk')
snd('combi-hit-2',.45,f,-3,1.7,.2,.06)
snd('combi-hit-3',.45,lambda m:body(m,.85,0).rec(B+'rock_hit_01.ogg',0,0,.6).rec(B+'wood_hit_03.ogg',0,-3,.8).rec(TH+'04.wav',0,-3,.95),-2.5,1.7,.2,.06)
def f(m):body(m,.7,1);heavy(m,.78,.045,3);m.rec(TH+'04.wav',0,0,.7).rec(TH+'07.wav',0,-3,.8);puff(m,0,-2,.7)
snd('combi-hit-4',.95,f,-1.5,1.9)
snd('combi-flip',.3,lambda m:(flow(m,WV.format(3),0,.2,0,.3,((0,1.2),(.1,2.1),(.2,1.6)),((0,400),),((0,1800),(.12,5500),(.2,3000)),((0,.1),(.12,1),(.2,.3))),m.rec(CL2,.08,-4,1.2,align='pk')),-8,1.4,.12,.04)
# 空中回転アタック: 跳ぶ → くるくる → ガリガリ3回けずる → 戻って着地
snd('kaiten-jump',.35,lambda m:leap(m,0,.95),-8,1.4,.15,.05)
for i,p in enumerate((1,1.15,1.3)):snd(f'kaiten-spin-{i+1}',.24,lambda m:(flow(m,WV.format(3),0,.17,0,.2+.1*i,((0,1.1*p),(.07,1.8*p),(.17,1.2*p)),((0,400),),((0,1300),(.07,4200*p),(.17,1300)),((0,0),(.07,1),(.17,0)),.1,.2),m.rec(CL2,.07,-6,1.3*p,align='pk',dur=.1)),-9+i,1.4,.12,.04)
for i,p in enumerate((1,1.1,.92,.8)):snd(f'kaiten-hit-{i+1}',.4 if i<3 else .7,lambda m:(body(m,p,-1).rec(B+'rock_breaking_03.ogg',0,-1,1.1*p,dur=.2).rec(TH+'07.wav',0,-3,p),slash(m,0,1.1*p,-4),heavy(m,.9,.05,2) if i==3 else 0),(-3.5,-3.5,-3,-2)[i],1.7,.2,.06)
snd('kaiten-grind',.5,lambda m:(flow(m,TN+'handsaw-sawing-wood-01.ogg',0,.4,0,.1,((0,.9),(.4,.7)),((0,300),),((0,5500),(.4,2500)),((0,1),(.3,.8),(.4,0)),.15,.7,18),flow(m,B+'rock_falling_01.ogg',0,.4,-2,.1,((0,.9),(.4,.6)),((0,200),),((0,4500),(.4,2000)),((0,1),(.4,0)),.2,.6,16)),-7,1.5,.2,.06)
# 雷撃コンボ: 前足に電気 → 3回たたく → 両足で押さえる → まとめてはじける
snd('raicombo-charge',.5,lambda m:[zap(m,t,.06,-7+1.5*i,1.25+.05*i,1000) for i,t in enumerate((0,.12,.22,.3,.36,.41))],-10,1.4,.15,.05)
for i,p in enumerate((1.1,1.22,.98)):snd(f'raicombo-hit-{i+1}',.4,lambda m:(body(m,p,-1).rec(TH+('07.wav','10.wav','04.wav')[i],0,-1,p),zap(m,0,.16,-2,1.1*p)),-3,1.7,.2,.06)
def f(m):body(m,.72,0);heavy(m,.8,.04,2);strike(m,0,.9,0);zap(m,.05,.4,-4,1);grains(m,PEB,.05,.5,9,-7,(.7,1.5),1.2,.12)
snd('raicombo-hit-4',1.15,f,-1.5,1.9,.5,.14)
snd('raicombo-push',.25,lambda m:m.rec(B+'hit_08.ogg',0,0,.75,dur=.14).rec(LEATHER.format(7),0,-3,.9,dur=.12).rec(ST+'gravel.ogg',0,-4,.9,dur=.1),-9,1.4,.12,.04)
# ブリザード: 遠ぼえ → 横なぐりの吹雪 → 埋まる → 最後のひと吹き
snd('blizzard-howl',.75,lambda m:m.rec(K+'howl.ogg',0,0,.9,r=.25).rec(K+'howl.ogg',.03,-9,.6,lp=1800,r=.2),-9,1.4,.8,.25)
def f(m):flow(m,WV.format(4),0,1.45,0,.1,((0,.9),(.5,1.5),(1.45,1.2)),((0,250),),((0,1500),(.45,4800),(1.45,3500)),((0,.05),(.42,.8),(1.1,1),(1.45,0)),.22,.5,4);flow(m,'random-sfx/Hollow_Wind.ogg',0,1.45,-6,.1,((0,1.4),(.5,2),(1.45,1.7)),((0,150),),((0,1400),),((0,.05),(.5,1),(1.45,0)),.3,.5,3);flow(m,AIR,0,1.45,-7,.05,((0,.7),(1.45,.8)),((0,2200),),((0,8500),),((0,.05),(.45,1),(1.1,1),(1.45,0)),.2,.7,9)
snd('blizzard-wind',1.6,f,-7,1.5,.4,.12)
for i,p in enumerate((1,1.12,.9)):snd(f'blizzard-hit-{i+1}',.45,lambda m:(m.rec(B+'hit_08.ogg',0,-1,.7*p,lp=2500).sub(0,-1,190*p,60,.18),puff(m,0,0,.9*p),m.rec(ST+'leaves02.ogg',0,-1,.75*p,dur=.2),grains(m,ICE[:2],.01,.2,4,-13,(.9,1.5),1,.07)),-4,1.6,.2,.07)
snd('blizzard-bury',.6,lambda m:grains(m,[ST+'leaves02.ogg',ST+'gravel.ogg',B+'hit_08.ogg'],0,.45,12,-2,(.5,.9),.9,.13,3),-9,1.4,.2,.06)
def f(m):body(m,.65,0);heavy(m,.75,.036,3);puff(m,0,1,.6);flow(m,WV.format(1),0,.95,1,.42,((0,1.9),(.95,.8)),((0,180),),((0,6500),(.3,3000),(.95,700)),((0,1),(.25,.6),(.95,0)),.2,.4,6);m.rec(B+'glass_breaking_01.ogg',0,-9,.7,lp=6500);grains(m,[ST+'leaves02.ogg']+ICE[:2]+PEB[:2],.04,.8,18,-6,(.6,1.4),1.3,.14)
snd('blizzard-hit-4',1.35,f,-1.5,1.9,.5,.14)
# 突き刺し: 前足で2度かく → 走りこむ → 角がずぶり → かつぎ上げる → 放り投げる
for i,p in enumerate((1,1.1)):snd(f'tsuki-scrape-{i+1}',.3,lambda m:(flow(m,ST+'gravel.ogg',0,.19,0,.05,((0,.8*p),(.19,1.1*p)),((0,300),),((0,4500),),((0,.3),(.06,1),(.19,0)),.15,.4,14),flow(m,TN+'handsaw-knife-scrape-02.wav',0,.17,-5,.1,((0,.5*p),(.17,.7*p)),((0,300),),((0,3500),),((0,.3),(.05,1),(.17,0)))),-9,1.4,.15,.05)
snd('tsuki-dash',.38,lambda m:([m.rec(B+'hit_08.ogg',t,-4+i,.85+.07*i,dur=.09).rec(ST+'gravel.ogg',t,-4+i,1.1+.05*i,dur=.09) for i,t in enumerate((0,.07,.13,.185,.235))],flow(m,WV.format(3),0,.3,-2,.3,((0,.8),(.3,2.3)),((0,300),),((0,1500),(.3,6500)),((0,.1),(.3,1)))),-7,1.5,.12,.04)
def f(m):body(m,.75,1);heavy(m,.8,.12,3);m.rec(B+'rock_breaking_01.ogg',0,-1,.75).rec(R+'blade_03.ogg',0,-5,.7,dur=.15).rec(TH+'07.wav',0,0,.85).rec(B+'metal_hit_02.ogg',0,-7,.9,dur=.12);puff(m,0,-4,.8)
snd('tsuki-hit',1.05,f,-1.5,1.9)
snd('tsuki-lift',.4,lambda m:(m.rec(LEATHER.format(3),0,-3,.7,dur=.25,r=.1).rec(B+'rock_falling_07.ogg',0,-1,.6,dur=.3),growl(m,.02,-6,.85,.25,'grunt_03.ogg')),-9,1.4,.2,.06)
snd('tsuki-toss',.55,lambda m:(m.rec(SW+'9.wav',.06,0,.62,align='pk').rec(CLOTH,.05,-3,.8,align='pk',dur=.25),flow(m,WV.format(2),0,.42,-1,.3,((0,1),(.1,1.9),(.42,.9)),((0,250),),((0,1500),(.1,4800),(.42,900)),((0,.2),(.08,1),(.42,0)))),-7)
# 落雷共鳴: ふみ鳴らすと稲妻が答える(右・左・うしろ)→ 後ろ足で立つ → 大きなひと踏みで1本に重なる
for i,p in enumerate((1,1.1,.9)):snd(f'kyomei-stomp-{i+1}',.35,lambda m:m.rec(B+'hit_06.ogg',0,0,.72*p,dur=.25).rec(B+'rock_hit_01.ogg',0,-3,.6*p).sub(0,0,165*p,54*p,.2).rec(ST+'gravel.ogg',0,-5,.9),-5,1.6,.2,.06)
for i,p in enumerate((1.12,1.25,1)):snd(f'kyomei-hit-{i+1}',.75,lambda m:strike(m,0,p,0),-3,1.7,.4,.13)
snd('kyomei-rear',.3,lambda m:(m.rec(CLOTH,.1,-1,.8,align='pk',dur=.2),flow(m,WV.format(1),0,.2,-2,.3,((0,.7),(.2,1.5)),((0,150),),((0,2500),),((0,.1),(.2,1)))),-10,1.4,.12,.04)
def f(m):body(m,.62,1);heavy(m,.7,.045,3);strike(m,0,.72,2);strike(m,.035,.95,-3);zap(m,.05,.55,-6,.9);grains(m,PEB,.06,.8,14,-6,(.6,1.4),1.3,.14)
snd('kyomei-hit-4',1.7,f,-1,2.1,.8,.18)
# 終狼咆哮: 息を吸う → 巨大な影が立つ → 声の壁が3度
snd('shuro-inhale',.75,lambda m:(m.rec(K+'breath.ogg',0,-1,.6,rev=True,r=.05),flow(m,WV.format(1),0,.65,-1,.2,((0,.5),(.65,1.2)),((0,150),),((0,900),(.65,3000)),((0,.05),(.65,1)),.15,.3,5)),-9,1.4,.3,.1)
snd('shuro-shadow',.7,lambda m:(flow(m,WV.format(1),0,.55,0,.4,((0,.35),(.55,.7)),((0,60),),((0,500),(.55,1200)),((0,.1),(.4,1),(.55,.3)),.15,.4,5),m.rec(K+'monster_07.ogg',.05,-5,.5,lp=1200,dur=.55,r=.2).sub(.05,-3,95,48,.45)),-9,1.5,.6,.2)
for i,p in enumerate((1,.9,.76)):
    def f(m):m.rec(K+'roar_01.ogg',0,-1,.72*p,drive=2,r=.1).rec(K+'monster_04.ogg',0,-3,.62*p,dur=.6,r=.35,drive=1.8).rec(K+'howl.ogg',0,-8,.75*p,r=.3);flow(m,WV.format(1),0,.5,0,.42,((0,1.7*p),(.5,.8*p)),((0,120),),((0,4500),(.5,900)),((0,1),(.5,0)),.15,.5,9);body(m,.8*p,-1);puff(m,0,-1,.7*p);heavy(m,.8*p,.055,1+i) if i else 0
    snd(f'shuro-hit-{i+1}',(.6,.7,1.4)[i],f,(-3,-2.5,-1.5)[i],1.8,(.4,.4,.9)[i],(.12,.12,.2)[i])
# ライジングブースト: 光が足もとから吹き上がる → 飛び出す → 頭でかついで上る → 上ではじける → まっさかさま
snd('rising-charge',.85,lambda m:(flow(m,STM.format(1),0,.74,-3,.05,((0,.6),(.74,1.3)),((0,350),),((0,1500),(.74,5500)),((0,.05),(.4,.5),(.74,1)),.12,.4,10),flow(m,WV.format(4),0,.74,0,.1,((0,.6),(.74,1.5)),((0,120),),((0,900),(.74,3500)),((0,.1),(.74,1)),.15,.35,6),grains(m,PEB,.05,.65,14,-11,(.8,1.6),.6,.07)),-8,1.5,.15,.05)
snd('rising-dash',.3,lambda m:(puff(m,.02,0,.75),flow(m,WV.format(3),0,.2,0,.3,((0,1.2),(.2,2.6)),((0,250),),((0,3500),(.2,8000)),((0,.7),(.2,1))),m.rec(B+'rock_breaking_03.ogg',0,-5,.8,dur=.12)),-6,1.6,.1,.03)
def f(m):body(m,.78,0);heavy(m,.85,.075,2);m.rec(TH+'04.wav',0,-1,.8);puff(m,0,-2,.7)
snd('rising-hit-1',.85,f,-2,1.9)
snd('rising-rise',.5,lambda m:(flow(m,WV.format(3),0,.38,0,.3,((0,1),(.38,2.4)),((0,250),(.38,900)),((0,2500),(.38,8000)),((0,.6),(.2,1),(.38,.2)),.1,.35,7),flow(m,STM.format(2),0,.38,-4,.2,((0,.9),(.38,1.7)),((0,700),),((0,7500),),((0,.6),(.3,1),(.38,0)),.12,.4,12)),-7,1.5,.15,.05)
def f(m):m.click(0,1,1700,16).rec(TH+'04.wav',0,0,.95).rec(B+'hit_01.ogg',0,-1,.8);body(m,.95,-1);puff(m,0,1,.95);m.rec(CLOTH,0,-3,.6,align='pk',dur=.4,r=.2);[m.rec(SW+'9.wav',.05+.05*i,-6-i,1.7-.18*i,align='pk') for i in range(5)];grains(m,PEB+ICE[3:]*0+[S+'paper_02.ogg'],.05,.6,10,-9,(1.2,2.1),1.2,.08)
snd('rising-hit-2',.95,f,-2,1.8,.7,.18)
def f(m):fall(m,0,.68,1);body(m,.6,1);m.rec(B+'rock_breaking_01.ogg',0,-1,.55).rec(S+'slam_03.ogg',0,-1,.6,dur=.5,r=.3);gust(m,0,.9,-5,.7,2000,1,120)
snd('rising-hit-3',1.4,f,-1.5,2,.7,.17)
save_sources()
