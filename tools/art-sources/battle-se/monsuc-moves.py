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
# 名前の頭を後ろに並べると、その音だけ作る(例: … <出す先> edge- square-)。SEED から後ろの音だけ。前の音は乱数を順に使うので、全部いっしょに作る
ONLY=sys.argv[3:];SEED=False
def snd(name,sec,f,peak=-2,dr=1.6,verb=.4,wet=.12):
    if ONLY and not(SEED and name.startswith(tuple(ONLY))):return
    if SEED:import selib,flowlib,zlib;r=np.random.default_rng(zlib.crc32(name.encode()));selib.RNG=flowlib.RNG=globals()['RNG']=r   # 音ごとに決まった乱数。足しても、ほかの音は変わらない
    m=M('v-'+name,sec);f(m);m.verb(verb,wet).out(peak,dr)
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
# ==== モッチー(mocchi)14技: もちの体。ぺたっ・ぽよーん・びよーんは、水っぽいもちの録音と革のきしみ・布で ====
SL=lambda i:W+f'slime_{i:02d}.ogg';BOOK=RP+'bookFlip1.ogg';FEA=[FW+'arrow-feathers-02.wav',FW+'arrow-feathers-03.wav',TN+'arrow-feathers-01.wav'];LEAF=[ST+'leaves01.ogg',ST+'leaves02.ogg'];CRK=['100-cc0-metal-and-wood-sfx/wood_cracking_0%d.ogg'%i for i in(1,2,3)]
def pon(m,t,p,db=0):return m.rec(S+'plop_01.ogg',t,db,.8*p,dur=.2).rec(CL,t,db-2,.8*p,align='pk',dur=.25).rec(SL(16),t,db-3,.9*p,dur=.2).rec(B+'hit_08.ogg',t,db-4,.8*p,dur=.2).sub(t,db-1,215*p,66*p,.2)
def nobi(m,t,dur,db,p0,p1):   # もち・ゴムがのびる: きしみが、のびるほど高く細かく
    flow(m,LEATHER.format(3),t,dur,db,.1,((0,p0),(dur,p1)),((0,250),),((0,3000),(dur,6000)),((0,.4),(dur*.9,1),(dur,.6)),.2,.55,14);return flow(m,SL(9),t,dur,db-4,.1,((0,.5*p0),(dur,.8*p1)),((0,200),),((0,2500),),((0,.3),(dur,1)),.25,.5,9)
def buru(m,t,n,gap,db,p):     # ぷるぷる・びよよん: 行ったり来たりが、だんだん小さく
    for i in range(n):m.rec(LEATHER.format(7),t,db-2*i,p*(1.25 if i%2 else .95),dur=gap*.8,r=gap*.4).rec(CL2,t+gap*.3,db-4-2*i,1.3*p,align='pk',dur=gap);t+=gap*(1-.03*i)
    return m
def suu(m,dur,db,p=1):return m.rec(K+'breath.ogg',0,db,1.1*p,rev=True,dur=dur,r=.04) and flow(m,AIR,0,dur,db-3,.05,((0,.8*p),(dur,1.6*p)),((0,700),),((0,2500),(dur,6500)),((0,.1),(dur,1)))
def kaze(m,t,dur,db,p=1,up=1):return flow(m,WV.format(3),t,dur,db,.3,((0,1*p),(dur*.5,1.8*p),(dur,(2.2 if up else .9)*p)),((0,300),),((0,1500),(dur*.6,5200),(dur,6000 if up else 1300)),((0,.1),(dur*.5,1),(dur,.7 if up else 0)),.12,.25)
def hana(m,t,dur,n,db,p=1):return grains(m,PAP+FEA[:1]+LEAF[:1],t,dur,n,db,(1.4*p,2.6*p),1.1,.07,5)
# もんた: 息をすう → おなかでぽよーん → 2回はずむ
snd('monta-inhale',.45,lambda m:(suu(m,.4,-1,1.1),nobi(m,.12,.28,-8,.7,1.2)),-9,1.4,.12,.04)
snd('monta-hit',.85,lambda m:(pon(m,0,.72,1),heavy(m,.85,.08,1),puff(m,0,-3,.8),buru(m,.09,4,.09,-7,.85)),-1.8,1.8,.25,.08)
for i,p in enumerate((1,1.18)):snd(f'monta-bounce-{i+1}',.4,lambda m:(pon(m,0,1.05*p,-2*i),m.rec(B+'rock_hit_01.ogg',0,-6-2*i,.8*p),grains(m,PEB,.01,.15,3,-13,(1,1.6),1,.07)),-6-2*i,1.5,.2,.06)
# もちき: 飛びこむ → ぺたっ → 糸を引いてのびる → ぱちんとはがれる → 着地
snd('mochiki-jump',.32,lambda m:kaze(m,0,.26,0,1.05),-9,1.4,.12,.04)
snd('mochiki-hit',.7,lambda m:(body(m,.9,-2),m.rec(SL(4),0,1,.75).rec(SL(16),0,0,.8).rec(SL(2),.01,-3,.9),pon(m,0,.85,-2),heavy(m,.95,.065,1)),-1.8,1.8,.2,.06)
snd('mochiki-peel',.22,lambda m:(nobi(m,0,.16,0,.6,1.5),m.rec(SL(5),0,-4,.8,dur=.16)),-9,1.4,.1,.03)
snd('mochiki-snap',.45,lambda m:(m.click(0,-2).rec(TH+'07.wav',0,-2,1.4,dur=.1).rec(S+'plop_02.ogg',0,0,1.2).rec(SL(12),0,-2,1),buru(m,.03,4,.07,-6,1.15)),-6,1.5,.2,.06)
# ガッチョ: 後ろへしなる → がっちん → 頭がくわんくわん
snd('gaccho-bend',.5,lambda m:nobi(m,0,.42,0,.55,1.35),-9,1.4,.12,.04)
snd('gaccho-hit',.8,lambda m:(body(m,.95,-1),heavy(m,.95,.085,1),m.rec(B+'rock_hit_01.ogg',0,1,.7).rec(B+'wood_hit_03.ogg',0,0,.85).rec('100-cc0-metal-and-wood-sfx/wood_hit_02.ogg',0,-1,.9)),-1.5,1.9,.25,.08)
snd('gaccho-boing',.6,lambda m:buru(m,0,6,.085,0,.95),-10,1.4,.15,.05)
snd('gaccho-bump',.25,lambda m:(m.rec(S+'plop_02.ogg',0,0,.95),nobi(m,0,.1,-6,1,1.6)),-10,1.4,.15,.05)
# ローリンモッチ: 丸まる → ごろごろ → 足をすくう → ほどける
def goro(m,dur,p,r0,r1,db=0):   # もちの玉が地面を転がる: 1回転ごとに、ぽて・ざり
    t=0;i=0
    while t<dur-.03:
        g=1/(r0+(r1-r0)*t/dur);m.rec(B+'hit_08.ogg',t,db-2,.85*p*(1+.05*(i%3)),dur=.1).rec(SL(16),t,db-5,1.1*p,dur=.1).rec(ST+'gravel.ogg',t+g*.45,db-4,1.1*p+.1*(i%2),dur=.08);t+=g;i+=1
    return flow(m,B+'rock_falling_09.ogg',0,dur,db-4,.05,((0,.5*p),(dur,.8*p)),((0,150),),((0,1800),(dur,3200)),((0,.4),(dur*.8,1),(dur,.6)),.15,.4,11)
snd('rolling-curl',.2,lambda m:(m.rec(CL,.05,-1,1.2,align='pk',dur=.14).rec(SL(6),0,-3,1.1,dur=.15)),-10,1.4,.1,.03)
snd('rolling-roll',.5,lambda m:goro(m,.43,1,8,14),-7,1.5,.15,.05)
snd('rolling-hit',.65,lambda m:(body(m,1,-1),pon(m,0,1,-1),heavy(m,1,.055,1),m.rec(ST+'gravel.ogg',0,-3,.9)),-2,1.8,.2,.07)
snd('rolling-uncurl',.3,lambda m:(m.rec(S+'plop_02.ogg',.02,0,.9).rec(CL2,.03,-3,1.1,align='pk')),-10,1.4,.12,.04)
# ぺろりん: 下から上へ、ゆっくりなめ上げる → よだれの糸がぷつん → ぞぞぞっ
snd('perorin-lick',.25,lambda m:(m.rec(SL(5),0,0,1.1,dur=.2),flow(m,SL(9),0,.19,-3,.1,((0,.8),(.19,1.4)),((0,300),),((0,3500),),((0,.3),(.19,1)))),-9,1.4,.1,.03)
snd('perorin-hit',.75,lambda m:(m.rec(SL(4),0,-1,1).rec(W+'splash_14.ogg',0,-4,1.1).rec(B+'hit_08.ogg',0,-3,1).sub(0,-3,230,84,.16),flow(m,SL(7),0,.38,0,.1,((0,.6),(.38,1.25)),((0,250),),((0,3000),(.38,6000)),((0,.7),(.3,1),(.38,.5)),.2,.4,10),flow(m,SL(8),.02,.36,-2,.1,((0,.55),(.36,1.1)),((0,350),),((0,4500),),((0,.5),(.36,1)),.2,.4)),-2.5,1.7,.15,.05)
snd('perorin-snap',.25,lambda m:(m.rec(SL(12),0,0,1.3).rec(TN+'water-drop-02.wav',.03,-4,1.2)),-9,1.4,.15,.05)
snd('perorin-shiver',.55,lambda m:(grains(m,[B+'rock_hit_01.ogg',B+'rock_falling_04.ogg'],0,.42,17,-3,(1.1,1.7),1,.04,6),flow(m,ST+'gravel.ogg',0,.42,-6,.1,((0,1.2),),((0,500),),((0,5000),),((0,1),(.42,0)),.2,.8,20)),-11,1.4,.15,.05)
# ガッチャー: ぺたんこ → 真上へぎゅーん → しりもち
snd('gaccha-flat',.35,lambda m:(m.rec(SL(4),0,0,.9,dur=.25).rec(CL,.03,-3,.9,align='pk',dur=.2),nobi(m,.06,.24,-6,1.2,.6)),-8,1.4,.12,.04)
snd('gaccha-spring',.2,lambda m:(nobi(m,0,.11,-1,.8,2),kaze(m,0,.12,-1,1.3)),-8,1.4,.08,.03)
snd('gaccha-hit',.85,lambda m:(body(m,.8,0),heavy(m,.88,.095,2),m.rec(B+'wood_hit_03.ogg',0,-1,.75).rec(TH+'04.wav',0,-2,.9),kaze(m,.05,.45,-6,.9,0)),-1.5,1.9,.25,.08)
# もっちゃん: ぽん・ぽーん → ぼよーん → しゅるしゅる
for i,p in enumerate((1.15,.92)):snd(f'mocchan-hop-{i+1}',.4,lambda m:(pon(m,0,p,0),nobi(m,.03,.16,-8,.8,1.4)),-8+2*i,1.5,.15,.05)
snd('mocchan-hit',1,lambda m:(pon(m,0,.55,2),body(m,.62,0),heavy(m,.75,.09,3),puff(m,0,-1,.6),buru(m,.1,5,.1,-6,.7)),-1.5,1.9,.3,.09)
snd('mocchan-shrink',.6,lambda m:(flow(m,STM.format(3),0,.5,-1,.1,((0,1.1),(.5,.5)),((0,450),),((0,5500),(.5,1200)),((0,1),(.35,.7),(.5,0)),.18,.5,13),buru(m,.05,6,.07,-7,1.2)),-10,1.4,.12,.04)
# 超ローリンモッチ: 空回り → 飛び出す → 体を駆け上がる3回 → 空から、ぺしゃんこ → ぽんっともどる
snd('chororin-rev',.52,lambda m:(goro(m,.43,1.05,14,26),flow(m,ST+'gravel.ogg',0,.43,-1,.1,((0,.9),(.43,1.6)),((0,400),),((0,4500),(.43,7500)),((0,.2),(.43,1)),.15,.7,19)),-7,1.5,.1,.03)
snd('chororin-dash',.28,lambda m:(kaze(m,0,.21,0,1.2),grains(m,PEB,0,.12,5,-6,(1.1,1.8),1,.07)),-7,1.4,.1,.03)
for i,p in enumerate((.95,1.08,1.22)):snd(f'chororin-hit-{i+1}',.35,lambda m:(body(m,p,-1),pon(m,0,p,-1),m.rec(B+'rock_breaking_03.ogg',0,-5,1.2*p,dur=.12)),-3.2,1.7,.15,.05)
snd('chororin-hit-4',1.05,lambda m:(pon(m,0,.52,1),body(m,.6,1),heavy(m,.7,.055,3),m.rec(SL(4),0,-1,.55).rec(B+'rock_breaking_01.ogg',0,-3,.65),puff(m,0,-1,.6),gust(m,0,.7,-6,.75,2000,1,130)),-1.5,1.9,.4,.11)
snd('chororin-pop',.35,lambda m:(m.rec(S+'plop_01.ogg',0,0,1.25).rec(CL2,0,-3,1.1,align='pk'),buru(m,.03,3,.06,-7,1.3)),-7,1.4,.15,.05)
# 超ガッチョ: どこまでものびる → ぶるぶるこらえる → ばちーん → びよよよん
snd('chogaccho-stretch',.42,lambda m:nobi(m,0,.34,0,.4,1.1),-9,1.4,.12,.04)
snd('chogaccho-strain',.38,lambda m:([m.rec(LEATHER.format(8),.024*i,-1-2*RNG.random(),1.1+.05*i,dur=.03,r=.015) for i in range(13)],nobi(m,0,.31,-3,1.1,1.9)),-9,1.4,.08,.02)
snd('chogaccho-hit',1,lambda m:(body(m,.75,1),heavy(m,.8,.11,3),m.rec(TH+'04.wav',0,1,.65).rec(B+'rock_hit_01.ogg',0,0,.55).rec(B+'wood_hit_03.ogg',0,-1,.65),puff(m,0,-1,.65),kaze(m,.1,.5,-6,.8,0)),-1.2,2,.35,.1)
for i,p in enumerate((.8,.95,1.12)):snd(f'chogaccho-boing-{i+1}',.35,lambda m:(m.rec(LEATHER.format(3),0,-1,.8*p,dur=.1).rec(LEATHER.format(3),.08,-3,1.1*p,dur=.1).rec(CL2,.05,-3,p,align='pk',dur=.14).rec(SL(6),.02,-6,p)),-9-1.5*i,1.4,.12,.04)
# もっさま: 四股をふむ → ぶちかまし → 寄り切り
for i,p in enumerate((.72,.66)):snd(f'mossama-stomp-{i+1}',.6,lambda m:(m.rec(B+'hit_06.ogg',0,0,p,dur=.35).rec(S+'slam_03.ogg',0,-3,.8*p,dur=.3,r=.2).rec(B+'rock_hit_01.ogg',0,-4,.8).sub(0,1,170*p,50,.3),grains(m,PEB,.02,.3,8,-9,(.8,1.6),1.2,.09)),-3.5+i,1.7,.3,.09)
snd('mossama-hit',1,lambda m:(body(m,.6,1),heavy(m,.7,.11,3),m.rec(CL,0,-1,.55,align='pk',dur=.4).rec(TH+'10.wav',0,-1,.65).rec(SL(16),0,-4,.7),puff(m,0,-2,.6)),-1.3,2,.3,.09)
def f(m):
    flow(m,B+'rock_falling_01.ogg',0,.44,0,.05,((0,.5),(.44,.42)),((0,110),),((0,2400),),((0,.5),(.1,1),(.44,.4)),.12,.4,9)
    for i in range(5):m.rec(ST+'gravel.ogg',.088*i,-2,.8+.04*i,dur=.09).rec(B+'hit_08.ogg',.088*i,-6,.65,dur=.09)
