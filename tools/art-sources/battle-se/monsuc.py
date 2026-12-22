# モンサクの試合の音。python3 monsuc.py <opengameart のフォルダ> <出す先>
from selib import *
V='crowd/'
def loop(f,a,sec,name,out,x=.6,lp=0,hp=0):   # 観客: a 秒から sec 秒。終わり x 秒を頭へ重ねて、つなぎ目を無くす
    m=M(name,sec);y=src(f)[int(a*SR):int((a+sec+x)*SR)].copy();n=int(x*SR);y[:n]=y[:n]*np.sqrt(np.linspace(0,1,n))+y[-n:]*np.sqrt(np.linspace(1,0,n));m.x=filt(y[:int(sec*SR)],hp or 180,lp);m.x/=np.abs(m.x).max()
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','56k',f'{OUT}/{name}.mp3'],input=(m.x*.5*32767).astype('<i2').tobytes(),check=True)
def crowd(name,parts,sec,a,r,out):
    m=M(name,sec)
    for f,s0,t,db,rate in parts:
        y=src(f)[int(s0*SR):int((s0+(sec-t)*rate)*SR)];y=y/np.abs(y).max();k=int(len(y)/rate);m.add(np.interp(np.arange(k)*rate,np.arange(len(y)),y),t,db)
    m.x=fade(filt(m.x,200),a,r);m.out(out,1.2)
loop(V+'murmur-686975.mp3',1,10,'crowd-bed',-6,lp=5000)
crowd('crowd-ooh',[(V+'ooh-264499.mp3',5.92,0,0,1),(V+'ooh-264499.mp3',11.35,.08,-4,.94)],1.9,.03,.7,-4)
crowd('crowd-cheer',[(V+'cheer-678542.mp3',.6,0,0,1),(V+'cheer-678541.mp3',.2,.05,-3,.96)],2.4,.12,1.2,-4)
crowd('crowd-roar',[(V+'cheer-678542.mp3',12,0,0,1),(V+'cheer-678541.mp3',14.5,.05,-1,.93),(V+'cheer-678542.mp3',.6,.1,-3,1.06),(V+'ooh-264499.mp3',5.92,0,-4,.97)],5,.06,2.4,-3)
# 足音・跳ぶ・落ちる
m=M('step-mochi',.25);m.rec(W+'slime_16.ogg',0,-3,1.3).rec(B+'wood_hit_02.ogg',0,-4,1.5,dur=.09);m.out(-9)
for i in(0,1):
    m=M(f'step-rock-{i+1}',.8);m.click(0,-10).sub(0,0,170-12*i,58,.3).rec(B+('hit_08.ogg','hit_06.ogg')[i],0,-1,.7).rec(B+'rock_hit_01.ogg',0,-3,.6).rec(B+('rock_falling_02.ogg','rock_falling_01.ogg')[i],.03,-5,.75).rec(B+'rock_falling_08.ogg',.12,-11,.9);m.verb(.6,.15).out(-3)
m=M('hop',.3);m.whoosh(.09,.09,.12,0,350,1500).rec(W+'bubble_02.ogg',.0,-4,1.4);m.out(-9)
m=M('land-mochi',.4);m.rec(W+'slime_16.ogg',0,0,.8).sub(0,-2,240,90,.18).rec(W+'slime_04.ogg',0,-4,1);m.out(-7)
m=M('fall-mochi',.9);m.click(0,-10).rec(W+'slime_04.ogg',0,0,.7).sub(0,0,220,70,.32).rec(B+'hit_06.ogg',0,-3,.8).rec(B+'rock_falling_04.ogg',.08,-12,1).rec(W+'slime_16.ogg',.24,-7,1.05).rec(W+'slime_16.ogg',.41,-13,1.25);m.verb(.5,.12).out(-4)
# 打撃: 溜め → 踏みこみ → 当たり(体 / 岩)
m=M('smash-gather',.48);m.whoosh(.42,.38,.03,-2,250,1100).tone(0,[98,147],.44,-7,.3,9,saw=5,g=.35);m.gate(.45,30).out(-9)
m=M('smash-dash',.24);m.whoosh(.13,.13,.1,0,400,2600);m.gate(.22,20).out(-7)
def hitbody(i):
    p=(1,.92)[i];m=M(f'hit-body-{i+1}',.85);m.click(0,-3).rec('thwack-sounds/thwack-07.wav',0,-3,p).rec('thwack-sounds/thwack-10.wav',0,-3,.9*p).rec(B+'hit_01.ogg',0,0,.8*p).rec(W+'slime_04.ogg',0,-3,.85*p).sub(0,0,230*p,64,.34).rec(B+'breaking_02.ogg',.0,-6,p).rec(B+'rock_falling_03.ogg',.06,-14,1.1);m.verb(.5,.17).out(-1.5,1.8)
