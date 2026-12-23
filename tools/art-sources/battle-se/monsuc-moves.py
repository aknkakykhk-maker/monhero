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
save_sources()