snd('mossama-push',.52,f,-6,1.5,.15,.05)
# もっさまん: 飛び立つ → 突っこむ → かかえて上る → 頭からずぼっ → ぽんっと抜ける → きめる
snd('mossaman-takeoff',.5,lambda m:(cloth:=m.rec(CL,.04,0,.9,align='pk',dur=.3).rec(CL2,.12,-3,1,align='pk'),kaze(m,.02,.42,-1,.9)),-7,1.5,.15,.05)
snd('mossaman-dive',.37,lambda m:(kaze(m,0,.3,0,1.25),flow(m,CL,0,.3,-4,.1,((0,.9),(.3,1.6)),((0,300),),((0,4500),),((0,.3),(.3,1)),.2,.6,14)),-6,1.5,.1,.03)
snd('mossaman-hit',.9,lambda m:(body(m,.72,0),heavy(m,.8,.1,2),m.rec(CL,0,-1,.6,align='pk',dur=.4).rec(TH+'10.wav',0,-1,.75),puff(m,0,-2,.75)),-1.6,1.9,.25,.08)
snd('mossaman-lift',.5,lambda m:(kaze(m,0,.42,0,.85),flow(m,CL,0,.42,-5,.1,((0,.8),(.42,1.2)),((0,250),),((0,3500),),((0,.8),(.42,.2)),.2,.6,12)),-8,1.4,.12,.04)
snd('mossaman-stick',.95,lambda m:(fall(m,0,.72,1),m.rec(ST+'mud02.ogg',0,-1,.6).rec(B+'rock_breaking_01.ogg',0,-2,.6).rec(SL(4),0,-5,.6)),-2.5,1.8,.35,.1)
snd('mossaman-pose',.4,lambda m:(m.rec(CL,.05,0,1,align='pk',dur=.25).rec(CL2,.16,-5,.95,align='pk')),-10,1.4,.15,.05)
snd('mossaman-pop',.4,lambda m:(m.rec(S+'plop_01.ogg',0,0,.85).rec(ST+'mud02.ogg',0,-3,1.1),grains(m,PEB,.02,.25,5,-8,(1,1.7),1,.08)),-8,1.4,.15,.05)
# さくら吹雪: くるり → 花びらの帯 → 3回斬る → はらはら
snd('fubuki-spin',.35,lambda m:(kaze(m,0,.27,-1,1,0),hana(m,.03,.25,9,-5)),-10,1.4,.15,.05)
snd('fubuki-flow',.4,lambda m:(kaze(m,0,.31,-2,1.1),hana(m,0,.3,16,-3)),-8,1.4,.15,.05)
for i,p in enumerate((1.1,1.22,.95)):snd(f'fubuki-hit-{i+1}',(.45,.45,.7)[i],lambda m:(slash(m,0,p,1),m.rec(R+f'blade_0{i+1}.ogg',0,-4,p,dur=.2),body(m,1.05*p,-4),hana(m,.02,.3,8,-7),heavy(m,1,.04,1) if i==2 else 0),(-3.2,-3.2,-2)[i],1.7,.2,.07)
snd('fubuki-scatter',1,lambda m:(hana(m,0,.9,24,-2,.9),gust(m,0,.8,-7,.9,2600)),-13,1.4,.4,.12)
# 枝垂ざくら: 枝がめきめきのびる → たれる → しばる → 3回しめる → 落とす
snd('shidare-sprout',.45,lambda m:([m.rec(CRK[i%3],.06*i,-1-.5*(i%2),.8+.09*i,dur=.09) for i in range(6)],flow(m,ST+'leaves01.ogg',0,.38,-4,.05,((0,.6),(.38,1.1)),((0,400),),((0,5000),),((0,.2),(.38,1)))),-8,1.4,.15,.05)
snd('shidare-droop',.45,lambda m:(grains(m,LEAF,0,.38,14,-1,(.9,1.7),1,.09,4),hana(m,0,.38,10,-6)),-10,1.4,.15,.05)
snd('shidare-bind',.16,lambda m:(m.rec(LEATHER.format(2),0,-1,1.5,dur=.09).rec(SW+'9.wav',.03,0,1.2,align='pk',dur=.08)),-9,1.4,.08,.02)
for i,p in enumerate((1,1.1,.92)):snd(f'shidare-hit-{i+1}',.5,lambda m:(body(m,p,-2),m.rec(LEATHER.format(4),0,0,.9*p,dur=.2).rec(CRK[i],0,-1,.8*p).rec(B+'wood_breaking_04.ogg',0,-2,.95*p,dur=.2),heavy(m,p,.06,1) if i==0 else 0,hana(m,.02,.3,7,-9)),-2.6,1.7,.2,.06)
snd('shidare-release',.35,lambda m:(m.rec(SW+'9.wav',.04,-1,.95,align='pk'),grains(m,LEAF,0,.25,8,-3,(1,1.8),1,.08)),-10,1.4,.12,.04)
# 宵闇ざくら: 夜のとばり → 満月 → 闇に消える → 音もなく一筋 → 大輪がひらく
snd('yoiyami-night',.6,lambda m:(cloth:=m.rec(CL,.12,-1,.45,align='pk',dur=.4,r=.2),flow(m,WV.format(1),0,.5,-2,.4,((0,.8),(.5,.35)),((0,70),),((0,1300),(.5,300)),((0,.3),(.15,1),(.5,0)))),-9,1.4,.5,.16)
snd('yoiyami-moon',.5,lambda m:flow(m,WV.format(2),0,.42,0,.3,((0,.5),(.42,.9)),((0,200),),((0,900),(.42,2200)),((0,.05),(.3,1),(.42,0)),.12,.2),-14,1.3,.5,.18)
snd('yoiyami-vanish',.4,lambda m:(flow(m,AIR,0,.28,0,.1,((0,1.3),(.28,.6)),((0,900),),((0,6500),(.28,1200)),((0,1),(.28,0))),hana(m,0,.2,5,-8)),-13,1.3,.3,.1)
snd('yoiyami-hit-1',.5,lambda m:(m.click(0,-3,3500,6).rec(R+'blade_01.ogg',0,0,1.25,dur=.25,r=.18).rec(SW+'9.wav',0,-3,1.7,align='pk').sub(0,-6,240,110,.1)),-4.5,1.5,.5,.16)
snd('yoiyami-hit-2',1.4,lambda m:(body(m,.8,0),heavy(m,.85,.0,2),m.rec(CL,0,0,.6,align='pk',dur=.5,r=.3).rec(R+'blade_02.ogg',0,-4,.7),puff(m,0,0,.75),gust(m,0,1,-2,1.1,5500,3,300),hana(m,.02,1.1,30,-5,.9)),-1.5,1.9,.6,.16)
# ==== ピクシー・ミア(pixie)17技: 小さくて軽い体。羽・指先・細い息。稲妻は名前がそう言う技だけ ====
def hane(m,t,db,p=1):return m.rec(FEA[int(RNG.integers(3))],t,db,1.2*p,align='pk',dur=.14,r=.08).rec(CL2,t,db-3,1.35*p,align='pk',dur=.12)
def beamgo(m,dur,p,db=0,st=1,thick=0):   # 光線: 細く強い息が前へ。thick で太い風を足す。終わりの 0.12 秒で細くなる
    e=max(.05,dur-.12);flow(m,STM.format(st),0,dur,db,.12,((0,1.5*p),(.06,1.15*p),(dur,.85*p)),((0,800*p),(.1,1300*p),(dur,900*p)),((0,8000),(dur,4200)),((0,1),(.08,.75),(e,.7),(dur,0)),.13,.42,13);puff(m,0,db-2,1.2*p)
    if thick:flow(m,WV.format(3 if thick<2 else 1),0,dur,db-3+thick,.4,((0,1*p),(.15,1.7*p),(dur,1*p)),((0,160),),((0,1500),(.15,3200),(dur,900)),((0,.4),(.14,1),(e,.9),(dur,0)),.18,.4,8)
    return m
def tama(m,dur,db,p,f1=5500):   # 光の玉が育つ: まわりの空気が細かく集まる
    return flow(m,AIR,0,dur,db,.05,((0,.6*p),(dur,1.5*p)),((0,500),(dur,1500)),((0,1800),(dur,f1)),((0,.05),(dur*.6,.5),(dur,1)),.18,.5,11) is not None and grains(m,PAP+PEB[:2],.02,dur*.9,int(9+dur*14),db-7,(1.6,2.8),.6,.04,6)