hitbody(0);hitbody(1)
for i in(0,1):
    p=(1,.9)[i];m=M(f'hit-rock-{i+1}',1.15);m.click(0,-2).sub(0,0,215*p,56,.42).rec(B+'rock_breaking_01.ogg',0,0,.85*p).rec(B+'metal_hit_04.ogg',0,-6,.55*p).rec(F+'cannon_04.ogg',0,-4,1.1*p,dur=.4,r=.2).rec(B+'rock_breaking_03.ogg',0,-4,.8*p).rec(B+'rock_falling_01.ogg',.1,-7,.9*p).rec(B+'rock_falling_09.ogg',.28,-13,.9);m.verb(.7,.2).out(-1.5,1.8)
m=M('rock-stretch',.45);m.rec(B+'rock_falling_07.ogg',0,-8,.6).whoosh(.13,.13,.12,0,300,2200).rec(B+'rock_breaking_02.ogg',.02,-8,1.5,dur=.14);m.out(-5)
m=M('rock-return',.4);m.whoosh(.05,.05,.2,-3,400,1300).rec(B+'rock_hit_01.ogg',.26,0,.6).sub(.26,-3,150,70,.12);m.out(-10)
# 外れ
m=M('miss-by',.5);m.whoosh(.1,.1,.32,0,450,2300).rec('swishes-sound-pack/swish-9.wav',.1,-5,.8,align='pk');m.out(-6)
# 舌
m=M('lick-out',.5);m.rec(W+'slime_05.ogg',.0,-2,1.3).whoosh(.12,.12,.1,-3,500,2300).rec(W+'splash_14.ogg',.12,-5,1.2).rec(W+'slime_08.ogg',.2,-6,1.2);m.out(-6)
# ガード・吹き飛ばし
m=M('guard-set',.45);m.rec(B+'metal_hit_05.ogg',0,-4,1.3).tone(0,[880,1320],.4,-6,.004,.12);m.out(-11)
m=M('guard-hit',.95);m.click(0,-3).rec('10-impactshield-blocks/impact.4.ogg',0,0,.9).rec(B+'metal_hit_04.ogg',0,-3,.75).rec(S+'gong_01.ogg',0,-9,1.2,dur=.6,r=.4).sub(0,-1,200,72,.3).rec(B+'hit_06.ogg',0,-3,.9);m.verb(.6,.2).out(-3,1.6)
m=M('blow-swing',.55);m.whoosh(.29,.28,.2,0,220,1900).rec(B+'rock_falling_07.ogg',.05,-10,.6);m.out(-5)
m=M('blow-spin',.5)
for k,t in enumerate((.0,.11,.21,.3)):m.whoosh(t+.05,.05,.07,-2-2*k,500,2400-250*k)
m.out(-8)
# ---- 技ごとの音(2026-12-23 社長「属性ぽくしないで。もっと技に合わせたエフェクトで」)。火・雷・氷・魔法に聞こえる材料は使わない ----
def boing(m,t,db,f=210,dur=.34,p=1):   # もちの弾み: 高さがぷるんと揺れて収まる
    n=int(dur*SR);u=np.arange(n)/SR;f_=f*p*(1+.55*np.exp(-u/.05)+.16*np.sin(2*np.pi*13*u)*np.exp(-u/.13));q=2*np.pi*np.cumsum(f_)/SR
    return m.add(fade((np.sin(q)+.45*np.sin(2*q)+.25*np.sin(3*q))*np.exp(-u/(dur*.36)),.002,.04),t,db)
