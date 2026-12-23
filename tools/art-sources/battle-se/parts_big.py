# 看板の大技だけの専用の音(x-)。parts.py から読む。決まりは parts.py の頭
import __main__ as Z
globals().update({k:v for k,v in vars(Z).items() if not k.startswith('__')})
def rng(r):globals()['RNG']=r
B_,K_=B,K
def ryu(m,t,dur,db,p,up):   # 竜・狼が走りぬける: 声 + 風のうねり(声の高さは動きに合わせて動く)
    flow(m,R+'creature_roar_03.ogg',t,dur,db,.05,((0,.6*p),(dur*.5,(1 if up else .8)*p),(dur,(1.15 if up else .55)*p)),((0,120),),((0,3500),(dur,5000 if up else 2200)),((0,.2),(dur*.2,1),(dur*.7,.8),(dur,0)),.1,.4,7)
    return flow(m,WV.format(3),t,dur,db-1,.2,((0,.8*p),(dur*.6,(2 if up else 1.6)*p),(dur,1.2*p)),((0,150),),((0,2500),(dur*.6,7500),(dur,3000)),((0,.2),(dur*.5,1),(dur,0)),.2,.5,5)
# ==== ハム ====
P('x-ham-ryu-up',1.2,'hit',lambda m:(ryu(m,0,1.1,0,1,1),[swish(m,.1+.13*i,-7,.8+.09*i,3) for i in range(7)],m.sub(0,-4,140,60,.4)),1.8,.6,.16)
P('x-ham-taihou',1.3,'hit',lambda m:(m.click(0,1,900,16).rec(F+'cannon_02.ogg',0,0,.75,dur=1.1,r=.7),onara(m,.5,70,46,-2),body(m,.5,0),puff(m,0,0,.45),big(m,0,1.2,0,.9,5500,80)),2.1,.6,.14)
P('x-ham-star',.7,'mid',lambda m:(flow(m,WV.format(2),0,.62,0,.2,((0,2.2),(.62,.9)),((0,500),(.62,150)),((0,9000),(.62,5000)),((0,.1),(.45,.8),(.62,1)),.06,.3),flow(m,STM.format(2),0,.62,-5,.1,((0,2),(.62,1)),((0,1200),),((0,10000),(.62,5000)),((0,.2),(.62,1)),.04,.2)),1.6,.05,.02)
P('x-ham-shun',1,'hit',lambda m:([body(m,1.1-.04*i,-7+1.2*i,.034*i) for i in range(6)],m.rec(TH+'04.wav',.2,0,.7),body(m,.6,1,.2),puff(m,.2,0,.6),big(m,.2,.75,-1,1,6000,110)),2,.4,.12)
P('x-ham-ankei',1.5,'hit',lambda m:(m.sub(0,2,95,34,.7).rec(B+'hit_08.ogg',0,0,.38).rec(SLAM,0,-2,.42,dur=.6,r=.4),puff(m,0,0,.42),flow(m,WV.format(3),.02,1.2,-1,.2,((0,1),(.4,1.8),(1.2,1.2)),((0,200),),((0,6500),(1.2,1500)),((0,1),(.4,.6),(1.2,0)),.12,.35),[m.rec(B+'rock_breaking_03.ogg',.02+.03*i,-7-i,1.3+.1*i,dur=.1) for i in range(4)]),2.1,1,.2)
P('x-ham-ryu-down',1.7,'hit',lambda m:(body(m,.5,1),fall(m,0,.5,1),m.rec(SLAM,0,0,.5,dur=.7,r=.4),ryu(m,.02,1.3,-4,.7,0),big(m,0,1.4,-1,.7,4500,75),crumble(m,.08,1.2,22,-9,.8)),2.1,.9,.18)
# ==== ライガー ====
P('x-tig-3bolt',1.8,'hit',lambda m:([strike(m,.0+.055*i,1.2-.22*i,-6+3*i,.6) for i in range(3)],strike(m,.12,.6,2,1.5),zap(m,.14,.8,-6,.8),heavy(m,.6,.18,3),crumble(m,.2,1,14,-10)),2.1,1.1,.2)
P('x-tig-iceking',1.8,'hit',lambda m:(body(m,.5,1),m.rec(B+'glass_breaking_01.ogg',0,0,.6,dur=1.1,r=.6).rec(B+'glass_breaking_04.ogg',.02,0,.5,dur=1,r=.5).rec(CRK[1],0,0,.6),puff(m,0,0,.5),flow(m,WV.format(4),.03,1.5,-1,.1,((0,1),(.6,1.8),(1.5,1.4)),((0,200),),((0,6000),(1.5,2500)),((0,.6),(.3,1),(1.5,0)),.2,.5),koori(m,.05,1.6,46,-6,.8)),2,1.1,.2)
P('x-tig-wolf-rise',1.2,'mid',lambda m:(ryu(m,0,1.1,0,.55,1),flow(m,WV.format(1),0,1.1,-1,.4,((0,.4),(1.1,.8)),((0,50),),((0,900),(1.1,2200)),((0,.05),(.8,1),(1.1,.3)),.2,.4)),1.9,.4,.1)
P('x-tig-wolf-roar',1,'hit',lambda m:(m.rec(K+'howl.ogg',0,0,.55,dur=.95,r=.4).rec(K+'roar_02.ogg',0,-1,.6,dur=.9,r=.4).rec(R+'creature_roar_02.ogg',0,-3,.6,dur=.95,r=.5),big(m,0,.9,-3,.8,3500,90)),1.9,.9,.2)
P('x-tig-wolf-tear',1.8,'hit',lambda m:(m.rec(BITE[0],0,1,.45).rec(MW+'wood_breaking_01.ogg',0,-1,.55,dur=.4),body(m,.45,1),puff(m,0,0,.42),ryu(m,0,1.2,-2,.6,0),big(m,0,1.6,0,.8,6000,60),[m.rec(BL(3),.04*i,-3-i,.6-.05*i,dur=.4,r=.25) for i in range(3)]),2.1,1.2,.22)
P('x-tig-sky',1.2,'mid',lambda m:(m.rec(THU,.05,-3,.55,align='pk',lp=1500,dur=1.1,r=.7),[zap(m,.12*i,.2,-7+i,1.5-.08*i,1000) for i in range(8)],flow(m,WV.format(4),0,1.15,-3,.1,((0,.6),(1.15,1.7)),((0,150),),((0,1500),(1.15,6500)),((0,.1),(1.1,1)),.2,.4)),1.7,.4,.1)
P('x-tig-struck',1.5,'hit',lambda m:(strike(m,0,.58,2,1.4),strike(m,.05,.9,-2,.8),zap(m,.03,.9,-3,1),big(m,0,1.1,-2,.7,4000,60),m.sub(0,1,110,36,.6)),2.1,.9,.18)
P('x-tig-boost',2,'hit',lambda m:([strike(m,.045*i,1.25-.1*i,-7+1.4*i,.4) for i in range(5)],strike(m,.2,.5,3,1.7),body(m,.45,2,.2),puff(m,.2,0,.4),zap(m,.22,1.2,-4,.85),big(m,.2,1.6,0,.9,7000,55),crumble(m,.3,1.3,22,-9,.8)),2.2,1.3,.22)
# ==== ゴースト ====
P('x-gho-wheel',1.3,'mid',lambda m:([m.rec(MW+'wood_hit_02.ogg',t,-1-2*(i%2),1.7,dur=.05,r=.02).rec(MW+'tools_02.ogg',t,-5,1.4,dur=.05) for i,t in enumerate([.0,.035,.07,.107,.146,.19,.24,.3,.37,.45,.55,.67,.82,1.02])],air(m,0,1,-7,.8,3200,0)),1.4,.25,.07)
P('x-gho-rainbow',1.7,'hit',lambda m:(body(m,.6,0),puff(m,0,0,.6),flow(m,WV.format(3),0,1.5,1,.2,((0,1),(.5,1.9),(1.5,2.3)),((0,130),),((0,5000),(.4,9000),(1.5,5000)),((0,.8),(.1,1),(.7,.6),(1.5,0)),.14,.4),[ching(m,.09*i,-8-.4*i,.75+.09*i,4) for i in range(8)]),1.9,.9,.2)
P('x-gho-jackpot',1.8,'hit',lambda m:(body(m,.65,0),puff(m,0,-1,.6),big(m,0,1,-3,.9,5000,100),m.rec(R+'item_coins_04.ogg',0,-1,1,dur=1.5,r=.7),grains(m,COIN,.02,1.6,60,-3,(.8,1.8),.9,.18,6)),1.7,.6,.14)
P('x-gho-skullbite',1.2,'hit',lambda m:(m.rec(MW+'wood_slam_02.ogg',0,0,.7,dur=.4,r=.2).rec(MW+'wood_breaking_02.ogg',0,-1,.65,dur=.4,r=.2).rec(BITE[0],0,0,.5),[m.rec(MW+'wood_hit_03.ogg',.05*i,-3-i,1-.05*i,dur=.08) for i in range(5)],body(m,.55,0),big(m,0,1.1,-1,.7,4500,80)),2,.8,.18)
P('x-gho-gulp',1.5,'hit',lambda m:(m.rec(BITE[0],0,0,.42).rec(MW+'wood_slam_01.ogg',0,-1,.5,dur=.5,r=.3),body(m,.45,1),puff(m,0,0,.42),big(m,0,1.3,0,.6,2200,50),m.rec(K+'burble_02.ogg',.16,-5,.6,dur=.6,r=.3)),2.1,.9,.2)
P('x-gho-star',1.7,'hit',lambda m:([m.rec(CA+'card-place-3.ogg',.0+.006*i,-4,1.5-.08*i,dur=.12) for i in range(5)],body(m,.6,0),puff(m,0,0,.6),flow(m,WV.format(3),.01,1.5,1,.2,((0,1.2),(.4,2),(1.5,2.3)),((0,140),),((0,8000),(1.5,4500)),((0,1),(.7,.6),(1.5,0)),.12,.4),m.rec(F+'fw_03.ogg',0,-7,.7,dur=1.2,r=.8)),1.9,.9,.2)
P('x-gho-shadowbird',1.5,'mid',lambda m:([m.rec(CL,.18+.42*i,-1,.42,align='pk',dur=.5,r=.3) for i in range(3)],flow(m,WV.format(1),0,1.45,0,.4,((0,.5),(.7,.8),(1.45,.5)),((0,55),),((0,900),(.7,2200),(1.45,700)),((0,.1),(.7,1),(1.45,0)),.2,.4)),1.8,.7,.16)
# ==== ゴーレム ====
P('x-gol-hand',2,'hit',lambda m:(fall(m,0,.4,2),body(m,.42,2),m.rec(SLAM,0,1,.42,dur=.9,r=.5).rec(TH+'10.wav',0,-2,.5).rec(B+'rock_breaking_01.ogg',0,0,.4).rec('cave-in/cave_in_-_starninjas.ogg',.05,-5,.75,dur=1.5,r=.9),big(m,0,1.7,-2,.5,2200,55),crumble(m,.12,1.6,34,-8,.65)),2.2,1.1,.18)
P('x-gol-quake',1.3,'hit',lambda m:(fall(m,0,.5,1),m.rec(SLAM,0,0,.5,dur=.6,r=.4),flow(m,B+'rock_falling_09.ogg',.02,1.2,-1,.05,((0,.5),(1.2,.4)),((0,50),),((0,1900),),((0,1),(.4,.7),(1.2,0)),.2,.6,9),crumble(m,.05,1,20,-8,.7)),2.1,.7,.14)
P('x-gol-twister',1.6,'mid',lambda m:([swish(m,.08+.14*i,-4,.5+.02*i,3) for i in range(10)],flow(m,WV.format(1),0,1.55,0,.4,((0,.6),(.8,1.1),(1.55,.9)),((0,90),),((0,1200),(.8,3200),(1.55,2000)),((0,.1),(.6,1),(1.55,.2)),.2,.4,5),crumble(m,.2,1.2,26,-9,.8)),1.8,.4,.1)
# ==== スエゾー ====
P('x-sue-rewind',.36,'mid',lambda m:([m.rec(MW+'tools_11.ogg',.3-.018*i*(1+.09*i),-2-.3*i,1.3+.06*i,dur=.04,rev=True) for i in range(11)],flow(m,WV.format(3),0,.32,-2,.2,((0,.8),(.32,2.8)),((0,400),),((0,3000),(.32,10000)),((0,.1),(.3,1),(.32,.2)),.05,.2)),1.4,.06,.02)
P('x-sue-love',1.6,'hit',lambda m:(pon(m,0,.6,1),body(m,.6,0),puff(m,0,0,.6),big(m,0,1.4,-1,1.1,6500,130,3),hana(m,.04,1.2,24,-8,1),[ching(m,.05+.1*i,-10,.8+.12*i,4) for i in range(5)]),1.8,.9,.2)
P('x-sue-song',1.8,'hit',lambda m:(m.rec(K+'ooh.ogg',0,0,.62,dur=1.1,r=.6).rec(K+'ooh.ogg',.02,-1,.93,dur=.75,r=.4).rec(K+'scream_01.ogg',0,-6,.6,dur=1.2,r=.7),big(m,0,1.6,0,.9,5500,90),body(m,.5,0),grains(m,GLS+[E_+'snaploop.ogg'],.02,.9,20,-10,(.8,1.6),1,.05)),2,1.2,.24)
P('x-sue-erupt',1.8,'hit',lambda m:(roarfire(m,0,1.7,1,.6),m.rec(FIRE[3],0,-1,.7,dur=1.5,r=1).rec(F+'cannon_02.ogg',0,-1,.7,dur=1.2,r=.8),body(m,.48,1),puff(m,0,0,.45),crumble(m,.08,1.3,20,-10,.8)),2.1,1,.18)
P('x-sue-slam',1.4,'hit',lambda m:(fall(m,0,.55,1),body(m,.5,1),m.rec(SLAM,0,0,.5,dur=.7,r=.4),flow(m,WV.format(3),.0,1.2,-2,.2,((0,2),(1.2,.7)),((0,100),),((0,7000),(.3,2500),(1.2,700)),((0,1),(1.2,0)),.1,.3),crumble(m,.08,.9,14,-9)),2.1,.9,.18)
# ==== プラント ====
P('x-pla-death',2,'hit',lambda m:(m.rec(CL,0,0,.38,align='pk',dur=.9,r=.6),body(m,.48,1),puff(m,0,0,.45),big(m,0,1.8,0,1,6500,90,3),m.rec(CRK[0],0,-4,.6).rec(LEATHER.format(3),0,-4,.5),hana(m,.04,1.8,70,-6,.75)),2,1.1,.2)
P('x-pla-blue',1.5,'hit',lambda m:([(pon(m,.028*i,1.2-.07*i,-7+i),0) for i in range(6)],body(m,.6,1,.17),puff(m,.17,0,.6),big(m,.17,1.2,-1,1.2,7000,140,3),hana(m,.18,1.1,36,-7,1)),1.9,.8,.18)
P('x-pla-tornado',1.3,'mid',lambda m:([swish(m,.08+.12*i,-6,.8+.05*i,3) for i in range(9)],flow(m,WV.format(3),0,1.25,0,.2,((0,1),(.7,1.7),(1.25,1.4)),((0,200),),((0,3000),(.7,6500),(1.25,3000)),((0,.5),(.4,1),(1.25,0)),.18,.45),hana(m,0,1.15,46,-5,.95)),1.6,.5,.12)
# ==== モッチー ====
P('x-moc-giant',1.8,'hit',lambda m:(pon(m,0,.42,1),fall(m,0,.45,2),body(m,.42,2),m.rec(SLAM,0,0,.45,dur=.8,r=.5).rec(SL(5),0,-1,.42,dur=.9,r=.5).rec(CL,0,-1,.36,align='pk',dur=.8,r=.5),puff(m,0,0,.42),big(m,0,1.5,-1,.6,2400,55),m.rec(LEATHER.format(3),.08,-7,.5,dur=.6,r=.4)),2.1,.9,.17)
P('x-moc-palm',1.5,'hit',lambda m:(m.click(0,1,1300,16).rec(TH+'10.wav',0,1,.58).rec(TH+'04.wav',0,0,.6),fall(m,0,.52,1),body(m,.5,1),puff(m,0,0,.5),big(m,0,1.3,-1,.9,4500,75),crumble(m,.08,.9,14,-9)),2.1,.8,.17)
P('x-moc-yozakura',1.6,'hit',lambda m:(body(m,.52,0),puff(m,0,0,.5),big(m,0,1.5,0,.8,4200,65),hana(m,.03,1.4,40,-7,.8),m.rec(HW,0,-5,.7,dur=1.4,r=.9),ching(m,.0,-9,.7,6)),2,1.1,.22)
# ==== ザン ====
P('x-zan-meteor',1.6,'hit',lambda m:([m.rec(FIRE[0],.07*i,-2-.6*i,.8+.06*i,dur=.7,r=.4) for i in range(4)],roarfire(m,0,1.4,-1,.8),body(m,.6,0),crumble(m,.02,1.1,18,-9)),2,.8,.16)
P('x-zan-slam',1.9,'hit',lambda m:(fall(m,0,.48,1),body(m,.45,2),m.rec(BL(3),0,-1,.55,dur=.6,r=.4).rec(BL(1),0,-2,.6,dur=.6,r=.4).rec(SLAM,0,0,.45,dur=.8,r=.5),big(m,0,1.6,0,.75,5000,60),roarfire(m,.02,1.1,-6,.8),crumble(m,.08,1.4,26,-9,.75)),2.2,1.1,.2)
P('x-zan-gold',1.5,'hit',lambda m:([m.rec(BL(2),.022*i,-5+.6*i,1.3-.07*i,dur=.14) for i in range(7)],m.rec(BL(3),.16,0,.62,dur=.6,r=.4),body(m,.6,1,.16),puff(m,.16,0,.6),big(m,.16,1.2,-2,1.1,6500,130),[ching(m,.2+.09*i,-10,.8+.1*i,4) for i in range(4)]),2,1,.2)
P('x-zan-boom',1.6,'hit',lambda m:(m.click(0,1,1000,14).rec(THU,0,-4,.7,align='pk',lp=2500,dur=1.2,r=.8),body(m,.55,1),puff(m,0,0,.45),flow(m,WV.format(3),0,1.4,1,.3,((0,2.4),(.5,1.6),(1.4,.8)),((0,160),),((0,9000),(.5,5000),(1.4,900)),((0,1),(.4,.7),(1.4,0)),.1,.35)),2,1,.2)
# ==== イルミネ ====
P('x-ill-nova',2.2,'hit',lambda m:(body(m,.4,2),heavy(m,.5,.08,3),m.rec(F+'bang_06.ogg',0,-1,.5,dur=1.8,r=1.2).rec(THU,0,-4,.5,align='pk',lp=2200,dur=1.8,r=1.2),puff(m,0,0,.4),big(m,0,2,1,.9,7500,50,2),roarfire(m,.02,1.7,-4,.7),grains(m,GLS+ICE+PEB,.06,1.8,40,-11,(.6,1.9),1.2,.1)),2.3,1.4,.22)
P('x-ill-requiem',2.4,'hit',lambda m:(m.rec(S+'gong_01.ogg',0,-1,.42,dur=2.2,r=1.6).rec(S+'bell_03.ogg',0,-2,.42,dur=2.2,r=1.6),body(m,.42,1),m.rec(B+'glass_breaking_01.ogg',.02,-3,.55,dur=1.2,r=.7),puff(m,0,0,.42),big(m,0,2,-1,.7,4500,55),bird(m,.2,1.7,14,-14,1.3)),2.1,1.5,.24)
P('x-ill-gold',1.9,'hit',lambda m:(body(m,.6,0),puff(m,0,0,.6),flow(m,WV.format(3),0,1.7,0,.2,((0,1),(.6,1.9),(1.7,2.2)),((0,140),),((0,6500),(.5,9000),(1.7,5000)),((0,.8),(.1,1),(.8,.5),(1.7,0)),.12,.4),grains(m,COIN+GLS,.05,1.7,44,-8,(1.1,2.4),1,.12,5)),1.8,1.1,.22)
P('x-ill-swords',1.9,'hit',lambda m:([m.rec(BL((1,2,3)[i%3]),.02*i,-4+.4*i,1.4-.07*i,dur=.2,r=.12) for i in range(8)],m.rec(BL(3),.15,0,.6,dur=.7,r=.5),body(m,.55,1,.15),puff(m,.15,0,.55),big(m,.15,1.6,-1,1.1,7000,110,3),hana(m,.18,1.5,46,-8,.9)),2,1.1,.2)
P('x-ill-great',2,'hit',lambda m:(m.rec(BL(3),0,0,.45,dur=1,r=.7).rec(BL(1),0,-1,.5,dur=1,r=.7).rec('20-sword-sound-effects-attacks-and-clashes/sword_clash.3.ogg',0,-6,.55,dur=.7,r=.5),fall(m,0,.45,1),body(m,.42,2),m.rec(SLAM,0,0,.42,dur=.9,r=.6),big(m,0,1.8,0,.8,6000,55),crumble(m,.1,1.4,28,-9,.75)),2.2,1.2,.2)
P('x-ill-moon',2,'hit',lambda m:(m.rec('85-short-music-jingles/jingles_STEEL10.ogg',0,-1,.5,dur=.6,r=.5).rec(B+'glass_breaking_03.ogg',0,0,.6,dur=1.2,r=.7),body(m,.55,0),puff(m,0,0,.55),big(m,0,1.8,0,1,6500,70,2),koori(m,.05,1.6,26,-9,.9)),1.9,1.3,.24)
P('x-ill-claw',1.7,'hit',lambda m:([m.rec(BL((3,1,3,1,2)[i]),.035*i,-i*.7,.5-.02*i,dur=.7,r=.5).rec(CL,.035*i,-2,.6,align='pk') for i in range(5)],body(m,.45,1),puff(m,0,0,.45),big(m,0,1.5,0,.75,5500,60)),2.1,1.1,.2)
# ==== 詠姫 ====
P('x-eik-storm',1.4,'mid',lambda m:([swish(m,.07+.11*i,-7,.95+.05*i,(3,9)[i%2]) for i in range(11)],flow(m,WV.format(3),0,1.35,0,.2,((0,1),(.9,2.1),(1.35,2)),((0,220),),((0,3500),(.9,8500),(1.35,6000)),((0,.4),(.6,1),(1.35,.1)),.18,.45),hana(m,0,1.25,56,-5,1)),1.6,.5,.12)
P('x-eik-split',1.6,'hit',lambda m:(m.rec(BL(1),0,0,.6,dur=.8,r=.6).rec(TN+'cover-paper-tear-01.wav',0,-2,.7,dur=.6,r=.4),body(m,.5,0),puff(m,0,0,.45),big(m,0,1.4,0,.7,3500,60),m.rec(HW,0,-5,.7,dur=1.3,r=.9)),2,1.1,.22)
P('x-eik-mankai',1.8,'hit',lambda m:([m.rec(BL(2),.018*i,-6+.5*i,1.5-.08*i,dur=.14) for i in range(6)],m.rec(BL(1),.11,0,.7,dur=.6,r=.4),body(m,.58,1,.11),puff(m,.11,0,.6),big(m,.11,1.5,-1,1.2,7500,130,3),hana(m,.13,1.5,64,-6,.9)),1.9,1,.2)
P('x-eik-ice',1.4,'hit',lambda m:(m.rec(B+'glass_breaking_03.ogg',0,0,.75,dur=1,r=.6).rec(CRK[1],0,-2,.9),body(m,.65,0),puff(m,0,-1,.7),koori(m,.03,1.2,34,-5,1.1),hana(m,.05,1.1,18,-9,1.1)),1.8,.9,.2)
# ==== 剣士モッチー ====
P('x-ken-star',2,'hit',lambda m:([m.rec(BL((1,3)[i%2]),.016*i,-3,.9-.04*i,dur=.3,r=.2) for i in range(4)],m.rec(BL(3),.05,0,.5,dur=.9,r=.6).rec('20-sword-sound-effects-attacks-and-clashes/sword_clash.7.ogg',.05,-5,.7,dur=.6,r=.4),body(m,.45,2,.05),puff(m,.05,0,.45),big(m,.05,1.7,1,1,7500,70,2),grains(m,GLS+NEEDLE,.08,1.6,44,-9,(.8,2.2),1.1,.09)),2.1,1.2,.22)
P('x-ken-pop',1.4,'hit',lambda m:([m.rec(BL(2),.03*i,-5+.5*i,1.5-.06*i,dur=.14) for i in range(8)],body(m,.6,1,.22),puff(m,.22,0,.6),big(m,.22,1.1,-1,1.2,7000,110,2),grains(m,GLS,.0,1.2,30,-9,(1,2.4),1,.09)),1.9,.9,.2)
P('x-ken-ring',1.8,'hit',lambda m:(m.rec(BL(3),0,0,.55,dur=.8,r=.6),[m.rec(BL(2),.05+.025*i,-6,1.3-.05*i,dur=.14) for i in range(6)],body(m,.5,1),puff(m,0,0,.5),big(m,0,1.6,0,.8,6500,60),ching(m,.0,-7,.7,7)),2,1.2,.22)
# ==== キュービ ====
P('x-kyu-fox',1.8,'hit',lambda m:(m.rec(K+'barking_01.ogg',0,-3,.55,dur=.5,r=.3).rec(BITE[0],0,-2,.5),roarfire(m,0,1.7,1,.7),m.rec(FIRE[2],0,0,.8,dur=1.6,r=1).rec(FIRE[4],0,-2,.7,dur=1.1,r=.7),body(m,.5,1),puff(m,0,0,.5)),2.1,.9,.18)
P('x-kyu-inferno',2.3,'hit',lambda m:([m.rec(FIRE[i%6],.03*i,-3+.3*i,1.1-.06*i,dur=1.2,r=.8) for i in range(9)],roarfire(m,.05,2.1,2,.55),m.rec(F+'cannon_02.ogg',.05,-1,.55,dur=1.6,r=1),body(m,.42,2,.05),puff(m,.05,0,.4),crumble(m,.1,1.7,24,-11,.8)),2.2,1.3,.2)
# ==== パンドラ ====
P('x-pan-nova',2.4,'hit',lambda m:(body(m,.38,2),m.rec(F+'bang_10.ogg',0,-1,.48,dur=1.9,r=1.2).rec(S+'gong_01.ogg',0,-7,.4,dur=1.8,r=1.3),puff(m,0,0,.38),big(m,0,2.2,1,.75,6500,45),m.rec(HW,0,-4,.6,dur=2,r=1.3),grains(m,GLS+PEB,.08,1.9,36,-11,(.6,2),1.1,.1)),2.3,1.5,.24)
P('x-pan-pillar',1.9,'hit',lambda m:(body(m,.5,0),flow(m,WV.format(3),0,1.8,1,.2,((0,.8),(.6,1.8),(1.8,2.3)),((0,90),),((0,4000),(.4,9500),(1.8,5000)),((0,.7),(.15,1),(.9,.6),(1.8,0)),.12,.4),big(m,0,1.6,-1,.6,2800,45),[ching(m,.1+.13*i,-9,.7+.09*i,4) for i in range(6)]),2,1.3,.24)
P('x-pan-thunder',2.1,'hit',lambda m:([strike(m,.05*i,1.1-.14*i,-5+1.5*i,.6) for i in range(3)],strike(m,.13,.5,3,1.8),body(m,.42,2,.13),puff(m,.13,0,.4),zap(m,.15,1.1,-5,.8),big(m,.13,1.7,-1,.9,6500,50),[ching(m,.2+.15*i,-12,.8+.08*i,4) for i in range(5)]),2.3,1.4,.22)
P('x-pan-split',1.3,'hit',lambda m:(m.rec(TN+'cover-paper-tear-01.wav',0,-1,.65,dur=.7,r=.4).rec(B+'glass_breaking_04.ogg',0,-3,.7,dur=.8,r=.5),body(m,.55,0),puff(m,0,0,.55),bird(m,.05,1,24,-7,.9),big(m,0,1.1,-2,1,5500,100)),1.9,.8,.18)
P('x-pan-dome',1.6,'hit',lambda m:(body(m,.45,1),heavy(m,.55,.08,3),puff(m,0,0,.42),big(m,0,1.5,1,.65,4000,50),m.rec(F+'bang_06.ogg',0,-4,.5,dur=1.3,r=.9)),2.2,1.1,.2)
# ==== ピクシー ====
P('x-pix-bang',1.8,'hit',lambda m:(m.click(0,1,1100,18),body(m,.45,1),heavy(m,.55,.1,3),puff(m,0,0,.42),big(m,0,1.7,1,.85,5500,60),m.rec(F+'bang_06.ogg',0,-4,.5,dur=1.4,r=.9),crumble(m,.12,1.2,18,-10)),2.2,1.1,.2)
P('x-pix-astral',2,'hit',lambda m:(body(m,.48,1),puff(m,0,0,.48),flow(m,WV.format(3),0,1.8,1,.2,((0,2.2),(.5,1.6),(1.8,1.1)),((0,100),),((0,9500),(.6,6000),(1.8,1500)),((0,1),(.7,.6),(1.8,0)),.12,.4),big(m,0,1.7,-1,.7,3500,55),grains(m,GLS+CLINK,.03,1.7,56,-8,(.8,2.4),1.1,.1)),2.1,1.3,.24)
# ==== ウンディーネ ====
P('x-und-dome',2,'hit',lambda m:(m.rec(W+'splash_05.ogg',0,0,.5,dur=1.7,r=1.1).rec(W+'splash_07.ogg',.02,-1,.5,dur=1.8,r=1.1).rec(W+'splash_01.ogg',0,-1,.6,dur=1.3,r=.8),body(m,.45,1),puff(m,0,0,.45),big(m,0,1.8,0,.7,5000,60),grains(m,DROP+[W+'splash_10.ogg'],.2,1.7,40,-9,(.7,1.7),1,.12)),2,1.1,.18)
P('x-und-white',2.1,'hit',lambda m:(m.rec(B+'glass_breaking_01.ogg',0,0,.55,dur=1.4,r=.8).rec(B+'glass_breaking_03.ogg',.02,-1,.6,dur=1.2,r=.7),body(m,.5,0),puff(m,0,0,.5),flow(m,WV.format(4),.02,1.9,-1,.1,((0,1.2),(.8,1.8),(1.9,1.4)),((0,200),),((0,6500),(1.9,2500)),((0,.7),(.3,1),(1.9,0)),.2,.5),koori(m,.04,1.9,56,-6,.9)),1.9,1.4,.24)
P('x-und-wall',1.8,'hit',lambda m:(m.rec(W+'splash_05.ogg',0,0,.55,dur=1.5,r=.9).rec(W+'splash_05.ogg',.03,-2,.68,dur=1.4,r=.9),fall(m,0,.5,-1),body(m,.45,1),big(m,0,1.6,1,.7,4200,55),grains(m,DROP,.2,1.5,24,-10,(.7,1.6),1,.12)),2.1,.9,.16)
# ==== メロディー(鍵盤・鈴・お菓子。鳴り続けない短い音だけ) ====
NT=lambda m,t,p,db=0,d=.35:m.rec('85-short-music-jingles/jingles_STEEL10.ogg',t,db,p,dur=d,r=d*.8).rec('interface-sounds/pluck_002.ogg',t,db-6,.5*p,dur=.2,r=.15)
P('key',.42,'mid',lambda m:NT(m,0,1.12).click(0,-9),1.2,.6,.2)
P('x-mel-chord',1.7,'hit',lambda m:([NT(m,.012*i,p,-2,1.1) for i,p in enumerate((.75,.945,1.125,1.5,1.89))],m.rec('4-metal-dingsrings/ding.4.ogg',0,-7,1.5,dur=.5,r=.4),body(m,.7,-2),puff(m,0,-1,.7),gust(m,0,1.4,-4,1.3,8000,3,300),[ching(m,.08+.12*i,-9,.8+.12*i,4) for i in range(6)]),1.7,1.1,.24)
P('x-mel-cake',1.5,'hit',lambda m:(pon(m,0,.5,1),m.rec(SL(5),0,-1,.5,dur=.8,r=.5).rec(CL,0,0,.42,align='pk',dur=.7,r=.45),body(m,.48,1),puff(m,0,1,.5),big(m,0,1.2,-3,.8,3000,60),grains(m,[SL(16),S+'plop_02.ogg'],.12,.8,9,-8,(.9,1.6),1.1,.12)),1.9,.7,.15)
P('x-mel-pink',2,'hit',lambda m:(m.rec(CL,0,-1,.42,align='pk',dur=.9,r=.6),body(m,.5,0),puff(m,0,0,.5),big(m,0,1.8,0,1.1,7000,70,3),hana(m,.04,1.6,40,-9,1),[NT(m,.1*i,p,-9,.8) for i,p in enumerate((.75,1.125,1.5,1.89,2.25))]),1.9,1.2,.24)
P('x-mel-hanabi',2,'hit',lambda m:(m.rec(F+'fw_03.ogg',0,0,.75,dur=1.3,r=.7).rec(F+'bang_03.ogg',0,-1,.6,dur=1.1,r=.7),body(m,.55,0),puff(m,0,-1,.6),grains(m,[SNAP]+GLS,.12,1.6,46,-8,(.9,2.2),1,.06),[NT(m,.0,p,-7,1) for p in(.75,.945,1.125)]),1.9,1.1,.2)
# ==== キュービの残り ====
P('x-kyu-eye',1.9,'hit',lambda m:(m.rec(S+'gong_02.ogg',0,-3,.45,dur=1.5,r=1.1),body(m,.45,1),puff(m,0,0,.42),big(m,0,1.7,1,.6,2600,45),roarfire(m,.03,1.2,-6,.6),m.rec(HW,0,-4,.6,dur=1.6,r=1)),2.1,1.2,.22)
P('x-kyu-tornado',1.9,'hit',lambda m:([swish(m,.06+.13*i,-5,.65+.05*i,3) for i in range(10)],roarfire(m,0,1.8,1,.8),flow(m,WV.format(3),0,1.7,0,.2,((0,.9),(.7,1.7),(1.7,2)),((0,110),),((0,4500),(.6,8000),(1.7,4500)),((0,.8),(.2,1),(1.7,0)),.18,.45),body(m,.5,1),puff(m,0,0,.5)),2.1,1,.18)
P('x-kyu-soap',1.2,'hit',lambda m:([m.rec('bubbles-pop/pop.ogg',.03*i,-3-.4*i,.7+.09*i) for i in range(6)],m.rec(W+'splash_10.ogg',0,-4,.8),roarfire(m,.01,.9,0,1.05),body(m,.7,0),puff(m,0,0,.75)),1.8,.6,.14)
# ==== パンドラの作り直し(白い天使と黒い悪魔) ====
P('x-pan-cross',2.1,'hit',lambda m:(m.rec(BL(3),0,-1,.5,dur=.8,r=.6),body(m,.42,2),puff(m,0,0,.42),flow(m,STM.format(2),0,1.6,-2,.1,((0,1.4),(1.6,.7)),((0,300),),((0,9000),(1.6,1800)),((0,1),(.4,.6),(1.6,0)),.08,.35),big(m,0,1.9,1,.75,6500,45),crumble(m,.08,1.4,22,-10,.75)),2.2,1.3,.22)
P('x-pan-kuroi',2,'hit',lambda m:(strike(m,0,.52,2,1.8),strike(m,.06,.8,-3,1),m.rec(HW,0,-3,.55,dur=1.8,r=1.2),big(m,0,1.8,0,.6,2600,40),body(m,.42,2),zap(m,.05,1,-7,.65)),2.3,1.2,.2)
P('x-pan-ito',1.6,'hit',lambda m:([m.rec('battle-sound-effects/Bow.wav',.018*i,-4+.4*i,1.5-.09*i,dur=.25,r=.2) for i in range(8)],[m.rec(BL(2),.02*i,-7+.5*i,1.5-.07*i,dur=.12) for i in range(7)],body(m,.55,1,.14),puff(m,.14,0,.55),big(m,.14,1.3,-1,1,6500,100)),2,1,.2)
# ==== クロミー ====
P('x-kur-nightmare',1.8,'hit',lambda m:(m.rec(B+'glass_breaking_04.ogg',0,0,.6,dur=1.1,r=.7).rec(B+'glass_breaking_01.ogg',.01,-2,.7,dur=1,r=.6),body(m,.5,1),puff(m,0,0,.48),big(m,0,1.6,0,.8,5000,60),m.rec(HW,0,-6,.8,dur=1.5,r=1),koori(m,.05,1.3,16,-11,.8)),2,1.1,.22)
# ==== ピクシーの作り直し・ユグドラシル・クロミーの残り ====
P('x-pix-beam',1.7,'hit',lambda m:(beam(m,1.6,.6,3),body(m,.45,1),puff(m,0,0,.45),flow(m,WV.format(1),0,1.6,0,.42,((0,1),(1.6,.6)),((0,45),),((0,3500),(1.6,900)),((0,1),(1.2,.7),(1.6,0)),.12,.35)),2.2,.9,.16)
P('x-pix-pillars',1.5,'hit',lambda m:(body(m,.5,1),puff(m,0,0,.5),flow(m,WV.format(3),0,1.4,1,.2,((0,1),(.4,1.8),(1.4,2.2)),((0,110),),((0,5000),(.3,9000),(1.4,4500)),((0,.8),(.1,1),(.7,.6),(1.4,0)),.12,.4),big(m,0,1.2,-1,.7,4000,60),crumble(m,.06,1,14,-11)),2,1,.2)
P('x-kur-yuki',1.4,'hit',lambda m:(fall(m,0,.6,0),body(m,.5,1),puff(m,0,0,.5),big(m,0,1.2,-3,.7,2200,70),grains(m,[GR,LEAF[1]],.02,1.2,46,-6,(.7,1.6),1.2,.1)),2,.7,.14)
P('x-kur-kuroon',1.9,'hit',lambda m:(m.rec(S+'gong_01.ogg',0,-4,.45,dur=1.4,r=1).rec(K+'ooh.ogg',0,-4,.5,dur=1.3,r=.8),body(m,.45,1),puff(m,0,0,.45),big(m,0,1.7,1,.65,3200,50)),2.2,1.2,.22)
P('x-kur-gate',1.6,'hit',lambda m:(m.rec(MW+'wood_slam_02.ogg',0,0,.55,dur=.7,r=.4).rec(MW+'wood_breaking_01.ogg',0,-1,.6,dur=.5,r=.3),body(m,.5,1),puff(m,0,0,.48),big(m,0,1.4,0,.8,4500,65),m.rec(HW,0,-6,.8,dur=1.3,r=.9),[m.rec(K+'cute_07.ogg',.15+.13*i,-12,.7,dur=.1) for i in range(4)]),2,1,.2)
P('x-ygg-tree',2.2,'hit',lambda m:(m.rec(CRK[0],0,-1,.5,dur=.9,r=.5).rec(B+'rock_breaking_01.ogg',0,-1,.5),fall(m,0,.5,-1),body(m,.45,1),flow(m,WV.format(3),0,2,0,.2,((0,.8),(.7,1.6),(2,2)),((0,90),),((0,3500),(.5,8000),(2,4500)),((0,.8),(.15,1),(1,.6),(2,0)),.14,.4),hana(m,.1,1.9,50,-8,.9),[ching(m,.15+.18*i,-11,.8+.09*i,4) for i in range(7)]),2,1.2,.22)
P('x-ygg-wings',1.7,'hit',lambda m:(m.rec(CL,0,0,.38,align='pk',dur=.9,r=.6),puff(m,0,1,.45),body(m,.5,0),big(m,0,1.5,0,1,5500,80,3),bird(m,.03,1.2,28,-8,1.3),ching(m,.02,-9,.8,6)),1.9,.9,.18)
# ==== アーク ====
P('x-ark-dawn',2.4,'hit',lambda m:(body(m,.42,1),puff(m,0,0,.42),m.rec(CL,0,-1,.36,align='pk',dur=1,r=.7),flow(m,WV.format(3),0,2.2,1,.2,((0,.7),(.8,1.5),(2.2,2.1)),((0,80),(2.2,200)),((0,3000),(.5,8500),(2.2,4500)),((0,.7),(.12,1),(1,.6),(2.2,0)),.12,.35),big(m,0,1.8,-2,.7,4500,55),bird(m,.1,1.7,26,-11,1.2),[ching(m,.12+.13*i,-11,.75+.08*i,4) for i in range(9)]),2,1.4,.24)
P('x-ark-cross',1.8,'hit',lambda m:(m.rec(BL(3),0,-2,.7,dur=.6,r=.45),body(m,.55,1),puff(m,0,0,.55),flow(m,WV.format(3),0,1.6,0,.2,((0,1.1),(.4,1.9),(1.6,2.3)),((0,130),),((0,5000),(.3,9000),(1.6,4500)),((0,.8),(.1,1),(.7,.55),(1.6,0)),.1,.35),grains(m,GLS+CLINK[:2],.05,1.4,24,-11,(.9,2.3),1.1,.1)),1.9,1.1,.22)
# ==== モノリス ====
P('x-mon-sky',2,'hit',lambda m:(fall(m,0,.42,2),body(m,.4,2),m.rec(SLAM,0,0,.36,dur=1,r=.7).rec(B+'rock_breaking_01.ogg',0,-1,.4).rec('cave-in/cave_in_-_starninjas.ogg',.04,-6,.7,dur=1.4,r=1),puff(m,0,0,.36),big(m,0,1.8,0,.6,3200,45),crumble(m,.12,1.4,20,-10,.6)),2.2,1.2,.2)
P('x-mon-break',1.9,'hit',lambda m:(body(m,.5,1),m.rec(B+'glass_breaking_01.ogg',0,0,.5,dur=1.2,r=.7).rec(B+'rock_breaking_02.ogg',0,0,.55).rec(B+'rock_breaking_01.ogg',.02,-1,.6).rec(F+'bang_06.ogg',0,-3,.6,dur=1.4,r=.9),puff(m,0,0,.45),big(m,0,1.7,0,.8,5500,60),crumble(m,.05,1.6,40,-6,.9),koori(m,.05,1.4,16,-10,.7)),2.1,1.1,.2)
P('x-mon-gate',1.9,'hit',lambda m:(m.rec(MW+'wood_slam_02.ogg',0,0,.5,dur=.7,r=.4).rec(SLAM,0,0,.5,dur=.7,r=.4).rec(B+'rock_hit_01.ogg',0,-1,.5),body(m,.48,1),puff(m,0,0,.5),flow(m,WV.format(3),.04,1.7,-1,.2,((0,.8),(.8,1.7),(1.7,2.2)),((0,130),),((0,3000),(.5,8000),(1.7,4000)),((0,.4),(.2,1),(.9,.5),(1.7,0)),.18,.5,5),grains(m,GLS,.12,1.4,18,-13,(.8,1.9),1.1,.1)),2,1.1,.22)
# ==== ユグドラシル(残り) ====
P('x-ygg-comet',2,'hit',lambda m:(fall(m,0,.5,1),body(m,.45,1),m.rec(F+'bang_06.ogg',0,-3,.55,dur=1.5,r=1),puff(m,0,0,.42),big(m,0,1.8,0,.8,6000,55),crumble(m,.08,1.4,22,-10,.8),[ching(m,.1+.15*i,-12,.9+.08*i,4) for i in range(7)]),2.1,1.2,.2)
P('x-ygg-fruit',1.9,'hit',lambda m:(pon(m,0,.55,1),body(m,.48,1),m.rec(W+'splash_15.ogg',.01,-1,.55,dur=.9,r=.6).rec(SL(5),0,-2,.5,dur=.6,r=.4),puff(m,0,0,.45),flow(m,WV.format(2),0,1.6,-1,.42,((0,1.5),(.5,1.1),(1.6,.8)),((0,100),),((0,6500),(.6,3500),(1.6,900)),((0,1),(.4,.6),(1.6,0)),.2,.5,8),grains(m,DROP,.15,1.5,20,-10,(.8,1.7),1.1,.12)),2,.9,.18)
P('x-ygg-rice',1.6,'hit',lambda m:(m.rec(B+'hit_06.ogg',0,0,.6).rec(CL,0,-1,.5,align='pk',dur=.5,r=.3),body(m,.65,-1),puff(m,0,-1,.6),flow(m,GR,0,1.3,0,.2,((0,1.5),(1.3,2)),((0,500),),((0,8000),(1.3,5000)),((0,1),(.3,.7),(1.3,0)),.15,.5,14),grains(m,[GR,PEB[2],PEB[3]],.02,1.4,40,-8,(1.8,3),1.4,.05)),1.8,.4,.1)
# ==== アーク(残り) ====
P('x-ark-spear',2,'hit',lambda m:(m.rec(BL(3),0,0,.42,dur=.9,r=.6),fall(m,0,.45,1),body(m,.42,2),puff(m,0,0,.42),flow(m,WV.format(1),0,1.8,0,.42,((0,1.6),(.6,.8),(1.8,.4)),((0,50),),((0,6500),(.5,2400),(1.8,400)),((0,1),(.4,.6),(1.8,0)),.15,.4,6),bird(m,.1,1.4,20,-11,.8),crumble(m,.08,1.3,18,-11,.75)),2.2,1.3,.22)
P('x-ark-reborn',1.8,'hit',lambda m:(body(m,.5,1),puff(m,0,0,.45),roarfire(m,0,1.6,1,.8),m.rec(FIRE[2],0,-1,.65,dur=1.5,r=1).rec(CL,0,0,.38,align='pk',dur=.9,r=.6),bird(m,.05,1.1,20,-10,1),[ching(m,.15+.16*i,-13,.85+.08*i,4) for i in range(5)]),2.1,1,.2)
# ==== モノリス(残り) ====
P('x-mon-slab',1.9,'hit',lambda m:(fall(m,0,.45,2),body(m,.45,1),m.rec(SLAM,0,0,.4,dur=.9,r=.6).rec(MW+'wood_slam_02.ogg',0,-1,.42,dur=.8,r=.5).rec(B+'rock_hit_01.ogg',0,-1,.45),puff(m,0,1,.38),big(m,.02,1.6,1,.55,2600,50),crumble(m,.1,1.2,14,-11,.65)),2.2,1.1,.2)
P('x-mon-voice',1.7,'hit',lambda m:(flow(m,R+'creature_roar_03.ogg',0,1.5,0,.05,((0,.42),(.4,.5),(1.5,.36)),((0,70),),((0,2600),(1.5,1200)),((0,.8),(.1,1),(.8,.8),(1.5,0)),.05,.3,6),m.rec(HW,0,-3,.6,dur=1.5,r=.9),body(m,.55,0),puff(m,0,0,.45),big(m,0,1.4,0,.6,2600,55),crumble(m,.08,1.3,18,-10,.8)),2.1,1,.18)
P('x-mon-inf',2,'hit',lambda m:(body(m,.45,1),puff(m,0,0,.42),m.rec(F+'bang_06.ogg',0,-3,.6,dur=1.5,r=1),flow(m,WV.format(3),0,1.8,0,.2,((0,.9),(.5,1.8),(1.8,2.3)),((0,100),),((0,5000),(.3,9000),(1.8,3500)),((0,.9),(.1,1),(.8,.5),(1.8,0)),.15,.4,8),big(m,0,1.7,-1,.8,5500,60),grains(m,GLS+CLINK[:2],.06,1.6,28,-11,(.7,2.2),1.1,.1)),2.1,1.2,.22)
# ==== イルミネ: レクイエムエンドの一撃の矢(重く貫いて、すぐ静まる) ====
P('x-ill-arrow',.95,'hit',lambda m:(m.click(0,2,1500,14).rec('battle-sound-effects/Bow.wav',0,-2,.6,dur=.4,r=.25).rec(BL(3),0,-1,.5,dur=.45,r=.3).rec(F+'cannon_02.ogg',0,-1,.6,dur=.7,r=.45),fall(m,0,.45,1),body(m,.45,2),puff(m,0,0,.45),flow(m,WV.format(3),0,.6,-2,.2,((0,2),(.6,1)),((0,250),),((0,8000),(.6,2000)),((0,1),(.2,.5),(.6,0)),.06,.2)),2.2,.5,.14)
# ==== クロミー: 恨み帳メテオ(巨大な帳面が隕石になって落ちる・頁の刃がいっせいに突きぬける) ====
P('x-kur-book',.95,'hit',lambda m:(fall(m,0,.45,2),body(m,.42,1),m.rec(SLAM,0,0,.42,dur=.55,r=.4).rec(MW+'wood_slam_02.ogg',0,-1,.45,dur=.5,r=.35),puff(m,0,1,.38),big(m,0,.7,-2,.6,2600,55),grains(m,PAP,.03,.4,8,-10,(.6,1),1.2,.12)),2.2,.4,.12)
P('x-kur-pages',1.6,'hit',lambda m:([m.rec(BL((1,2,3)[i%3]),.012*i,-3+.3*i,1.2-.06*i,dur=.2,r=.12) for i in range(6)],m.rec(BL(3),.06,0,.55,dur=.7,r=.5),body(m,.5,1,.06),puff(m,.06,0,.5),big(m,.06,1.3,-1,.8,5500,65),grains(m,PAP,.08,1.3,30,-6,(.8,1.8),1.2,.14)),2.1,.9,.18)
P('write',.16,'mid',lambda m:(m.rec(PAP[0],0,0,1.9,dur=.14,r=.05).rec(PEB[2],.01,-5,2.6,dur=.1,r=.04),flow(m,GR,0,.13,-2,.2,((0,2),(.13,2.6)),((0,1500),),((0,9000),),((0,.5),(.06,1),(.13,0)),.1,.5,20)),1.4,.1,.02)
# レクイエムエンドの大爆発(この技でいちばん大きい音)
P('x-ill-end',2.5,'hit',lambda m:(m.click(0,2,900,18).rec(F+'bang_06.ogg',0,0,.42,dur=2,r=1.4).rec(F+'cannon_02.ogg',0,0,.5,dur=1.2,r=.8).rec(THU,0,-3,.45,align='pk',lp=2600,dur=2,r=1.4),fall(m,0,.4,2),body(m,.4,2),puff(m,0,1,.36),big(m,0,2.3,1,.7,7000,45),m.rec(B+'glass_breaking_01.ogg',.02,-4,.5,dur=1.4,r=.9).rec(S+'gong_01.ogg',0,-7,.4,dur=2.2,r=1.6),crumble(m,.12,1.9,30,-9,.7),bird(m,.5,1.6,12,-15,1.2)),2.3,1.5,.24)