snd('harite-swing',.18,lambda m:m.rec(SW+'9.wav',.06,0,1.3,align='pk').rec(CL2,.05,-5,1.5,align='pk',dur=.08),-9,1.4,.08,.02)
snd('harite-hit',.55,lambda m:(m.click(0,1,2200,9).rec(TH+'04.wav',0,1,1.25).rec(TH+'07.wav',0,-1,1.35).rec(B+'hit_10.ogg',0,-1,1.2),body(m,1.2,-4),heavy(m,1.2,.063,0)),-1.8,1.8,.35,.12)
# サンダー(小さな雨雲から、ちょんと1本)
snd('thunder-cloud',.42,lambda m:(m.rec(S+'plop_02.ogg',0,-3,.6),flow(m,THU,0,.34,0,.03,((0,1),(.34,1.4)),((0,150),),((0,1500),),((0,.3),(.2,1),(.34,.5)),.15,.4)),-11,1.4,.2,.06)
snd('thunder-spark',.2,lambda m:zap(m,0,.15,0,1.5,1500),-13,1.3,.08,.02)
snd('thunder-hit',.8,lambda m:(strike(m,0,1.4,0),body(m,1.1,-3),heavy(m,1.1,.055,0)),-2.2,1.7,.3,.1)
# レイ(1本だけ、まっすぐ)
snd('ray1-charge',.42,lambda m:tama(m,.36,0,1.2),-12,1.3,.1,.03)
snd('ray1-hit',.6,lambda m:(m.click(0,0,3000,7).rec(TH+'07.wav',0,-1,1.4),body(m,1.15,-3),beamgo(m,.26,1.45,-1,2),heavy(m,1.2,.05,0),grains(m,PAP,.03,.3,6,-11,(1.6,2.6),1.2,.05)),-2,1.7,.25,.08)
# ハイキック → けんけん3回
snd('highkick-step',.25,lambda m:(m.rec(FW+'boots-leather-step-02.wav',0,0,1.4,dur=.13).rec(ST+'gravel.ogg',0,-5,1.5,dur=.09),hane(m,.08,-4)),-10,1.4,.1,.03)
snd('highkick-whip',.18,lambda m:m.rec(SW+'9.wav',.08,0,1,align='pk').rec(CL,.07,-5,1.4,align='pk',dur=.1),-8,1.4,.08,.02)
snd('highkick-hit',.75,lambda m:(body(m,1,-1),heavy(m,1.05,.08,1),m.rec(TH+'10.wav',0,0,1.05).rec(B+'hit_05.ogg',0,-2,.9).rec(SW+'3.wav',.03,-5,1.1,align='pk')),-1.6,1.8,.25,.08)
for i,p in enumerate((1,1.1,1.2)):snd(f'highkick-hop-{i+1}',.3,lambda m:m.rec(B+'rock_hit_01.ogg',0,-1-i,.7*p).rec(B+'hit_08.ogg',0,-2-i,.7*p,dur=.13).rec(ST+'gravel.ogg',0,-4-i,p,dur=.1).sub(0,-4-i,170*p,62,.12),-7-1.5*i,1.5,.15,.05)
# ライトニング(手から飛ぶ稲妻)
snd('light-gather',.45,lambda m:zap(m,0,.38,0,1.25,1000),-13,1.3,.1,.03)
snd('light-sweep',.24,lambda m:(m.rec(SW+'9.wav',.06,0,1.1,align='pk'),zap(m,.04,.13,-2,1.4)),-8,1.4,.1,.03)
snd('light-hit',.9,lambda m:(strike(m,0,1.2,1),body(m,1.05,-2),heavy(m,1.05,.068,1)),-1.8,1.8,.35,.11)
snd('light-ground',.45,lambda m:(m.rec(B+'rock_breaking_03.ogg',0,-1,1),zap(m,0,.25,-2,1),grains(m,PEB,.02,.25,5,-8,(.9,1.6),1,.09)),-9,1.4,.15,.05)
# メガレイ(太い光線で、ずるずる押す)
snd('mega-charge',.52,lambda m:(tama(m,.47,0,1),flow(m,WV.format(3),0,.47,-4,.2,((0,.6),(.47,1.4)),((0,180),),((0,1000),(.47,3000)),((0,.05),(.47,1)))),-9,1.4,.1,.03)
snd('mega-fire',.68,lambda m:beamgo(m,.6,1,0,1,1),-5,1.6,.12,.04)
snd('mega-hit',.85,lambda m:(body(m,.9,0),heavy(m,.95,.036,1),puff(m,0,-1,.9),flow(m,ST+'gravel.ogg',.04,.42,-6,.1,((0,.8),(.42,.6)),((0,250),),((0,3800),(.42,1500)),((0,1),(.42,0)),.2,.45,11)),-1.8,1.8,.25,.08)
snd('mega-puff',.4,lambda m:(puff(m,0,0,1.3),hane(m,.05,-7)),-13,1.3,.15,.05)
# なげキッス
snd('nagekiss-kiss',.25,lambda m:m.rec(SL(12),0,-2,1.7,hp=900,dur=.07,r=.03).rec(K+'spit_03.ogg',.012,-5,2.0,hp=1200,dur=.07,r=.04).rec(S+'plop_02.ogg',.05,-1,2,dur=.08,r=.05),-10,1.4,.15,.05)
snd('nagekiss-throw',.4,lambda m:(flow(m,AIR,0,.31,0,.1,((0,1.2),(.31,.8)),((0,700),),((0,4500),(.31,2000)),((0,.2),(.08,1),(.31,.2)),.25,.4,6),hana(m,.03,.26,7,-8,1.1)),-12,1.3,.15,.05)
snd('nagekiss-hit',.75,lambda m:(m.rec(SL(16),0,0,1.2).rec(S+'plop_01.ogg',0,0,1.05).rec(CL,0,-3,1.1,align='pk',dur=.2).rec(B+'hit_08.ogg',0,-3,1).sub(0,-2,235,88,.18),m.rec(B+'hit_08.ogg',.18,-5,.55,lp=900).sub(.18,-5,130,62,.15).rec(B+'hit_08.ogg',.32,-9,.5,lp=700).sub(.32,-9,115,58,.15),hana(m,.03,.5,12,-9,1.1)),-2.4,1.6,.25,.08)
snd('nagekiss-melt',.6,lambda m:(nobi(m,0,.46,-1,1.2,.8),hana(m,.05,.4,6,-9)),-14,1.3,.15,.05)
# ヒールレイド: 羽ばたく → 足を振り上げる → かかと落とし
snd('heel-fly',.32,lambda m:(hane(m,.05,-1,.9),hane(m,.16,0,1),kaze(m,0,.26,-3,1.1)),-9,1.4,.1,.03)
snd('heel-raise',.24,lambda m:(m.rec(CL2,.07,-1,1.1,align='pk'),flow(m,AIR,0,.19,-3,.1,((0,.8),(.19,1.5)),((0,700),),((0,5000),),((0,.1),(.19,1)))),-11,1.3,.08,.02)
snd('heel-drop',.13,lambda m:m.rec(SW+'9.wav',.07,0,.85,align='pk'),-8,1.4,.06,.02)
snd('heel-hit',.95,lambda m:(body(m,.82,0),heavy(m,.88,.09,3),m.rec(FW+'boots-leather-step-04.wav',0,-2,.8,dur=.12).rec(TH+'07.wav',0,0,.95).rec(B+'rock_breaking_01.ogg',0,-3,.85)),-1.5,1.9,.3,.09)
# バン(指の鉄砲)
snd('ban-aim',.3,lambda m:(m.rec(CL2,.04,-2,1.4,align='pk',dur=.1).rec(LEATHER.format(7),.1,-3,1.8,dur=.06)),-14,1.3,.08,.02)
snd('ban-shot',.35,lambda m:(m.click(0,1,1600,14).rec(TH+'04.wav',0,0,1.4).rec(B+'hit_05.ogg',0,-1,1.1),puff(m,0,-1,1.5),m.rec(SW+'9.wav',.02,-3,1.7,align='pk')),-4,1.6,.35,.13)
snd('ban-hit',.75,lambda m:(body(m,1,0),heavy(m,1,.108,2),m.rec(TH+'07.wav',0,0,1.15).rec(B+'rock_breaking_03.ogg',0,-2,1.1)),-1.6,1.8,.25,.08)
snd('ban-blow',.35,lambda m:m.rec(AIR2,.03,0,1.7,align='pk',dur=.25,r=.2),-15,1.3,.1,.03)
# ギガレイ: 浮かぶ → 玉をかかげる → 光線が地面をなめる → 次々ふき上がる
snd('giga-charge',.52,lambda m:(tama(m,.43,-1,.9),flow(m,WV.format(1),0,.43,-1,.2,((0,.6),(.43,1.3)),((0,110),),((0,900),(.43,3000)),((0,.05),(.43,1))),hane(m,.06,-6),hane(m,.2,-6)),-8,1.4,.1,.03)
snd('giga-fire',.95,lambda m:beamgo(m,.86,.85,0,5,2),-5,1.7,.15,.05)
snd('giga-erupt-1',.4,lambda m:(m.rec(B+'rock_breaking_03.ogg',0,-1,.9).rec(B+'hit_08.ogg',0,-2,.7),puff(m,0,-2,1),grains(m,PEB,.01,.25,6,-6,(.8,1.6),1.1,.09)),-6,1.5,.15,.05)
snd('giga-erupt-2',.4,lambda m:(m.rec(B+'rock_breaking_02.ogg',0,-1,1.1,dur=.25).rec(B+'hit_06.ogg',0,-3,.8,dur=.2),puff(m,0,-2,.9),grains(m,PEB,.01,.25,6,-6,(.7,1.4),1.1,.09)),-5,1.5,.15,.05)
for i,p in enumerate((.85,.95,.75)):snd(f'giga-hit-{i+1}',(.5,.45,.95)[i],lambda m:(body(m,p,0),puff(m,0,-1,p),m.rec(B+'rock_breaking_03.ogg',0,-3,p),heavy(m,.85*p,.054,1+(i==2)*2) if i!=1 else 0),(-2.4,-2.8,-1.7)[i],1.8,.25,.08)
# 投げ飛ばし: つかむ → ぶんぶん2周 → 手をはなす → 頭から
snd('nage-grab',.35,lambda m:(m.rec(TH+'07.wav',0,-2,1.1,dur=.12).rec(CL,0,0,1,align='pk',dur=.2).rec(LEATHER.format(2),.02,-3,1,dur=.2),body(m,1.1,-3)),-3.5,1.6,.15,.05)
for i,p in enumerate((.95,1.15)):snd(f'nage-swing-{i+1}',.34,lambda m:(flow(m,WV.format(2),0,.27,0,.25,((0,.9*p),(.14,1.7*p),(.27,1*p)),((0,220),),((0,1000),(.14,4300*p),(.27,900)),((0,.1),(.14,1),(.27,.1)),.08,.2),m.rec(CL,.13,-4,.8*p,align='pk',dur=.2)),-7+i,1.4,.12,.04)
snd('nage-release',.4,lambda m:(m.rec(SW+'9.wav',.04,0,.75,align='pk'),kaze(m,0,.32,-2,1,0)),-7,1.4,.12,.04)
snd('nage-crash',1.1,lambda m:(fall(m,0,.75,1),body(m,.7,0),m.rec(B+'rock_breaking_01.ogg',0,0,.65).rec(S+'slam_03.ogg',0,-2,.7,dur=.4,r=.3)),-1.6,1.9,.45,.13)
# ギガサンダー: 雲を呼ぶ → 1歩ずつ近づく → 柱
snd('gigathunder-clouds',.65,lambda m:(flow(m,THU,0,.55,0,.02,((0,.7),(.55,1)),((0,70),),((0,700),(.55,1800)),((0,.1),(.55,1)),.15,.4,7),flow(m,WV.format(4),0,.55,-5,.2,((0,.6),(.55,1.1)),((0,200),),((0,1500),),((0,.1),(.55,1)))),-8,1.5,.2,.07)
for i,p in enumerate((1.45,1.3,1.15)):snd(f'gigathunder-step-{i+1}',.42,lambda m:(m.click(0,0,1700,14).rec(E_+'hit.ogg',0,-2,1.2*p,dur=.2,r=.15).rec(B+'breaking_02.ogg',0,-1,p,dur=.18).rec(B+'rock_breaking_03.ogg',0,-4,p),zap(m,0,.14,-3,1.2*p),m.sub(0,-3,200*p,60,.15)),-7+1.5*i,1.6,.2,.07)
snd('gigathunder-hit-1',1.1,lambda m:(body(m,.75,0),strike(m,0,.8,2),heavy(m,.8,.07,2)),-1.5,2,.5,.15)
snd('gigathunder-hit-2',.7,lambda m:(body(m,.9,-1),strike(m,0,1.02,0)),-3.5,1.8,.3,.1)
snd('gigathunder-pillar',.55,lambda m:(zap(m,0,.43,0,.9,400),flow(m,WV.format(3),0,.43,-2,.3,((0,1.6),(.43,1)),((0,300),),((0,6000),(.43,2000)),((0,1),(.43,0)))),-8,1.5,.15,.05)
# ビッグバン: 小さな光 → 押し出す → 針の先に縮む → しずまる → まんまるくふくらむ
snd('bigbang-born',.4,lambda m:tama(m,.33,0,1.5,7000),-15,1.3,.15,.05)
snd('bigbang-push',.42,lambda m:flow(m,WV.format(2),0,.34,0,.3,((0,.7),(.34,.95)),((0,250),),((0,1600),(.34,2600)),((0,.1),(.15,1),(.34,.4)),.15,.3,5),-12,1.3,.2,.07)
snd('bigbang-shrink',.13,lambda m:flow(m,AIR,0,.09,0,.1,((0,.9),(.09,2.2)),((0,600),(.09,2500)),((0,5000),(.09,9000)),((0,.4),(.085,1),(.09,.2)),.05,.2),-8,1.4,.04,.01)
def f(m):body(m,.55,1);heavy(m,.65,.1,3);m.rec(CL,0,0,.38,align='pk',dur=.7,r=.45).rec(TH+'04.wav',0,-1,.6);puff(m,0,1,.45);flow(m,WV.format(1),0,1.2,1,.42,((0,1.7),(.4,1),(1.2,.5)),((0,90),),((0,5500),(.35,2200),(1.2,500)),((0,.9),(.12,1),(.5,.5),(1.2,0)),.15,.35,6);grains(m,PEB,.12,1,16,-9,(.6,1.4),1.2,.14)
snd('bigbang-hit',1.8,f,-1,2.1,.9,.2)
# ギガライトニング: 天へのぼる → 稲妻をにぎって槍に → 投げ下ろす → 立つ → 空じゅうの稲妻が落ちる
snd('gigalight-fly',.32,lambda m:(hane(m,.04,-2,.85),hane(m,.14,-1,.95),kaze(m,0,.27,-1,1)),-9,1.4,.1,.03)
snd('gigalight-spear',.65,lambda m:(zap(m,0,.58,0,1.1,800),flow(m,WV.format(3),0,.58,-5,.2,((0,.6),(.58,1.5)),((0,250),),((0,1500),(.58,5000)),((0,.05),(.58,1)))),-9,1.5,.1,.03)
snd('gigalight-throw',.22,lambda m:(kaze(m,0,.14,0,1.5),zap(m,0,.14,-4,1.4)),-6,1.5,.06,.02)
snd('gigalight-hit-1',.75,lambda m:(body(m,.85,0),heavy(m,.88,.08,2),m.rec(R+'blade_03.ogg',0,-3,.7,dur=.2).rec(B+'rock_breaking_01.ogg',0,-2,.8),zap(m,0,.3,-3,1)),-1.8,1.9,.25,.08)
for i,p in enumerate((1.2,1.05)):snd(f'gigalight-hit-{i+2}',.65,lambda m:(strike(m,0,p,1),body(m,p,-3)),-3,1.8,.25,.08)
snd('gigalight-hit-4',1.6,lambda m:(body(m,.65,0),strike(m,0,.68,2),strike(m,.03,.9,-3),heavy(m,.7,.05,3),zap(m,.05,.5,-6,.9)),-1.2,2.1,.7,.17)
# ファイトクラウド: 飛びかかる → もうもうの中で6発 → 晴れる → 手をぱんぱん
snd('fight-jump',.32,lambda m:(hane(m,.05,-3),kaze(m,0,.26,0,1.3)),-9,1.4,.08,.02)
for i in range(6):
    p=(1.1,.95,1.2,1.02,1.28,.85)[i];snd(f'fight-hit-{i+1}',.35 if i<5 else .7,lambda m:(body(m,p,-2),m.rec((TH+'07.wav',TH+'10.wav',B+'hit_10.ogg',B+'wood_hit_03.ogg',TH+'04.wav',TH+'10.wav')[i],0,0,p).rec((CL2,ST+'gravel.ogg',S+'plop_02.ogg',B+'rock_hit_01.ogg',CL2,CL)[i],0,-3,1.1*p,dur=.18),heavy(m,.9,.04,2) if i==5 else 0),-3.2 if i<5 else -2,1.7,.12,.04)
def f(m):
    flow(m,WV.format(4),0,.8,-1,.1,((0,1.1),(.8,.9)),((0,180),),((0,2200),),((0,.5),(.1,1),(.6,.9),(.8,0)),.25,.6,7)
    for i in range(14):t=.055*i+.02*RNG.random();m.rec([CL2,ST+'gravel.ogg',CL,LEATHER.format(7),B+'rock_falling_04.ogg'][i%5],t,-4-3*RNG.random(),.9+.6*RNG.random(),dur=.1)
snd('fight-brawl',.92,f,-8,1.5,.15,.05)
snd('fight-clear',.45,lambda m:gust(m,0,.38,0,1.1,3500),-14,1.3,.15,.05)
for i,p in enumerate((1.3,1.42)):snd(f'fight-dust-{i+1}',.2,lambda m:m.rec(TH+'04.wav',0,0,p,dur=.09).rec(B+'hit_10.ogg',0,-4,1.2*p,dur=.07),-11,1.4,.2,.08)
# コズミックバン: 星の海がひらく → 星が吸いこまれる → 輪になってはじける
STAR=[B+'rock_hit_01.ogg','100-cc0-metal-and-wood-sfx/wood_hit_02.ogg',B+'glass_hit_02.ogg']
snd('cosmic-open',.65,lambda m:(flow(m,WV.format(1),0,.55,0,.3,((0,.4),(.55,.9)),((0,90),),((0,900),(.55,3500)),((0,.05),(.4,1),(.55,.4)),.1,.25,4),grains(m,STAR[1:],.1,.42,9,-16,(1.4,2.2),1,.05)),-10,1.4,.5,.17)
def f(m):
    for i in range(7):t=.12*i;flow(m,WV.format(3),t,.22,-3+.3*i,.15+.1*i,((0,1.4),(.22,2+.1*i)),((0,500),),((0,2500),(.22,6500)),((0,.05),(.19,1),(.22,0)),.08,.2)
    flow(m,WV.format(1),0,.92,-4,.3,((0,.6),(.92,1.3)),((0,100),),((0,900),(.92,2500)),((0,.2),(.8,1),(.92,0)))