# もちき: もちが縮んで、体当たりで弾む
m=M('mochiki-gather',.48)
for k in range(4):m.rec(W+'slime_05.ogg',.02+.1*k,-9+k,.75+.12*k,dur=.14)
m.whoosh(.42,.36,.03,-6,250,900);m.gate(.45,30).out(-9)
for i in(0,1):
    p=(1,.93)[i];m=M(f'mochiki-hit-{i+1}',.95);m.click(0,-6).rec(W+'slime_04.ogg',0,0,.7*p).rec(W+'slime_16.ogg',0,-1,.75*p).rec(B+'hit_01.ogg',0,-1,.7*p).rec(B+'hit_08.ogg',0,-2,.8*p).sub(0,0,210*p,66,.32);boing(m,.012,-3,205,.42,p);m.rec(B+'rock_falling_04.ogg',.07,-12,.9*p).rec(W+'slime_02.ogg',.16,-10,1.1);m.verb(.4,.13).out(-1.5,1.8)
# でこぴん: 指を引きしぼる → ピシッ
m=M('flick-gather',.48);m.rec('100-cc0-metal-and-wood-sfx/wood_squeak_01.ogg',.04,-4,.8,dur=.36,r=.05).rec(B+'rock_falling_07.ogg',.1,-9,.5);m.gate(.44,20).out(-12)
m=M('flick-snap',.3);m.click(0,0,3000,7).rec(B+'hit_05.ogg',0,-1,1).rec(S2+'hit_03.ogg',0,-2,1).whoosh(.05,.05,.1,-3,900,4200);m.out(-5)
for i in(0,1):
    p=(1,1.07)[i];m=M(f'flick-hit-{i+1}',.7);m.rec(B+'rock_falling_04.ogg',.07,-11,1.3).rec(B+'rock_falling_06.ogg',.15,-14,1.1).click(0,1,2600,9).rec('thwack-sounds/thwack-04.wav',0,-1,p).rec(B+'hit_05.ogg',0,-2,.85*p).rec('thwack-sounds/thwack-07.wav',0,-2,p).rec(W+'slime_16.ogg',.004,-3,1.05*p).sub(0,-1,260*p,90,.2);boing(m,.03,-9,300,.3,p);m.verb(.4,.14).out(-1.5,1.8)
m=M('flick-wind',.5);m.click(0,-1,2600,8).rec(B+'hit_05.ogg',0,-2,.75).sub(0,-3,300,95,.16).whoosh(.1,.1,.3,0,600,3200);m.out(-4)
# アッパー: 下から突き上げる風
m=M('upper-rise',.4);m.whoosh(.15,.15,.06,0,260,3400).rec('swishes-sound-pack/swish-9.wav',.13,-5,.6,align='pk').rec(B+'rock_falling_07.ogg',.0,-11,.7).rec(S2+'air_03.ogg',.03,-9,.8);m.gate(.3,60).out(-5)
# さくら吹雪: 花びらの風 → 細い斬れ3回 → 舞い落ちる
def flutter(m,t,dur,n,db):
    for k in range(n):m.rec(S+f'paper_0{1+k%4}.ogg',t+dur*(k+RNG.random()*.6)/n,db-3*RNG.random(),1.5+.7*RNG.random(),dur=.07,r=.04,hp=900)
    return m
