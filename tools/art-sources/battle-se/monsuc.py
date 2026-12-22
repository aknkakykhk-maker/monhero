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
# 衝撃を飛ばす・外れ
m=M('shock-shot',.5);m.click(0,-3).rec(F+'shot_02.ogg',0,-2,.8).sub(0,-2,300,95,.2).whoosh(.09,.09,.3,-1,500,2600);m.out(-4)
m=M('miss-by',.5);m.whoosh(.1,.1,.32,0,450,2300).rec('swishes-sound-pack/swish-9.wav',.1,-5,.8,align='pk');m.out(-6)
m=M('wall-far',.8);m.rec(B+'rock_breaking_01.ogg',0,0,.7,lp=2200).sub(0,-2,150,60,.25);m.verb(.9,.45).out(-12)
# 舌
m=M('lick-out',.5);m.rec(W+'slime_05.ogg',.0,-2,1.3).whoosh(.12,.12,.1,-3,500,2300).rec(W+'splash_14.ogg',.12,-5,1.2).rec(W+'slime_08.ogg',.2,-6,1.2);m.out(-6)
# ガード・吹き飛ばし
m=M('guard-set',.45);m.rec(B+'metal_hit_05.ogg',0,-4,1.3).tone(0,[880,1320],.4,-6,.004,.12);m.out(-11)
m=M('guard-hit',.95);m.click(0,-3).rec('10-impactshield-blocks/impact.4.ogg',0,0,.9).rec(B+'metal_hit_04.ogg',0,-3,.75).rec(S+'gong_01.ogg',0,-9,1.2,dur=.6,r=.4).sub(0,-1,200,72,.3).rec(B+'hit_06.ogg',0,-3,.9);m.verb(.6,.2).out(-3,1.6)
m=M('blow-swing',.55);m.whoosh(.29,.28,.2,0,220,1900).rec(B+'rock_falling_07.ogg',.05,-10,.6);m.out(-5)
m=M('blow-spin',.5)
for k,t in enumerate((.0,.11,.21,.3)):m.whoosh(t+.05,.05,.07,-2-2*k,500,2400-250*k)
m.out(-8)
# 花びら
m=M('petal-swirl',.62);m.whoosh(.5,.48,.06,-2,700,2800).sparks(0,.55,16,-12,1800,5000,.03,.8)
for k in range(5):m.whoosh(.06+.1*k,.05,.05,-9+k,900,3000)
m.gate(.58,25).out(-9)
m=M('petal-gust',.4);m.whoosh(.2,.2,.15,0,500,2500);m.out(-6)
for i in range(3):
    m=M(f'petal-cut-{i+1}',.7);p=(1,1.09,.86)[i];m.click(0,-5).rec(R+f'blade_0{i+1}.ogg',0,-4,.8*p,align='on').rec(R+'spell_01.ogg',0,-5,1.2*p,dur=.25,r=.15).rec(B+'hit_10.ogg',0,-3,.8*p).sub(0,-2,260*p,85,.2).rec(B+'rock_falling_04.ogg',.03,-9,p)
    if i==2:m.sub(0,1,200,58,.35).rec(B+'rock_breaking_03.ogg',0,-3,.8)
    m.verb(.4,.15).out(-3 if i==2 else -5,1.5)