snd('cosmic-stars',1,f,-8,1.5,.25,.08)
for i,p in enumerate((1.05,1.15,.95)):snd(f'cosmic-hit-{i+1}',.45,lambda m:(body(m,p,-1),m.rec(B+'rock_breaking_03.ogg',0,-1,1.15*p,dur=.2).rec(TH+'07.wav',0,-2,1.1*p),puff(m,0,-3,1.1*p),grains(m,STAR,.02,.25,5,-11,(1.1,1.9),1.1,.05)),-3,1.7,.2,.07)
snd('cosmic-hit-4',.9,lambda m:(body(m,.88,-1),m.rec(B+'rock_breaking_03.ogg',0,-2,.9),puff(m,0,-2,.9)),-3,1.7,.2,.07)
def f(m):body(m,.62,1);heavy(m,.72,.045,3);m.rec(TH+'04.wav',0,0,.7).rec(CL,0,-2,.5,align='pk',dur=.5,r=.3);puff(m,0,0,.6);gust(m,0,1,0,1.2,6000,2,200);[m.rec(SW+'9.wav',.05+.045*i,-6-i,1.5-.13*i,align='pk') for i in range(6)];grains(m,STAR+PEB,.05,.9,18,-9,(.9,1.9),1.2,.09)
snd('cosmic-hit-5',1.5,f,-1.2,2,.8,.19)
# アストラルレイ: 星を5つ置く → 線で結ぶ → いちばん太い光
for i,p in enumerate((1,1.08,1.17)):snd(f'astral-star-{i+1}',.22,lambda m:(m.rec('100-cc0-metal-and-wood-sfx/wood_hit_02.ogg',0,-1,2*p,dur=.05).rec(B+'rock_hit_01.ogg',0,-3,1.4*p),m.rec(B+'glass_hit_02.ogg',0,-13,.85*p,dur=.06),flow(m,AIR,0,.12,-9,.1,((0,1.5),),((0,1500),),((0,8000),),((0,1),(.12,0)))),-12,1.3,.35,.12)
snd('astral-link',.45,lambda m:([m.rec(SW+'9.wav',.03+.062*i,-4+i,1.4+.09*i,align='pk') for i in range(5)],flow(m,WV.format(1),0,.36,-1,.3,((0,.6),(.36,1.5)),((0,120),),((0,900),(.36,4000)),((0,.05),(.36,1)))),-7,1.5,.2,.07)
snd('astral-fire',.95,lambda m:(beamgo(m,.85,.72,0,1,2),flow(m,WV.format(4),0,.85,0,.2,((0,1),(.2,1.5),(.85,.9)),((0,80),),((0,900),(.2,1900),(.85,600)),((0,.4),(.2,1),(.73,.9),(.85,0)),.18,.4,6),grains(m,STAR+PAP,.05,.75,16,-13,(1.3,2.3),1,.05)),-4,1.8,.2,.07)
for i,p in enumerate((.82,.92,.75)):snd(f'astral-hit-{i+1}',.45,lambda m:(body(m,p,0),puff(m,0,-1,p),heavy(m,.85*p,.05,1)),-2.8,1.8,.2,.06)
snd('astral-hit-4',.45,lambda m:(body(m,.86,0),puff(m,0,-1,.8),m.rec(TH+'10.wav',0,-2,.85)),-3,1.8,.2,.06)
def f(m):body(m,.52,1);heavy(m,.62,.04,3);m.rec(TH+'04.wav',0,0,.6).rec(B+'rock_breaking_01.ogg',0,-3,.55);puff(m,0,1,.45);gust(m,0,1.1,1,.95,6000,1,120);[m.rec(SW+'9.wav',.05+.05*i,-5-i,1.35-.12*i,align='pk') for i in range(6)];grains(m,STAR+PEB,.05,1,18,-9,(.8,1.8),1.2,.1)
snd('astral-hit-5',1.7,f,-1,2.1,.9,.2)
SEED=True   # ここから後ろは、音ごとに乱数が決まっている
# ==== 剣士モッチー(kenshi)18技: 青い剣と黒い剣。刃の録音が主役で、技ごとに速さ・重さ・残る物を変える ====
BL=lambda i:R+f'blade_0{i}.ogg';DRAW=['rpg-sound-pack/sword-unsheathe2.wav','rpg-sound-pack/sword-unsheathe5.wav',FW+'knife-sheathe-02.wav']
def ken(m,t,p,db=0,b=1):   # ひと太刀: 刃 + 空を切る音 + 切れた所
    return m.rec(BL(b),t,db-1,p,dur=.22,r=.14).rec(SW+'9.wav',t,db-2,1.25*p,align='pk').rec(TH+'07.wav',t,db-4,1.25*p,dur=.1).rec(B+'rock_breaking_03.ogg',t,db-6,1.4*p,dur=.1)
def nuku(m,t,db,p=1,i=0):return m.rec(DRAW[i],t,db,p,hp=500,dur=.3,r=.15)
def kachi(m,t,db,p=1):return m.rec(B+'metal_hit_01.ogg',t,db,p,dur=.08,r=.05).rec('100-cc0-metal-and-wood-sfx/wood_hit_02.ogg',t,db-2,1.6*p,dur=.05)
# エッジもんた: 剣を立てる → つばぜりで押しこむ → はらう
snd('edge-draw',.4,lambda m:(nuku(m,0,0,.95),m.rec(ST+'gravel.ogg',.02,-8,1)),-10,1.4,.15,.05)
snd('edge-hit',.8,lambda m:(body(m,.82,0),heavy(m,.88,.07,2),m.rec(BL(2),0,-4,.8,dur=.2).rec(CL,0,-3,.8,align='pk',dur=.25).rec(SL(16),0,-5,.8)),-1.6,1.8,.22,.07)
snd('edge-scrape',.45,lambda m:(flow(m,FW+'sword-table-leg-scrape-01.ogg',0,.34,-2,.1,((0,.75),(.34,.95)),((0,500),),((0,5000),),((0,.5),(.1,1),(.34,.2)),.15,.5,13),flow(m,B+'rock_falling_09.ogg',0,.34,-1,.05,((0,.6),(.34,.5)),((0,150),),((0,2600),),((0,.8),(.34,.2)),.15,.4,10)),-8,1.4,.12,.04)
snd('edge-flick',.3,lambda m:m.rec(SW+'9.wav',.03,0,1.15,align='pk').rec(BL(3),.02,-5,1.3,dur=.15),-9,1.4,.15,.05)
# もちき・リープ: 地をけって、すれちがいざまに胴を1本
snd('leap-dash',.3,lambda m:(kaze(m,0,.23,0,1.25),grains(m,PEB,0,.15,6,-6,(1.1,1.8),1,.07)),-7,1.4,.08,.02)
snd('leap-hit',.7,lambda m:(ken(m,0,1.05,1,1),body(m,1.05,-3),heavy(m,1.05,.063,1)),-1.8,1.8,.25,.08)
snd('leap-spin',.55,lambda m:[flow(m,WV.format(2+i%2),.13*i,.2,-1-2*i,.2+.1*i,((0,1.5-.1*i),(.2,1)),((0,350),),((0,1200),(.09,3600-400*i),(.2,900)),((0,0),(.09,1),(.2,0)),.1,.2) for i in range(3)],-9,1.4,.12,.04)
# エアリアルもっちゃん: 跳ぶ → 2回転 → まっすぐ斬り下ろす
snd('aerial-jump',.32,lambda m:leap(m,0,1.1),-9,1.4,.12,.04)
for i,p in enumerate((1.05,1.25)):snd(f'aerial-flip-{i+1}',.22,lambda m:(flow(m,WV.format(3),0,.16,0,.2+.2*i,((0,1.1*p),(.08,1.8*p),(.16,1.2*p)),((0,400),),((0,1300),(.08,4300*p),(.16,1300)),((0,0),(.08,1),(.16,0)),.1,.2),m.rec(BL(3),.06,-10,1.4*p,dur=.08)),-9+i,1.4,.1,.03)
snd('aerial-hit',.95,lambda m:(ken(m,0,.85,1,2),body(m,.8,0),heavy(m,.85,.077,3),m.rec(B+'rock_breaking_01.ogg',0,-2,.8)),-1.5,1.9,.3,.09)
# ソニック・リープ: 斬った時は、ほとんど鳴らない → おくれて音の輪が3つ
snd('sonic-leap',.2,lambda m:kaze(m,0,.12,0,1.7),-9,1.4,.05,.01)
snd('sonic-hit-1',.3,lambda m:m.click(0,-3,4000,5).rec(BL(3),0,-2,1.6,dur=.1,r=.07).rec(SW+'9.wav',0,-6,2,align='pk'),-7,1.4,.3,.1)
def f(m):
    for i,t in enumerate((0,.085,.17)):p=1-.12*i;body(m,.75*p,-1.5*i,t);puff(m,t,-1-2*i,.8*p);flow(m,WV.format(1),t,.3,-3-2*i,.42,((0,1.6*p),(.3,.8)),((0,120),),((0,3500),(.3,800)),((0,1),(.3,0)),.1,.3)
    heavy(m,.8,.02,3)
snd('sonic-hit-2',1.1,f,-1.4,1.9,.5,.14)
# ガッチョスラント: 頭突き → ななめに斬る → 体がずるっとずれる → ぱちんと戻る
snd('slant-hit-1',.4,lambda m:(body(m,1,-1),m.rec(B+'rock_hit_01.ogg',0,0,.75).rec(B+'wood_hit_03.ogg',0,-1,.95)),-2.8,1.7,.15,.05)
snd('slant-hit-2',.8,lambda m:(ken(m,0,.92,1,3),body(m,.9,-1),heavy(m,.92,.03,2)),-1.7,1.9,.25,.08)
snd('slant-slide',.5,lambda m:(flow(m,B+'rock_falling_07.ogg',0,.36,0,.05,((0,.5),(.36,.4)),((0,150),),((0,2500),),((0,.3),(.2,1),(.36,.5)),.12,.4,9),nobi(m,.05,.3,-6,.6,.9)),-9,1.4,.12,.04)
snd('slant-snap',.35,lambda m:(m.rec(TH+'07.wav',0,-1,1.3,dur=.1).rec(S+'plop_02.ogg',0,0,1).rec(B+'rock_hit_01.ogg',0,-2,.9)),-7,1.4,.2,.06)
# ガッチャー・クロス: 2本抜く → 頭の上で重ねる → ばつに斬る → ぱきん
snd('cross-draw',.4,lambda m:(nuku(m,0,-1,1,0),nuku(m,.045,-1,1.15,1)),-9,1.4,.2,.06)
snd('cross-clash',.35,lambda m:(kachi(m,0,0,.95),kachi(m,.02,-4,1.1),m.rec(BL(2),0,-7,1.3,dur=.15)),-11,1.4,.25,.08)
snd('cross-hit',.9,lambda m:(ken(m,0,.95,1,1),ken(m,.018,1.12,0,3),body(m,.85,-1),heavy(m,.9,.077,2)),-1.5,1.9,.3,.09)
snd('cross-crack',.55,lambda m:(m.rec(B+'rock_breaking_03.ogg',0,0,1.2).rec(B+'glass_breaking_04.ogg',0,-8,.8,lp=6000).rec(TH+'07.wav',0,-3,1.3,dur=.1),puff(m,0,-5,1.2),grains(m,PEB,.01,.35,8,-7,(1,1.8),1.2,.08)),-7,1.5,.25,.08)
# もっさんスピン: こまになって5回けずる
def f(m):
    t=0
    for i in range(10):
        g=.115-.005*i;flow(m,WV.format(2+i%2),t,g*1.6,-3+.15*i,.08*i,((0,1.1),(g*.8,1.7+.05*i),(g*1.6,1.1)),((0,300),),((0,1200),(g*.8,4500),(g*1.6,1200)),((0,0),(g*.8,1),(g*1.6,0)),.08,.2);m.rec(BL(1+i%3),t+g*.7,-13,1.2,dur=.07);t+=g