m=M('petal-swirl',.62)
for k in range(4):m.whoosh(.12+.13*k,.11,.07,-6+k,600,2400)
flutter(m,.03,.5,11,-9);m.gate(.58,25).out(-9)
m=M('petal-gust',.42);m.whoosh(.2,.2,.17,0,450,2300);flutter(m,.05,.28,8,-8);m.out(-6)
for i in range(3):
    p=(1,1.1,.84)[i];m=M(f'petal-cut-{i+1}',.6);m.click(0,-4,4000,6).rec(R+f'blade_0{i+1}.ogg',0,0,.95*p).whoosh(.02,.02,.09,-3,1200,4600).sub(0,-6,280*p,120,.1);flutter(m,.04,.25,6,-11)
    if i==2:m.rec(B+'hit_01.ogg',0,-3,.9).sub(0,-2,210,70,.25)
    m.verb(.4,.16).out(-3 if i==2 else -5,1.5)
m=M('petal-fall',1.0);m.whoosh(.12,.12,.6,-5,500,1900);flutter(m,0,.85,16,-7);m.verb(.6,.2).out(-12)
# モッチ砲: もちをこねるように力が集まる → 太い光線 → もちがはじける
def cannon(tag,big,D,G):
    p={'':1,'-mid':.92,'-big':.84}[tag]
    m=M(f'cannon-charge{tag}',G+.05);m.tone(0,[196*p,294*p,392*p],G,-4,G*.9,9,.008,4,g=1.0).whoosh(G,G-.02,.02,-6,250,2400)
    N=9 if big else 5
    for k in range(N):t=G*(1-(1-k/N)**1.5);m.rec(W+('slime_05.ogg','slime_09.ogg')[k%2],t,-9+k*.7,.6+.07*k,dur=.16).sub(t,-10+k*.8,190+12*k,100,.09)
    m.gate(G-(.07 if big else .05),14).out(-6)
    m=M(f'cannon-fire{tag}',D+.2);n=int(D*SR);u=np.arange(n)/SR;car=np.zeros(n)
    for f in (98*p,98.8*p,196*p,294*p,392*p,588*p):
        q=2*np.pi*np.cumsum(f*(1+.09*np.exp(-u/.05)+.012*np.sin(2*np.pi*11*u)))/SR;car+=sum(np.sin(q*h)/h**1.2 for h in range(1,7))
    car=np.tanh(filt(car/np.abs(car).max(),150,3200)*2.2);nz=filt(RNG.normal(size=n),700,3800);tr=.8+.2*np.sin(2*np.pi*15*u)
    m.add(fade((car+.35*nz/np.abs(nz).max())*tr*np.minimum(1,u/.005),.001,.05),0,-3)
    m.click(0,-3,1500,16).rec(F+'cannon_04.ogg',0,-1,p,lp=4500).rec(W+'splash_10.ogg',0,-3,.6*p).sub(0,0,300,80,.3)
    for k,t in enumerate(np.arange(.09,D-.05,.13)):m.sub(t,-3,230,95,.13).rec(B+('hit_08.ogg','hit_06.ogg')[k%2],t,-4,.95+.05*k,dur=.12).rec(W+'slime_16.ogg',t,-6,.9+.06*k)
    m.verb(.3,.1).out(-2.5,1.8)
cannon('',False,.5,.67);cannon('-big',True,.7,1.19)
def splat(m,big):   # もちがはじけて、ちぎれたもちがぽてぽて落ちる
    p=.72 if big else 1
    m.click(0,-3).sub(0,1 if big else 0,220*p,44 if big else 58,.9 if big else .42).rec(W+'slime_04.ogg',0,0,.6*p).rec(W+'splash_10.ogg',0,-1,.5*p).rec(S+'plop_01.ogg',0,-1,.7*p).rec(W+'slime_16.ogg',.0,-1,.62*p).rec(B+'hit_08.ogg',0,-1,.62*p).rec(B+'hit_01.ogg',0,-2,.7*p);boing(m,.015,-4,170*p,.6 if big else .4)
    for k in range(9 if big else 4):t=.2+(.13 if big else .11)*k+.05*RNG.random();m.rec(W+('slime_16.ogg','slime_02.ogg','slime_12.ogg')[k%3],t,-10-k*.9,.85+.5*RNG.random(),dur=.14)
    return m