m=M('petal-fall',1.0);m.whoosh(.1,.1,.6,-4,700,2300).sparks(0,.8,16,-10,1800,4800,.07);m.verb(.8,.3).out(-11)
# 光線(モッチ砲 / 超モッチ砲)
def cannon(tag,big,D,G):
    p=.84 if big else 1
    m=M(f'cannon-charge{tag}',G+.05);m.tone(0,[260*p,391*p,524*p],G,-5,G*.9,9,.006,4,g=1.1).whoosh(G,G-.02,.02,-3,300,3800).sparks(0,G,34 if big else 16,-12,2200,6000,.03,.6)
    if big:m.rec(S2+'thunder_01.ogg',.0,-8,1.3,dur=G,r=.05,align='on').tone(0,[65,98],G,-8,G*.9,9,saw=9,g=.5)
    for k in range(10 if big else 5):n_=10 if big else 5;m.sub(G*(1-(1-k/n_)**1.6),-13+k*.8,220+16*k,110,.07)
    m.gate(G-(.07 if big else .05),14).out(-6)
    m=M(f'cannon-fire{tag}',D+.2);n=int(D*SR);u=np.arange(n)/SR;car=np.zeros(n)
    for f in (110*p,110.9*p,220*p,331*p,442*p,663*p):car+=((u*f*(1+.08*np.exp(-u/.04)))%1-.5)
    car=np.tanh(filt(car,160,3600)*1.4);nz=filt(RNG.normal(size=n),1200,7000);tr=.75+.25*np.sin(2*np.pi*27*u)
    m.add(fade((car/np.abs(car).max()+.55*nz/np.abs(nz).max())*tr*np.minimum(1,u/.005),.001,.05),0,-3)
    m.click(0,-2,1500,16).rec(F+'cannon_05.ogg',0,0,p).rec('explosion-0/explosion.wav',0,-5,1.2*p,dur=.4,r=.2).sub(0,0,300,80,.3)
    for k,t in enumerate(np.arange(.09,D-.05,.13)):m.sub(t,-4,240,95,.13).rec(B+('hit_10.ogg','hit_03.ogg','breaking_02.ogg')[k%3],t,-4,.9+.05*k,dur=.12).rec(B+'rock_falling_04.ogg',t+.03,-12,1)
    m.verb(.35,.12).out(-2.5,1.8)
cannon('',False,.5,.67);cannon('-big',True,.7,1.19)
m=M('cannon-burst',1.2);m.click(0,-2).sub(0,0,220,56,.45).rec('explosion-0/explosion.wav',0,-1,.85,r=.3).rec(F+'cannon_01.ogg',0,-2,.9).rec(B+'rock_breaking_01.ogg',.0,-4,.8).rec(R+'spell_01.ogg',0,-5,.9);m.sparks(.05,.6,20,-14);m.verb(.9,.25).out(-1.5,1.9)
m=M('crit-boom',1.4);m.click(0,-1).rec(F+'bang_01.ogg',0,-1,.8).rec(B+'metal_hit_04.ogg',0,-4,.8).tone(0,[1174,1760,2349],1.2,-9,.002,.32).tone(0,[587,881],1,-8,.002,.24,saw=4).sub(0,0,190,48,.6).sparks(.05,.8,18,-15,2600,7000);m.verb(1.1,.3).out(-2,1.7)
m=M('final-blast',2.6);m.click(0,0).sub(0,1,200,42,1.0).rec('mechanical-explosion/mechanical_explosion.ogg',0,0,.75).rec('chunky-explosion/Chunky_Explosion.mp3',0,-1,1.15,dur=2.2,r=1).rec(F+'cannon_01.ogg',0,-1,.75).rec(B+'rock_breaking_01.ogg',.02,-3,.65).rec(F+'fw_03.ogg',.05,-6,.8).rec(B+'rock_falling_03.ogg',.35,-10,.8).rec(B+'rock_falling_01.ogg',.6,-13,.8);m.verb(1.6,.3).out(-1,2.2)
m=M('golem-fall',2.0);m.click(0,-3).sub(0,1,170,45,.7).rec(B+'rock_breaking_01.ogg',0,0,.6).rec(F+'cannon_04.ogg',0,-2,.8).rec(B+'hit_06.ogg',0,-2,.55).rec(B+'rock_falling_03.ogg',.12,-4,.7).rec(B+'rock_falling_01.ogg',.35,-6,.75).rec(B+'falling_04.ogg',.45,-10,.7);m.verb(1.0,.22).out(-1.5,1.9)
m=M('ko-stamp',2.2);m.click(0,0).sub(0,0,220,50,.7).rec(S+'gong_02.ogg',0,-2,.7).rec(S+'gong_01.ogg',0,-3,.55).rec(F+'cannon_01.ogg',0,-1,1)
for k,t in enumerate((0,.11,.24)):m.rec('metal-impact-sounds/bing1.wav',t,-6-k,1).tone(t,[1245,2490,3735],.9,-9-k,.001,.3)   # 終わりの鐘を3つ
m.verb(1.3,.3).out(-1.5,1.9)
m=M('fight-hit',1.2);m.click(0,-2).sub(0,0,210,58,.45).rec(S+'gong_02.ogg',0,-2,.9).rec(F+'bang_01.ogg',0,-2,.9).rec(B+'metal_hit_04.ogg',0,-5,.8);m.verb(.9,.25).out(-2,1.7)
save_sources()