snd('spin-loop',1.02,f,-8,1.5,.12,.04)
for i,p in enumerate((1.15,1.02,1.28)):snd(f'spin-hit-{i+1}',.35,lambda m:(ken(m,0,p,0,1+i),body(m,1.05*p,-4)),-3.4,1.7,.12,.04)
snd('spin-hit-4',.8,lambda m:(ken(m,0,.88,1,2),ken(m,.02,1.05,-2,1),body(m,.85,0),heavy(m,.88,.03,2)),-1.7,1.9,.25,.08)
# 枝垂れクロス: 2すじの斬れが飛んで交わる → たれて散る
for i,p in enumerate((1,1.14)):snd(f'sidare-swing-{i+1}',.4,lambda m:(m.rec(SW+'9.wav',.03,0,.95*p,align='pk').rec(BL(1+i),.02,-4,1.1*p,dur=.15),kaze(m,.02,.28,-4,1.1*p),hana(m,.03,.28,7,-9)),-7,1.4,.15,.05)
snd('sidare-hit',.85,lambda m:(ken(m,0,1,0,2),ken(m,.022,1.16,-1,1),body(m,.95,-2),heavy(m,.95,.054,1),hana(m,.02,.5,14,-7)),-1.8,1.8,.3,.09)
snd('sidare-droop',.75,lambda m:(hana(m,0,.62,22,-1,.85),grains(m,LEAF,.02,.55,7,-6,(1,1.7),1,.1)),-13,1.4,.35,.11)
# バーストもっさま: 剣をずぶりと立てる → ふくらむ → どっかーん → 剣を拾う
snd('burstmo-plant',.4,lambda m:(m.rec(ST+'mud02.ogg',0,-1,.75).rec(B+'rock_breaking_03.ogg',0,-2,.8,dur=.2).rec(BL(2),0,-7,.8,dur=.2),m.rec(ST+'mud02.ogg',.05,-4,.9)),-8,1.5,.15,.05)
snd('burstmo-swell',.62,lambda m:(nobi(m,0,.53,-1,.4,1),[m.rec(CL2,.05+.07*i,-6+.6*i,1+.05*i,align='pk',dur=.1) for i in range(7)],flow(m,AIR,0,.53,-6,.05,((0,.5),(.53,1.2)),((0,400),),((0,1800),(.53,5000)),((0,.1),(.53,1)))),-8,1.5,.1,.03)
snd('burstmo-hit',1.2,lambda m:(body(m,.55,1),pon(m,0,.5,1),heavy(m,.65,.09,3),m.rec(CL,0,-1,.45,align='pk',dur=.55,r=.35).rec(TH+'04.wav',0,-2,.65),puff(m,0,0,.5),gust(m,0,.8,-3,.8,2600,1,120)),-1.1,2.1,.5,.14)
snd('burstmo-pick',.35,lambda m:(nuku(m,0,0,.85,2),nuku(m,.07,-2,1,1)),-12,1.4,.15,.05)
# ホリゾンタル・スクエア: 右・うしろ・左・前と、横に4回 → 四角い枠が閉じてはじける
for i,p in enumerate((1.05,1.2,.94)):snd(f'square-hit-{i+1}',.38,lambda m:(ken(m,0,p,0,1+i),body(m,1.05*p,-4),flow(m,WV.format(3),0,.14,-7,.3,((0,2*p),(.14,1.2)),((0,600),),((0,6500),(.14,2000)),((0,1),(.14,0)))),-3.2,1.7,.15,.05)
snd('square-hit-4',.6,lambda m:(ken(m,0,.82,1,2),body(m,.86,-1),heavy(m,.9,.03,1)),-2.2,1.8,.2,.06)
snd('square-close',.7,lambda m:(kachi(m,0,-2,.8),m.rec(TH+'04.wav',0,0,1).rec(B+'rock_breaking_03.ogg',0,-2,1),puff(m,0,-1,1),grains(m,PEB,.02,.4,9,-8,(.9,1.7),1.2,.09)),-5,1.6,.35,.11)
# ヴォーパル・ストライク: 引きしぼる → 一直線に突く → 場の端まで走る
snd('vorpal-charge',.56,lambda m:(flow(m,FW+'sword-thermos-scrape-02.ogg',0,.48,-7,.1,((0,.6),(.48,1)),((0,900),),((0,6000),),((0,.05),(.48,1)),.12,.4,9),flow(m,WV.format(3),0,.48,0,.2,((0,.6),(.48,1.7)),((0,200),),((0,1000),(.48,5000)),((0,.05),(.48,1)),.15,.35,7),m.rec(LEATHER.format(2),.02,-6,.9,dur=.35)),-9,1.4,.1,.03)
snd('vorpal-thrust',.13,lambda m:kaze(m,0,.085,0,1.9),-6,1.4,.04,.01)
snd('vorpal-hit',1.1,lambda m:(body(m,.68,1),heavy(m,.76,.108,3),m.rec(BL(3),0,0,.72,dur=.3,r=.2).rec(TH+'07.wav',0,1,.9).rec(B+'rock_breaking_01.ogg',0,-2,.75),puff(m,0,-1,.7)),-1.3,2,.35,.1)
snd('vorpal-pierce',.85,lambda m:(flow(m,WV.format(3),0,.6,0,.3,((0,2.1),(.6,.9)),((0,350),),((0,8000),(.6,1300)),((0,1),(.2,.6),(.6,0)),.12,.3,8),flow(m,STM.format(2),0,.5,-6,.1,((0,1.4),(.5,.8)),((0,1200),),((0,8000),(.5,3000)),((0,1),(.5,0)))),-8,1.5,.3,.09)
# デュアル・サーキュラー: 横の大きな円 → 縦の大きな円
for i,p in enumerate((.8,.7)):snd(f'dualcir-ring-{i+1}',.36,lambda m:(flow(m,WV.format(1+i),0,.3,0,.3,((0,.9*p),(.17,2*p),(.3,1.2*p)),((0,200),),((0,1200),(.17,5000),(.3,1300)),((0,.05),(.17,1),(.3,0)),.08,.2),m.rec(BL(1+i),.12,-8,.8,dur=.18)),-7,1.5,.12,.04)
snd('dualcir-hit-1',.6,lambda m:(ken(m,0,.85,1,1),body(m,.88,-1),heavy(m,.9,.1,1)),-2.4,1.8,.2,.06)
snd('dualcir-hit-2',1,lambda m:(ken(m,0,.7,1,2),body(m,.72,0),heavy(m,.78,.03,3),puff(m,0,-3,.7)),-1.5,2,.35,.1)
# ブラック・チェイン: くさりが走る → 巻きつく → 引き寄せる → ななめに斬る → くさりが散る
CH=[R+'chain_01.ogg',R+'chain_02.ogg',R+'chain_03.ogg'];CH=[c for c in CH if c in IDX]
snd('chain-out',.4,lambda m:(flow(m,CH[0],0,.3,0,.1,((0,1.2),(.3,1.5)),((0,500),),((0,7000),),((0,.5),(.1,1),(.3,.6)),.15,.6,17),m.rec(SW+'9.wav',.04,-3,.9,align='pk')),-8,1.4,.12,.04)
snd('chain-wrap',.18,lambda m:[m.rec(CH[i%len(CH)],.035*i,-2-i%2,1.2+.1*i,dur=.05,r=.03) for i in range(4)],-8,1.4,.08,.02)
snd('chain-hit-1',.55,lambda m:(body(m,1,-2),m.rec(CH[1],0,0,.9,dur=.3,r=.2).rec(LEATHER.format(4),0,-3,.8,dur=.2).rec(B+'metal_hit_04.ogg',0,-5,.8,dur=.15),heavy(m,1,.08,0)),-2.6,1.7,.2,.06)
snd('chain-hit-2',.55,lambda m:(m.rec(CH[0],0,0,.75,dur=.25,r=.15).rec(B+'rock_falling_07.ogg',0,-3,.7,dur=.3).rec(SW+'9.wav',.05,-2,.7,align='pk'),body(m,.95,-4)),-4,1.7,.15,.05)
snd('chain-hit-3',.9,lambda m:(ken(m,0,.8,1,3),body(m,.78,0),heavy(m,.82,.02,3)),-1.5,1.9,.3,.09)
snd('chain-scatter',.8,lambda m:grains(m,CH+[B+'metal_falling_03.ogg'],0,.55,12,-2,(.9,1.6),1.3,.12,7),-10,1.4,.3,.09)
# ブラック・テンペスト: 頭の上で回す → 風の柱 → 3回もまれる → たたきつけ
def f(m):
    t=0
    for i in range(6):g=.088-.007*i;m.rec(SW+'9.wav',t+.04,-4+.7*i,.85+.06*i,align='pk').rec(BL(1+i%3),t+.03,-12,1.1,dur=.06);t+=g
snd('tempest-whirl',.5,f,-9,1.4,.1,.03)
snd('tempest-wind',1.3,lambda m:(flow(m,WV.format(1),0,1.15,0,.2,((0,.7),(.4,1.3),(1.15,1.1)),((0,110),),((0,900),(.42,3200),(1.15,2200)),((0,.1),(.4,1),(1,.9),(1.15,0)),.25,.5,5),flow(m,'random-sfx/Hollow_Wind.ogg',0,1.15,-7,.3,((0,1.2),(.6,1.8),(1.15,1.4)),((0,120),),((0,1200),),((0,.1),(.4,1),(1.15,0)),.3,.5,4),grains(m,PEB+LEAF,.2,.85,16,-13,(.8,1.6),1,.08)),-7,1.6,.25,.08)
for i,p in enumerate((1,1.12,.9)):snd(f'tempest-hit-{i+1}',.45,lambda m:(body(m,p,-2),puff(m,0,-1,p),m.rec(CL,0,-2,.9*p,align='pk',dur=.2).rec(B+'rock_breaking_03.ogg',0,-4,p,dur=.15)),-3.2,1.7,.18,.06)
snd('tempest-hit-4',1.2,lambda m:(fall(m,0,.62,1),body(m,.6,1),heavy(m,.68,.02,3),m.rec(B+'rock_breaking_01.ogg',0,-1,.6),puff(m,0,-1,.55)),-1.2,2,.5,.14)
# ナイトメア・レイド: 影に沈む → はう → 分身が3度 → 本物が落ちてくる
snd('nightraid-sink',.45,lambda m:(m.rec(S+'plop_01.ogg',0,-2,.5).sub(0,-2,150,52,.22),flow(m,WV.format(1),0,.34,0,.5,((0,.8),(.34,.35)),((0,80),),((0,1200),(.34,250)),((0,.6),(.08,1),(.34,0)))),-9,1.4,.35,.13)
snd('nightraid-creep',.4,lambda m:flow(m,CL,0,.32,0,.1,((0,.4),(.32,.7)),((0,90),),((0,900),(.32,1600)),((0,.2),(.32,1)),.25,.6,9),-12,1.4,.2,.07)
for i,p in enumerate((.95,1.08,1.2)):snd(f'nightraid-rise-{i+1}',.2,lambda m:(flow(m,WV.format(2),0,.11,0,.2+.2*i,((0,1*p),(.11,2*p)),((0,200),),((0,1500),(.11,5000)),((0,.2),(.1,1),(.11,.4)))),-9,1.4,.08,.02)
for i,p in enumerate((.95,1.1,.86)):snd(f'nightraid-hit-{i+1}',.42,lambda m:(ken(m,0,p,-1,1+i),body(m,.95*p,-3),m.rec(CL2,0,-4,.7*p,align='pk',dur=.18)),-3.2,1.7,.2,.07)
snd('nightraid-hit-4',1.1,lambda m:(ken(m,0,.66,1,2),body(m,.62,1),heavy(m,.7,.025,3),m.rec(CL,0,-2,.5,align='pk',dur=.4,r=.25),puff(m,0,-2,.6)),-1.3,2,.4,.12)
# ジ・エクリプス: 太陽がのぼる → 月が重なって静まる → 見えない6回 → 光がもれて、最後の1本
snd('eclipse-sun',.5,lambda m:flow(m,WV.format(2),0,.38,0,.3,((0,.6),(.38,1.1)),((0,250),),((0,1200),(.38,4000)),((0,.05),(.3,1),(.38,.5)),.1,.2,5),-13,1.3,.4,.14)
snd('eclipse-cover',.75,lambda m:(flow(m,WV.format(1),0,.55,0,.4,((0,.8),(.55,.3)),((0,60),),((0,2200),(.55,200)),((0,.2),(.2,1),(.55,0)),.08,.2,4),m.rec(B+'rock_falling_01.ogg',.0,-9,.35,lp=900,dur=.5,r=.25)),-9,1.4,.6,.2)
for i,p in enumerate((1.3,1.5,1.18)):snd(f'eclipse-hit-{i+1}',.26,lambda m:m.click(0,-3,3500,5).rec(BL(1+i),0,0,p,hp=600,dur=.09,r=.06).rec(SW+'9.wav',0,-3,1.4*p,align='pk',dur=.07).rec(B+'hit_08.ogg',0,-5,1.1*p,dur=.09),-4.5,1.6,.15,.06)
snd('eclipse-ring',.12,lambda m:flow(m,AIR,0,.08,0,.1,((0,1),(.08,2)),((0,900),),((0,8500),),((0,.1),(.08,1))),-11,1.3,.04,.01)
snd('eclipse-hit-7',1.4,lambda m:(ken(m,0,.6,1,1),ken(m,.012,.78,-1,3),body(m,.6,1),heavy(m,.66,.02,3),puff(m,0,0,.55),gust(m,0,.9,-2,1.1,6500,3,250)),-1.1,2.1,.8,.19)
# スターバースト・ストリーム: 刃を光らせてかまえる → 踏みこむ → 立つ場所を変えて9連撃 → 一瞬止まる → 2本で突き抜け、星が流れこむ → 納める → 最後の星がぱちん
SBS=['100-cc0-metal-and-wood-sfx/wood_hit_02.ogg',B+'rock_hit_01.ogg']
snd('starburst-stance',.55,lambda m:(nuku(m,0,0,.9,0),nuku(m,.12,0,1.1,1),flow(m,WV.format(3),0,.47,-6,.2,((0,.6),(.47,1.5)),((0,250),),((0,1200),(.47,4500)),((0,.05),(.47,1)))),-9,1.4,.15,.05)
snd('starburst-dash',.18,lambda m:kaze(m,0,.115,0,1.6),-7,1.4,.05,.01)
for i,p in enumerate((1.05,1.22,.94)):snd(f'starburst-hit-{i+1}',.3,lambda m:(ken(m,0,p,0,1+i),body(m,1.02*p,-4),kaze(m,.03,.12,-9,1.3*p),grains(m,SBS,.015,.12,3,-11,(1.6,2.3),1,.04)),-3.4,1.7,.09,.03)
snd('starburst-freeze',.14,lambda m:flow(m,AIR,0,.095,0,.1,((0,1),(.095,2)),((0,700),),((0,7500),),((0,.1),(.09,1),(.095,.3))),-12,1.3,.03,.01)
snd('starburst-thrust',.12,lambda m:kaze(m,0,.078,0,2),-5,1.5,.03,.01)
snd('starburst-hit-10',1.2,lambda m:(ken(m,0,.66,1,3),ken(m,.01,.82,0,1),body(m,.62,1),heavy(m,.68,.02,3),puff(m,0,0,.6),grains(m,SBS+PEB[:2],.03,.7,18,-8,(1.1,2.1),1.2,.07)),-1.1,2.1,.4,.11)
snd('starburst-stream',.5,lambda m:(flow(m,WV.format(1),0,.36,0,.3,((0,1.6),(.36,1)),((0,140),),((0,5500),(.36,1200)),((0,1),(.15,.6),(.36,0)),.15,.4,8),flow(m,STM.format(1),0,.36,-4,.1,((0,1.4),(.36,.9)),((0,900),),((0,8000),(.36,3000)),((0,1),(.36,0)))),-8,1.5,.2,.07)
snd('starburst-sheath',.14,lambda m:(kachi(m,0,0,1),kachi(m,.03,-3,1.15)),-9,1.4,.08,.03)
snd('starburst-pop',.25,lambda m:m.rec(TH+'07.wav',0,0,1.7,dur=.08).rec(SBS[0],0,-3,2.1,dur=.05).rec(S+'plop_02.ogg',0,-4,1.7,dur=.08),-13,1.3,.3,.1)
# 黒桜吹雪: ひとふり → 花びらの波 → 花の玉に閉じる → かちり、と納める → 一斉に斬りひらく
snd('kurozakura-swing',.35,lambda m:m.rec(SW+'9.wav',.03,0,.72,align='pk').rec(BL(2),.02,-4,.85,dur=.22),-7,1.4,.2,.07)
snd('kurozakura-tide',.62,lambda m:(flow(m,WV.format(1),0,.5,0,.25,((0,.8),(.5,1.5)),((0,150),),((0,1200),(.5,4200)),((0,.1),(.4,1),(.5,.6)),.18,.4,6),hana(m,0,.45,24,-6,.8)),-7,1.5,.15,.05)
snd('kurozakura-hit-1',.6,lambda m:(body(m,.88,-1),m.rec(CL,0,0,.6,align='pk',dur=.35).rec(ST+'leaves02.ogg',0,-1,.8),puff(m,0,-1,.8),hana(m,.01,.3,10,-6,.8)),-2.4,1.7,.2,.06)
snd('kurozakura-close',.5,lambda m:(hana(m,0,.38,26,0,.75),flow(m,CL,0,.38,-4,.1,((0,.6),(.38,1)),((0,150),),((0,2200),),((0,1),(.38,.3)),.2,.5,9)),-11,1.4,.15,.05)
snd('kurozakura-sheath',.12,lambda m:kachi(m,0,0,1.05),-8,1.4,.06,.02)
def f(m):
    for i in range(7):ken(m,.012*i,.85+.12*(i%4),-2-.8*i,1+i%3)
    body(m,.66,1);heavy(m,.72,.03,3);puff(m,0,-1,.65);gust(m,0,1,-2,1,5500,3,250);hana(m,.02,1.1,30,-5,.8)