m=M('cannon-burst',1.1);splat(m,False).verb(.6,.17).out(-1.5,1.9)
# とどめ: もちに包まれて、ぷくーっとふくらむ(0.17秒)→ ばちん → もちが四方へ → 画面にぺたっ
m=M('mochi-swell',.2);n=int(.165*SR);u=np.arange(n)/SR;q=2*np.pi*np.cumsum(170*(1+2.1*(u/.165)**1.6))/SR
m.add((np.sin(q)+.4*np.sin(2*q)+.25*np.sin(3*q))*np.minimum(1,u/.01)*(.4+.6*u/.165),0,-1).rec(W+'slime_05.ogg',.02,-5,1.5,dur=.13);m.gate(.158,8).out(-5)
m=M('final-blast',2.4);m.click(0,3,1400,16).rec('thwack-sounds/thwack-04.wav',0,1,.8).rec(B+'hit_05.ogg',0,-1,.7).rec(F+'shot_02.ogg',0,-1,.7);splat(m,True).rec(F+'cannon_01.ogg',0,-2,.62,lp=4000).rec(S+'slam_02.ogg',0,-1,.6).whoosh(.06,.05,.4,-7,400,2200);m.verb(1.2,.22).out(-1,2.2)
m=M('mochi-stick',.5);m.rec(W+'slime_16.ogg',0,0,1).rec(W+'slime_02.ogg',.01,-3,.9).rec(W+'slime_08.ogg',.09,-9,.8,dur=.3,r=.15).click(0,-8);m.out(-5)
m=M('crit-boom',1.4);m.click(0,-1).rec(S+'slam_03.ogg',0,-1,.8).rec(B+'hit_01.ogg',0,-1,.6).rec(B+'metal_hit_04.ogg',0,-4,.8).tone(0,[1174,1760,2349],1.2,-9,.002,.32).tone(0,[587,881],1,-8,.002,.24,saw=4).sub(0,0,190,48,.6);m.verb(1.1,.3).out(-2,1.7)
m=M('golem-fall',2.0);m.click(0,-3).sub(0,1,170,45,.7).rec(B+'rock_breaking_01.ogg',0,0,.6).rec(F+'cannon_04.ogg',0,-2,.8).rec(B+'hit_06.ogg',0,-2,.55).rec(B+'rock_falling_03.ogg',.12,-4,.7).rec(B+'rock_falling_01.ogg',.35,-6,.75).rec(B+'falling_04.ogg',.45,-10,.7);m.verb(1.0,.22).out(-1.5,1.9)
m=M('ko-stamp',2.2);m.click(0,0).sub(0,0,220,50,.7).rec(S+'gong_02.ogg',0,-2,.7).rec(S+'gong_01.ogg',0,-3,.55).rec(F+'cannon_01.ogg',0,-1,1)
for k,t in enumerate((0,.11,.24)):m.rec('metal-impact-sounds/bing1.wav',t,-6-k,1).tone(t,[1245,2490,3735],.9,-9-k,.001,.3)   # 終わりの鐘を3つ
m.verb(1.3,.3).out(-1.5,1.9)
m=M('fight-hit',1.2);m.click(0,-2).sub(0,0,210,58,.45).rec(S+'gong_02.ogg',0,-2,.9).rec(S+'slam_03.ogg',0,-2,.8).rec(B+'metal_hit_04.ogg',0,-5,.8);m.verb(.9,.25).out(-2,1.7)
# 大モッチ砲(3段階のまん中)。前の音の作りが変わらないよう、いちばん後で作る
cannon('-mid',False,.62,.85)
save_sources()