snd('kurozakura-hit-2',1.5,f,-1.1,2.1,.6,.16)
# ==== ザン(zan)12技: 刃の腕・機械の体・速さ。刃と、岩をけずる音、短い弾き。電気は名前がそう言う技だけ ====
def jin(m,t,p,db=0):return m.rec(FW+'seax-unsheathe-02.wav',t,db-5,1.5*p,hp=700,dur=.14,r=.08).rec(SW+'9.wav',t,db-1,1.5*p,align='pk').rec(BL(3),t,db-4,1.35*p,dur=.12).rec(B+'rock_breaking_03.ogg',t,db-5,1.3*p,dur=.12)
def shu(m,t,dur,db,p=1):return flow(m,WV.format(3),t,dur,db,.3,((0,1.3*p),(dur*.6,2.4*p),(dur,1.6*p)),((0,500),),((0,3000),(dur*.6,8000),(dur,3000)),((0,.2),(dur*.6,1),(dur,.1)),.06,.2)
def tama2(m,t,p,db=0):return m.click(t,db+1,1500,12).rec(TH+'04.wav',t,db,1.35*p,dur=.14).rec(B+'hit_05.ogg',t,db,1.05*p).rec(F+'shot_03.ogg',t,db-3,1.25*p,dur=.16,r=.1)
snd('single-aim',.35,lambda m:(m.rec(TN+'seax-unsheathe-01.wav',0,-3,1.4,dur=.15),kachi(m,.2,-4,1.1)),-12,1.4,.12,.04)
snd('single-shot',.5,lambda m:(tama2(m,0,1),puff(m,0,-2,1.2),m.sub(0,-2,240,80,.16)),-3.5,1.7,.4,.13)
snd('single-hit',.7,lambda m:(body(m,1,0),heavy(m,1,.068,2),m.rec(B+'rock_breaking_03.ogg',0,-1,1).rec(TH+'07.wav',0,-1,1.1)),-1.7,1.8,.22,.07)
snd('single-clink',.55,lambda m:(m.rec(B+'metal_falling_05.ogg',0,0,1.3,dur=.12).rec(SW+'9.wav',.05,-5,1.9,align='pk').rec(SW+'9.wav',.15,-8,1.75,align='pk'),m.rec(B+'metal_falling_05.ogg',.4,-10,1.1,dur=.1)),-12,1.4,.25,.08)
# ミラージュシフト
snd('mirage-split',.42,lambda m:[shu(m,.045*i,.22,-3-i,1.1+.12*i) for i in range(4)],-10,1.4,.2,.07)
for i,p in enumerate((1.1,1.25,1.4)):snd(f'mirage-fade-{i+1}',.16,lambda m:(flow(m,AIR,0,.09,0,.1+.2*i,((0,1.5*p),(.09,.8)),((0,900),),((0,8000),(.09,2000)),((0,1),(.09,0)))),-13,1.3,.1,.03)
snd('mirage-appear',.12,lambda m:shu(m,0,.075,0,1.5),-9,1.4,.04,.01)
snd('mirage-hit',.8,lambda m:(jin(m,0,.92,1),body(m,.92,-1),heavy(m,.92,.068,2)),-1.6,1.9,.28,.09)
snd('mirage-back',.35,lambda m:(shu(m,0,.2,0,1.15),m.rec(FW+'boots-leather-step-03.wav',.18,-3,1.2,dur=.12)),-12,1.4,.12,.04)
# レッグアーク
snd('legarc-crouch',.3,lambda m:(m.rec(ST+'gravel.ogg',0,0,.95,dur=.15).rec(LEATHER.format(7),.04,-5,1,dur=.12)),-11,1.4,.1,.03)
snd('legarc-sweep',.24,lambda m:(shu(m,0,.17,-1,.85),flow(m,ST+'gravel.ogg',0,.17,0,.1,((0,1),(.17,1.4)),((0,300),),((0,6000),),((0,.2),(.13,1),(.17,.5)),.15,.4)),-7,1.4,.08,.02)
snd('legarc-hit',.65,lambda m:(body(m,.95,-1),heavy(m,.95,.06,2),m.rec(TH+'10.wav',0,0,.95).rec(ST+'gravel.ogg',0,-2,1.1)),-1.8,1.8,.2,.06)
# ソニックナイフ: 引く → 見えないひとふり → 通りぬける → おくれて火花の線
snd('knife-draw',.42,lambda m:(m.rec(FW+'seax-unsheathe-02.wav',0,-1,1,hp=500,dur=.34,r=.1),m.rec(LEATHER.format(2),.05,-7,1.1,dur=.25)),-11,1.4,.12,.04)
snd('knife-swing',.2,lambda m:shu(m,0,.14,0,1.6),-8,1.4,.05,.01)
snd('knife-hit-1',.35,lambda m:m.click(0,-2,4000,5).rec(BL(3),0,-1,1.75,hp=800,dur=.12,r=.08).rec(SW+'9.wav',0,-4,2,align='pk'),-5.5,1.5,.35,.12)
snd('knife-hit-2',.85,lambda m:(jin(m,0,1.02,0),body(m,.88,0),heavy(m,.92,.02,2),grains(m,NEEDLE+[B+'metal_hit_01.ogg'],.01,.4,9,-10,(1.1,1.9),1.3,.06)),-1.7,1.9,.28,.09)
# スタナーブリッツ: 電気の玉 → 投げる → 輪になってしばる → 前へばたん
snd('stunner-charge',.4,lambda m:(zap(m,0,.32,0,1.15,700),flow(m,AIR,0,.32,-4,.1,((0,.7),(.32,1.5)),((0,600),),((0,6000),),((0,.1),(.32,1)))),-11,1.4,.1,.03)
snd('stunner-throw',.35,lambda m:(m.rec(SW+'9.wav',.04,0,1,align='pk'),zap(m,.03,.22,-2,1.3)),-8,1.4,.12,.04)
snd('stunner-hit',.7,lambda m:(body(m,1,-1),heavy(m,1,.05,1),m.rec(E_+'hit.ogg',0,-1,1.35,dur=.3,r=.2).rec(TH+'07.wav',0,-2,1.1)),-1.9,1.8,.22,.07)
snd('stunner-bind',.68,lambda m:(zap(m,0,.58,0,.95,500),m.rec(LEATHER.format(4),0,-7,.7,dur=.5,r=.2)),-8,1.5,.15,.05)
# ダブルサマー: 宙返りで2度けり上げる
snd('summer-crouch',.28,lambda m:(m.rec(ST+'gravel.ogg',0,0,1.05,dur=.13).rec(CL2,.05,-5,1.1,align='pk',dur=.1)),-12,1.4,.1,.03)
for i,p in enumerate((.95,1.15)):snd(f'summer-flip-{i+1}',.2,lambda m:(shu(m,0,.14,0,p),m.rec(CL2,.07,-6,1.2*p,align='pk',dur=.09)),-8,1.4,.08,.02)
snd('summer-hit-1',.55,lambda m:(body(m,.98,-1),m.rec(TH+'10.wav',0,0,1).rec(B+'hit_05.ogg',0,-2,.95).rec(SW+'3.wav',.02,-5,1.2,align='pk'),heavy(m,1,.063,1)),-2.4,1.8,.18,.06)
snd('summer-hit-2',.75,lambda m:(body(m,.8,0),m.rec(TH+'04.wav',0,0,.85).rec(B+'hit_10.ogg',0,-2,.85),jin(m,0,.95,-4),heavy(m,.85,.02,2)),-1.7,1.9,.25,.08)
# フォルターブリッツ: はさむ → 持ち上げる → 3回流しこむ → 捨てる
snd('folter-hit-1',.55,lambda m:(body(m,.95,-1),m.rec(B+'metal_hit_04.ogg',0,-2,.9,dur=.15).rec(B+'rock_breaking_03.ogg',0,-1,.9).rec(FW+'seax-sheathe-04.wav',0,-4,1.1,dur=.15).rec(LEATHER.format(2),.01,-5,.8,dur=.2)),-2.4,1.8,.18,.06)
snd('folter-lift',.35,lambda m:(m.rec(B+'rock_falling_07.ogg',0,0,.65,dur=.25).rec(LEATHER.format(3),0,-4,.65,dur=.2)),-11,1.4,.12,.04)
for i,p in enumerate((1.05,1.18,.92)):snd(f'folter-shock-{i+1}',.42,lambda m:(m.rec(E_+'hit.ogg',0,-1,1.2*p,dur=.2,r=.14).rec(B+'breaking_02.ogg',0,-2,1.1*p,dur=.14),body(m,p,-4),zap(m,0,.17,-1,1.05*p,500)),-3,1.7,.18,.06)
snd('folter-drop',.35,lambda m:(m.rec(SW+'9.wav',.05,-1,.85,align='pk').rec(CL2,.03,-4,1,align='pk')),-11,1.4,.12,.04)
# メテオドライブ: 画面の外へ → きらり → 流れ星 → 地面をけずって止まる
snd('meteor-jump',.45,lambda m:(m.rec(B+'rock_breaking_03.ogg',0,-3,.8),shu(m,0,.34,0,.85),grains(m,PEB,0,.2,6,-8,(.9,1.6),1,.08)),-7,1.5,.15,.05)
snd('meteor-gleam',.15,lambda m:m.rec(B+'metal_hit_01.ogg',0,-2,1.5,dur=.05).rec(B+'glass_hit_02.ogg',0,-9,.9,dur=.05),-15,1.3,.3,.1)
snd('meteor-dive',.28,lambda m:(flow(m,WV.format(1),0,.225,0,.25,((0,.9),(.225,2.2)),((0,180),),((0,1500),(.225,7000)),((0,.08),(.21,1),(.225,.7)),.08,.3),flow(m,STM.format(5),0,.225,-5,.1,((0,.8),(.225,1.6)),((0,700),),((0,7500),),((0,.05),(.225,1)))),-5,1.6,.06,.02)
snd('meteor-hit',1.2,lambda m:(body(m,.58,1),heavy(m,.66,.1,3),m.rec(B+'rock_breaking_01.ogg',0,0,.6).rec(TH+'04.wav',0,-2,.7),puff(m,0,-1,.55),gust(m,0,.7,-6,.7,1900,1,110)),-1.1,2.1,.5,.13)
snd('meteor-skid',.5,lambda m:(flow(m,B+'rock_falling_01.ogg',0,.34,0,.05,((0,.75),(.34,.45)),((0,110),),((0,3600),(.34,1200)),((0,1),(.2,.7),(.34,0)),.15,.5,14),grains(m,PEB,0,.33,10,-6,(.7,1.4),1,.11)),-6,1.5,.15,.05)
# ライジングレイヴ: ひざで打ち上げ → 4回かけ抜けて斬る → かかとで地面へ
snd('rave-hit-1',.6,lambda m:(body(m,.9,0),m.rec(TH+'10.wav',0,0,.88).rec(B+'rock_hit_01.ogg',0,-2,.7),heavy(m,.92,.058,1)),-2.3,1.8,.18,.06)
for i,p in enumerate((1.05,1.18,1.32)):snd(f'rave-dash-{i+1}',.32,lambda m:(jin(m,0,p,0),shu(m,0,.12,-4,1.2*p),body(m,1.05*p,-5)),-3.6,1.7,.12,.04)
snd('rave-hit-6',.8,lambda m:(body(m,.76,0),m.rec(TH+'04.wav',0,0,.76).rec(TH+'07.wav',0,-2,.9),heavy(m,.8,.02,2),shu(m,.02,.12,-5,.9)),-1.7,1.9,.2,.06)
snd('rave-crash',1,lambda m:(fall(m,0,.72,1),m.rec(B+'rock_breaking_01.ogg',0,-1,.68).rec(S+'slam_03.ogg',0,-3,.7,dur=.35,r=.25)),-2.2,1.9,.4,.12)
# アサルトレイド: かまえる → 一瞬でかけ抜ける → 背を向けて止まる → ふり払う → いっせいに開く
snd('assault-ready',.4,lambda m:(m.rec(TN+'seax-unsheathe-01.wav',0,-1,1.15,dur=.25).rec(ST+'gravel.ogg',.05,-5,.95)),-11,1.4,.15,.05)
snd('assault-dash',.2,lambda m:(shu(m,0,.115,0,1.45),m.rec(ST+'gravel.ogg',0,-4,1.3,dur=.08)),-6,1.5,.05,.01)
snd('assault-hit-1',.4,lambda m:m.click(0,-2,3500,6).rec(BL(1),0,-1,1.5,hp=600,dur=.14,r=.09).rec(SW+'9.wav',0,-2,1.7,align='pk').rec(B+'hit_08.ogg',0,-6,1.1,dur=.1),-5,1.5,.25,.09)
snd('assault-brake',.35,lambda m:flow(m,ST+'gravel.ogg',0,.24,0,.1,((0,1.3),(.24,.8)),((0,400),),((0,6000),(.24,1800)),((0,1),(.24,0)),.15,.45,13),-10,1.4,.1,.03)
snd('assault-flick',.25,lambda m:m.rec(SW+'9.wav',.03,0,1.4,align='pk').rec(BL(3),.02,-6,1.6,dur=.08),-9,1.4,.15,.05)
for i,p in enumerate((1.1,1.24,.98)):snd(f'assault-cut-{i+1}',.32,lambda m:(jin(m,0,p,0),body(m,1.05*p,-5)),-3.6,1.7,.12,.04)
snd('assault-hit-5',.9,lambda m:(jin(m,0,.78,1),jin(m,.015,1,-2),body(m,.74,0),heavy(m,.78,.02,3)),-1.5,2,.3,.09)
# ダークホウスト: 刃を地面へ → 花びらの刃が3枚 → 閉じる → 静まる → 開いて散る
snd('dark-stab',.45,lambda m:(m.rec(ST+'mud02.ogg',0,-2,.7).rec(B+'rock_breaking_03.ogg',0,0,.72).rec(BL(2),0,-4,.75,dur=.22).sub(0,-3,160,56,.18)),-7,1.5,.2,.06)
for i,p in enumerate((.85,.95,1.06)):snd(f'dark-petal-{i+1}',.3,lambda m:(m.rec(B+'rock_breaking_02.ogg',0,-2,p,dur=.15),shu(m,0,.15,-2,p),m.rec(TN+'seax-unsheathe-01.wav',0,-4,1.2*p,dur=.12)),-8+i,1.5,.12,.04)
snd('dark-hit-1',.65,lambda m:(body(m,.75,0),m.rec(B+'metal_hit_04.ogg',0,-3,.65,dur=.18).rec(B+'hit_06.ogg',0,-1,.65,dur=.25).rec(FW+'seax-sheathe-04.wav',0,-3,.85,dur=.2),heavy(m,.8,.05,1)),-2.2,1.8,.3,.1)
snd('dark-hit-2',1.15,lambda m:([jin(m,.011*i,.72+.12*i,-2*i) for i in range(4)],body(m,.66,1),heavy(m,.7,.02,3),puff(m,0,-2,.65),grains(m,NEEDLE+PEB[:2],.03,.6,12,-9,(.8,1.6),1.3,.09)),-1.3,2,.5,.14)
# アクシズバレット: 弾を浮かべて回す → ねらう → 5発 → 輪ごと突きぬける
def f(m):
    for i in range(6):t=.07*i;kachi(m,t,-5+.5*i,1.05+.05*i);flow(m,WV.format(3),t,.13,-5,.1*i,((0,1.2),(.065,1.8),(.13,1.2)),((0,500),),((0,1500),(.065,4500),(.13,1500)),((0,0),(.065,1),(.13,0)),.08,.2)
snd('axis-ring',.52,f,-11,1.4,.15,.05)
snd('axis-aim',.25,lambda m:(m.rec(TN+'seax-unsheathe-01.wav',0,-2,1.5,dur=.12),kachi(m,.12,-3,1.2)),-12,1.4,.1,.03)
for i,p in enumerate((1.05,1.16,.96)):snd(f'axis-shot-{i+1}',.3,lambda m:(tama2(m,0,p),m.rec(SW+'9.wav',.02,-6,1.8*p,align='pk')),-6,1.6,.18,.06)
for i,p in enumerate((1.05,1.18,.94)):snd(f'axis-hit-{i+1}',.34,lambda m:(body(m,p,-1),m.rec(B+'rock_breaking_03.ogg',0,-1,1.1*p,dur=.14).rec(TH+'07.wav',0,-2,1.1*p)),-3.4,1.7,.12,.04)
snd('axis-final',.25,lambda m:(tama2(m,0,.75,0),shu(m,.01,.14,0,1.2),puff(m,0,-2,.8)),-4,1.7,.08,.02)
snd('axis-hit-6',1.2,lambda m:(body(m,.64,1),heavy(m,.7,.02,3),m.rec(TH+'07.wav',0,0,.8).rec(B+'rock_breaking_01.ogg',0,-1,.68),puff(m,0,-1,.6),shu(m,.01,.35,-3,1)),-1.2,2,.4,.12)
# ==== 詠姫(eiki)18技: 花びらと刀。花の量と刀の重さを技ごとに変える。氷・雪は名前がそう言う技だけ ====
def yuki(m,t,dur,n,db,p=1):return grains(m,[ST+'leaves02.ogg',ST+'gravel.ogg'],t,dur,n,db,(1.2*p,2*p),1,.06,4)
def koori(m,t,dur,n,db,p=1):return grains(m,ICE+CRK[:2],t,dur,n,db,(.8*p,1.5*p),1,.08,4)
def sode(m,t,db,p=1):return m.rec(CL,t,db,1.05*p,align='pk',dur=.28).rec(CL2,t+.03,db-3,1.1*p,align='pk')
def kiru(m,t,p,db=0,b=1):return m.rec(BL(b),t,db,1.05*p,dur=.28,r=.18).rec(SW+'9.wav',t,db-3,1.35*p,align='pk').rec(TH+'07.wav',t,db-5,1.3*p,dur=.09)   # 刀: 剣より細く、余韻が長い
snd('ouga-open',.4,lambda m:(sode(m,.06,0),hana(m,.05,.28,12,-5)),-9,1.4,.15,.05)
snd('ouga-hit',.8,lambda m:(body(m,.88,0),heavy(m,.9,.077,2),m.rec(BITE[2],0,0,.75).rec(BL(2),0,-4,.8,dur=.2).rec(BL(1),0,-5,.95,dur=.2),hana(m,.01,.4,14,-6,.9)),-1.6,1.9,.25,.08)
snd('ouga-chew',.35,lambda m:(m.rec(BITE[0],0,-1,.8).rec(LEATHER.format(4),0,-3,.8,dur=.2),hana(m,0,.2,8,-4)),-7,1.5,.12,.04)
snd('ouga-melt',.6,lambda m:hana(m,0,.48,20,0,.95),-13,1.4,.3,.1)
snd('hanasaki-slide',.3,lambda m:(kaze(m,0,.24,0,1.1),m.rec(ST+'gravel.ogg',0,-6,1.3,dur=.1)),-9,1.4,.08,.02)
snd('hanasaki-hit',.7,lambda m:(kiru(m,0,1,1,1),body(m,1,-3),heavy(m,1,.063,1)),-1.9,1.8,.28,.09)
snd('hanasaki-bloom',.4,lambda m:(cloth:=m.rec(CL2,.04,0,.9,align='pk'),hana(m,0,.25,12,-3,1.1)),-11,1.4,.2,.07)
snd('hanasaki-split',.5,lambda m:(m.rec(TN+'cover-paper-tear-01.wav',0,0,1.3,dur=.25,r=.12).rec(BL(3),0,-4,1.1,dur=.15),hana(m,.05,.3,10,-5)),-8,1.4,.2,.07)
snd('oufuu-swing',.38,lambda m:(sode(m,.05,-1,.95),kaze(m,.02,.2,-2,1.2),hana(m,.02,.22,12,-5)),-8,1.4,.12,.04)
for i,p in enumerate((1.12,.98)):snd(f'oufuu-hit-{i+1}',(.5,.75)[i],lambda m:([kiru(m,.011*k,p*(1+.12*k),-2-k,1+k) for k in range(3)],body(m,p,-3),hana(m,.01,.3,12,-6),heavy(m,.95,.02,1) if i else 0),(-3,-2)[i],1.8,.2,.07)
snd('oufuu-turn',.26,lambda m:(flow(m,WV.format(3),0,.17,0,.3,((0,1.2),(.17,1.9)),((0,350),),((0,1500),(.17,5500)),((0,.1),(.17,1))),hana(m,0,.15,8,-4)),-10,1.4,.08,.03)
snd('oufuu-back',.45,lambda m:(kaze(m,0,.25,-4,.9,0),hana(m,0,.32,10,-1)),-14,1.3,.2,.07)
snd('kasumi-melt',.4,lambda m:(flow(m,AIR,0,.28,0,.1,((0,1.1),(.28,.7)),((0,700),),((0,6000),(.28,1500)),((0,.8),(.28,0))),hana(m,0,.25,12,-3)),-11,1.4,.3,.1)
snd('kasumi-drift',.4,lambda m:flow(m,WV.format(2),0,.31,0,.3,((0,.9),(.31,1.2)),((0,400),),((0,2200),(.31,3200)),((0,.2),(.2,1),(.31,.3)),.2,.3,6),-13,1.3,.2,.07)
snd('kasumi-appear',.12,lambda m:kaze(m,0,.075,0,1.3),-11,1.3,.04,.01)
snd('kasumi-hit',.75,lambda m:(kiru(m,0,.9,1,2),body(m,.95,-3),heavy(m,.95,.054,1),hana(m,.02,.3,8,-9)),-1.9,1.8,.35,.12)
snd('kasumi-late',.4,lambda m:(m.rec(B+'rock_hit_01.ogg',0,-1,.75).rec(B+'hit_08.ogg',0,-2,.7,dur=.2).rec(ST+'gravel.ogg',.05,-5,.9),m.sub(0,-4,160,58,.15)),-8,1.5,.15,.05)
snd('getsurin-draw',.4,lambda m:(flow(m,FW+'sword-thermos-scrape-03.ogg',0,.31,-8,.1,((0,.8),(.31,1.1)),((0,900),),((0,6000),),((0,.1),(.31,1)),.1,.3),flow(m,WV.format(3),0,.31,0,.3,((0,1),(.31,1.6)),((0,300),),((0,1500),(.31,4500)),((0,.1),(.31,1)))),-10,1.4,.15,.05)
snd('getsurin-full',.18,lambda m:hana(m,0,.09,10,0,1.1),-12,1.3,.15,.05)
snd('getsurin-hit',.8,lambda m:(body(m,.85,0),heavy(m,.88,.068,2),m.rec(CL,0,-1,.75,align='pk',dur=.3).rec(BL(2),0,-5,.9,dur=.22),puff(m,0,-1,.9)),-1.7,1.8,.25,.08)
snd('getsurin-burst',.65,lambda m:(m.rec(TH+'04.wav',0,-2,1.1),puff(m,0,-1,1.1),hana(m,0,.5,24,-2,.95)),-7,1.5,.3,.1)
snd('ouran-float',.3,lambda m:hana(m,0,.21,10,0,1.15),-13,1.3,.15,.05)
snd('ouran-fire',.38,lambda m:[(m.rec(SW+'9.wav',.03+.095*i,-1,1.5+.1*i,align='pk'),m.rec(PAP[i],.02+.095*i,-6,2.2,dur=.05)) for i in range(3)],-9,1.4,.1,.03)
for i,p in enumerate((1.15,1.28,1.05)):snd(f'ouran-hit-{i+1}',.32,lambda m:(m.rec(TH+'07.wav',0,0,1.2*p,dur=.12).rec(BL(3),0,-3,1.4*p,dur=.1).rec(R+'item_stone_02.ogg' if R+'item_stone_02.ogg' in IDX else B+'rock_hit_01.ogg',0,-5,1.1*p,dur=.08),body(m,1.1*p,-4)),-3.6,1.7,.12,.04)
snd('ouran-snap',.12,lambda m:m.rec(TH+'07.wav',0,0,1.9,dur=.05).rec('100-cc0-metal-and-wood-sfx/wood_hit_02.ogg',0,-3,2.2,dur=.04),-9,1.4,.15,.06)
snd('ouran-hit-4',1,lambda m:(body(m,.8,0),heavy(m,.84,.02,2),[m.rec(TH+'04.wav',.018*i,-2-2*i,.95+.12*i) for i in range(3)],puff(m,0,-1,.8),hana(m,.01,.7,30,-4,.9)),-1.6,1.9,.35,.11)
for i,p in enumerate((1.12,1.24,1.36)):snd(f'senka-hit-{i+1}',.26,lambda m:(kiru(m,0,p,0,1+i),m.rec(TH+'07.wav',0,-1,1.2*p,dur=.08),body(m,1.1*p,-5),hana(m,.01,.08,3,-9)),-3.8,1.7,.07,.02)
snd('senka-hit-7',.6,lambda m:(kiru(m,0,.92,1,2),body(m,.92,-1),heavy(m,.95,.02,1),hana(m,.02,.3,9,-8)),-2.2,1.8,.22,.07)
snd('senka-flick',.3,lambda m:(m.rec(SW+'9.wav',.03,0,1.2,align='pk').rec(BL(1),.02,-5,1.4,dur=.15)),-9,1.4,.2,.07)
snd('senka-drop',.4,lambda m:([m.rec(LEAF[i%2],.03*i,-2-i,1.1+.1*i,dur=.07) for i in range(4)],hana(m,0,.25,10,-3)),-12,1.4,.15,.05)
snd('sensou-claws',.45,lambda m:([m.rec(BL(1+i%3),.05*i,-4+.5*i,1.3+.08*i,hp=700,dur=.12) for i in range(5)],hana(m,.03,.32,9,-6)),-10,1.4,.15,.05)
for i,p in enumerate((1,.87)):snd(f'sensou-hit-{i+1}',(.5,.75)[i],lambda m:([slash(m,.013*k,p*(1+.08*k),-1-k) for k in range(5)],body(m,p,-2),m.rec(B+'rock_breaking_03.ogg',0,-3,1.1*p,dur=.18),heavy(m,.95*p,.055,1+i)),(-2.6,-1.8)[i],1.8,.18,.06)
snd('sensou-petals',.6,lambda m:(puff(m,0,-5,1.2),hana(m,0,.48,22,0,1)),-12,1.4,.25,.08)
snd('zessen-gather',.42,lambda m:(flow(m,WV.format(1),0,.33,0,.2,((0,.7),(.33,1.4)),((0,150),),((0,1200),(.33,4000)),((0,.1),(.33,1)),.18,.4),hana(m,0,.32,22,-4,.85)),-9,1.4,.12,.04)
snd('zessen-raise',.5,lambda m:(cloth:=m.rec(CL,.12,-2,.5,align='pk',dur=.35),flow(m,WV.format(1),0,.4,0,.3,((0,.7),(.4,1.6)),((0,100),),((0,1000),(.4,4200)),((0,.1),(.4,1)))),-8,1.5,.1,.03)
snd('zessen-hit',1.1,lambda m:(body(m,.55,1),heavy(m,.65,.103,3),m.rec(CL,0,0,.45,align='pk',dur=.5,r=.3).rec(B+'rock_breaking_01.ogg',0,-1,.6),puff(m,0,-1,.55),hana(m,.01,.5,20,-6,.8)),-1.1,2.1,.4,.12)
snd('zessen-drag',.36,lambda m:(flow(m,B+'rock_falling_01.ogg',0,.27,0,.05,((0,.55),(.27,.65)),((0,100),),((0,3200),),((0,.5),(.06,1),(.27,.8)),.12,.5,13),flow(m,TN+'handsaw-knife-scrape-01.wav',0,.27,-6,.1,((0,.5),(.27,.7)),((0,300),),((0,4000),),((0,1),(.27,.5)))),-6,1.6,.08,.02)
snd('zessen-hit-2',.7,lambda m:(body(m,.78,0),m.rec(B+'rock_breaking_03.ogg',0,-1,.8),heavy(m,.8,.02,2)),-2.6,1.8,.22,.07)
for i,p in enumerate((1.05,1.18,1.32)):snd(f'kaei-shade-{i+1}',.24,lambda m:(kaze(m,0,.16,0,p,0),m.rec(CL2,.05,-6,1.1*p,align='pk',dur=.1)),-12,1.4,.12,.04)
snd('kaei-real',.13,lambda m:kaze(m,0,.095,0,1.75),-7,1.4,.03,.01)
snd('kaei-hit',.9,lambda m:(kiru(m,0,.85,1,1),m.rec(BL(3),0,-2,1.1,dur=.3,r=.2),body(m,.88,-2),heavy(m,.9,.072,2),hana(m,.03,.4,8,-10)),-1.7,1.9,.45,.14)
snd('hyouka-freeze',.5,lambda m:(koori(m,0,.4,12,-2,1.1),flow(m,AIR,0,.41,-7,.05,((0,1.1),(.41,.6)),((0,1200),),((0,7000),(.41,2500)),((0,.7),(.41,.1)))),-13,1.3,.3,.1)
snd('hyouka-hit-1',.5,lambda m:(m.click(0,-1,3500,6),kiru(m,0,1.15,1,3),body(m,1.05,-5)),-3,1.7,.5,.16)
snd('hyouka-ice',.4,lambda m:(koori(m,0,.26,14,0,.75),m.rec(B+'glass_hit_01.ogg',0,-7,.7,dur=.12)),-9,1.4,.2,.07)
for i,p in enumerate((1,1.15)):snd(f'hyouka-crack-{i+1}',.2,lambda m:m.rec(CRK[i],0,0,1.2*p,dur=.12).rec(B+'glass_breaking_02.ogg',0,-7,.8*p,lp=6500,dur=.1).rec(B+'rock_breaking_03.ogg',0,-4,1.4*p,dur=.08),-9,1.4,.15,.05)
snd('hyouka-hit-2',1.1,lambda m:(body(m,.8,0),m.rec(B+'glass_breaking_01.ogg',0,-3,.72,lp=7000).rec(B+'rock_breaking_01.ogg',0,-1,.9),heavy(m,.84,.02,2),puff(m,0,-2,.9),koori(m,.03,.7,16,-7,.8)),-1.6,1.9,.4,.12)
snd('gekka-jump',.4,lambda m:(leap(m,0,.95),sode(m,.08,-5,1.1)),-9,1.4,.15,.05)
snd('gekka-moon',.42,lambda m:flow(m,WV.format(2),0,.28,0,.3,((0,.7),(.28,1)),((0,250),),((0,1100),(.28,2400)),((0,.1),(.2,1),(.28,.3)),.1,.2),-15,1.3,.4,.14)
snd('gekka-dive',.18,lambda m:kaze(m,0,.13,0,1.35),-6,1.5,.04,.01)
snd('gekka-hit',.95,lambda m:(kiru(m,0,.75,1,2),body(m,.75,0),heavy(m,.8,.09,3),m.rec(B+'rock_breaking_01.ogg',0,-4,.8)),-1.4,2,.35,.1)
snd('gekka-flower',.7,lambda m:(cloth:=m.rec(CL,.03,-1,.6,align='pk',dur=.35),puff(m,0,-4,.8),hana(m,0,.55,26,-2,.85)),-9,1.4,.3,.1)
snd('hisetsu-snow',.65,lambda m:(yuki(m,0,.52,16,0,1.1),flow(m,WV.format(4),0,.55,-6,.2,((0,.7),),((0,500),),((0,2500),),((0,.2),(.3,1),(.55,.3)))),-15,1.3,.3,.1)
for i,p in enumerate((1.08,1.2,.96)):snd(f'hisetsu-hit-{i+1}',.4,lambda m:(kiru(m,0,p,1,1+i),body(m,1.05*p,-4),sode(m,0,-6,1.2),yuki(m,.02,.15,4,-9)),-3.3,1.7,.18,.06)
snd('hisetsu-hold',.16,lambda m:kachi(m,0,0,1.1),-12,1.3,.1,.04)
snd('hisetsu-hit-5',1.05,lambda m:([kiru(m,.012*k,.75+.1*k,-1.5*k,1+k%3) for k in range(5)],body(m,.74,0),heavy(m,.78,.02,3),yuki(m,.03,.6,16,-7,.9)),-1.4,2,.45,.14)
snd('kahyou-stab',.3,lambda m:(m.rec(ST+'mud02.ogg',0,-2,.85).rec(BL(2),0,-2,1,dur=.2).rec(B+'rock_breaking_03.ogg',0,-2,1)),-8,1.5,.15,.05)
snd('kahyou-run',.26,lambda m:koori(m,0,.19,12,0,.95),-9,1.4,.08,.02)
snd('kahyou-fangs',.12,lambda m:kaze(m,0,.065,0,1.1),-10,1.4,.03,.01)
snd('kahyou-hit-1',.7,lambda m:(body(m,.85,0),heavy(m,.88,.08,2),m.rec(B+'rock_breaking_01.ogg',0,0,.8).rec(B+'glass_breaking_04.ogg',0,-6,.65,lp=6000).rec(BITE[0],0,-3,.6)),-2,1.9,.22,.07)
snd('kahyou-grind',.5,lambda m:(flow(m,B+'rock_falling_07.ogg',0,.4,0,.05,((0,.5),(.4,.7)),((0,150),),((0,3500),),((0,.6),(.4,1)),.15,.6,14),koori(m,0,.38,9,-5,.7)),-5,1.6,.12,.04)
snd('kahyou-hit-3',1.15,lambda m:(body(m,.7,0),m.rec(B+'glass_breaking_01.ogg',0,-2,.6,lp=6500).rec(B+'glass_breaking_04.ogg',.01,-4,.55,lp=6000).rec(B+'rock_breaking_01.ogg',0,0,.65),heavy(m,.74,.02,3),koori(m,.04,.75,18,-7,.7)),-1.3,2,.4,.12)
snd('senkahyou-sweep',.35,lambda m:(sode(m,.05,0,.85),kaze(m,.02,.22,-3,1)),-8,1.4,.12,.04)
snd('senkahyou-storm',1.08,lambda m:(flow(m,WV.format(4),0,.91,0,.1,((0,1),(.35,1.5),(.91,1.2)),((0,220),),((0,1800),(.35,4800),(.91,3000)),((0,.2),(.33,1),(.75,.9),(.91,0)),.22,.5,5),hana(m,.05,.75,34,-7,.95),koori(m,.35,.5,12,-11,1.1)),-7,1.5,.25,.08)
for i,p in enumerate((.95,1.08,.84)):snd(f'senkahyou-hit-{i+1}',.42,lambda m:(body(m,p,-2),puff(m,0,-1,p),m.rec(ST+'leaves02.ogg',0,-1,.8*p,dur=.2).rec(B+'rock_breaking_03.ogg',0,-4,1.1*p,dur=.12),koori(m,.01,.15,5,-8,.9*p)),-3.3,1.7,.15,.05)
snd('senkahyou-hit-4',1.15,lambda m:(body(m,.72,0),m.rec(B+'glass_breaking_04.ogg',0,-3,.6,lp=6000).rec(TH+'07.wav',0,0,.9).rec(B+'rock_breaking_01.ogg',0,-1,.75),heavy(m,.76,.02,3),puff(m,0,-1,.7),koori(m,.03,.7,12,-8,.7),hana(m,.03,.7,14,-8,.8)),-1.4,2,.4,.12)
snd('rikka-vanish',.18,lambda m:kaze(m,0,.13,0,1.4),-9,1.4,.05,.01)
for i,p in enumerate((1.1,1.24,.98)):snd(f'rikka-hit-{i+1}',.32,lambda m:(kiru(m,0,p,1,1+i),kaze(m,.02,.07,-8,1.5*p),body(m,1.08*p,-5)),-3.5,1.7,.2,.07)
for i,p in enumerate((.95,1.05,1.16)):snd(f'rikka-petal-{i+1}',.16,lambda m:m.rec(CL2,.02,0,1.3*p,align='pk',dur=.08).rec(PAP[i],0,-2,1.5*p,dur=.07),-12,1.4,.12,.04)
snd('rikka-hit-7',1.3,lambda m:(kiru(m,0,.66,0,1),body(m,.66,1),heavy(m,.7,.02,3),m.rec(CL,0,-1,.5,align='pk',dur=.5,r=.3).rec(TH+'04.wav',0,-2,.8),puff(m,0,0,.6),hana(m,.01,.9,34,-4,.8)),-1.2,2.1,.5,.15)
snd('zetsuei-vanish',.2,lambda m:(flow(m,AIR,0,.12,0,.1,((0,1.4),(.12,.6)),((0,900),),((0,6500),(.12,1200)),((0,1),(.12,0)))),-12,1.3,.25,.08)
def f(m):
    for i in range(9):t=.1*i;flow(m,WV.format(2+i%2),t,.16,-2+.2*i,.08*i,((0,1),(.08,1.6+.05*i),(.16,1)),((0,200),),((0,1000),(.08,3200+200*i),(.16,1000)),((0,0),(.08,1),(.16,0)),.1,.25)
    hana(m,.1,.75,18,-10,.9)
snd('zetsuei-dance',1,f,-9,1.4,.15,.05)
for i,p in enumerate((1.18,1.04,1.32)):snd(f'zetsuei-hit-{i+1}',.3,lambda m:(kiru(m,0,p,1,1+i),body(m,1.1*p,-5)),-3.8,1.7,.13,.05)
snd('zetsuei-hit-9',1.5,lambda m:(kiru(m,0,.6,-1,2),body(m,.6,1),heavy(m,.66,.02,3),puff(m,0,0,.5),flow(m,WV.format(1),0,1,0,.3,((0,1.1),(.35,1.7),(1,.9)),((0,130),),((0,3500),(.3,5500),(1,900)),((0,1),(.35,.8),(1,0)),.2,.4,6),hana(m,.01,1,36,-5,.8)),-1.1,2.1,.5,.14)
snd('zetsuei-appear',.3,lambda m:sode(m,.05,0,1),-11,1.4,.2,.07)
snd('reiou-fade',.9,lambda m:flow(m,WV.format(1),0,.7,0,.4,((0,.8),(.7,.3)),((0,70),),((0,2500),(.7,180)),((0,.5),(.15,1),(.7,0)),.06,.15,4),-10,1.4,.6,.2)
snd('reiou-petal',.9,lambda m:[m.rec(PAP[i%4],.03+.19*i,-1-1.5*i,1.2+.1*(i%2),dur=.09,r=.06) for i in range(4)],-19,1.2,.5,.18)
snd('reiou-hit-1',.9,lambda m:(m.click(0,-1,4000,5).rec(BL(1),0,0,1,dur=.5,r=.4).rec(BL(3),0,-2,1.5,dur=.15).rec(SW+'9.wav',0,-3,1.9,align='pk'),m.sub(0,-5,200,70,.14)),-2.6,1.6,.9,.2)
snd('reiou-suck',.36,lambda m:(flow(m,WV.format(1),0,.275,0,.3,((0,.8),(.275,2.2)),((0,150),(.275,900)),((0,1500),(.275,7500)),((0,.05),(.26,1),(.275,.2)),.08,.25),hana(m,0,.25,18,-6,1)),-6,1.5,.03,.01)
snd('reiou-hit-2',1.6,lambda m:(body(m,.5,1),heavy(m,.58,.02,3),m.rec(BL(2),0,-4,.6,dur=.4,r=.3).rec(TH+'04.wav',0,-1,.6).rec(CL,0,-2,.4,align='pk',dur=.6,r=.4),puff(m,0,0,.45),gust(m,0,1.1,-2,.7,3500,1,90),hana(m,.05,1.1,22,-9,.8)),-1,2.1,.9,.2)
# ==== 絵の直しで足した瞬間(ピクシー・ザンの大技に、飛びこみ・急降下が入った) ====
snd('gigalight-swoop',.2,lambda m:(hane(m,.02,-4),kaze(m,0,.135,0,1.3)),-6,1.5,.04,.01)
snd('cosmic-dive',.12,lambda m:kaze(m,0,.06,0,1.45),-6,1.5,.03,.01)
snd('astral-ride',.22,lambda m:(kaze(m,0,.155,0,1.2),flow(m,STM.format(2),0,.155,-5,.1,((0,1),(.155,1.7)),((0,900),),((0,8000),),((0,.3),(.155,1)))),-6,1.5,.04,.01)
snd('dark-leap',.4,lambda m:(m.rec(B+'rock_breaking_03.ogg',0,-5,.9,dur=.12),shu(m,0,.24,0,.95),shu(m,.27,.12,-1,1.3)),-9,1.4,.08,.02)
snd('axis-rush',.24,lambda m:(shu(m,0,.17,0,1.15),m.rec(ST+'gravel.ogg',0,-5,1.2,dur=.1)),-7,1.5,.05,.01)
save_sources()
