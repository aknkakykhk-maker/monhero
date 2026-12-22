from cmpvid import *
u=lambda n,m=None:(('old2','su-'+n),('kit','su-'+(m or n)))
t='m-v8-tour.mp4';ST=(t,13.2)
clips=[('友情タッグ → 成功',t,10.1,4.1,None,[(.25,*u('tag'),0),(1.5,*u('tagfin'),0),(2.25,*u('success'),0)]),
 ('絆の大爆発 → 大成功','promo.mp4',12.6,4.6,None,[(.15,*u('tag'),0),(1.3,*u('bond'),0),(2.6,*u('great'),0)]),
 ('失敗','m-v3-flow.mp4',37.9,2.0,'390:844:0:0',[(.45,*u('fail'),0)]),
 ('K.O. → 勝ち','m-all-v2.mp4',38.0,5.4,None,[(.1,('kit','bt2-crit'),('kit','bt2-crit'),0),(2.55,*u('win'),-1)]),
 ('合体','v10.mp4',1.0,5.1,'396:888:396:0',[(.2,*u('fuse-spin'),0),(2.175,*u('fuse-light'),0)]),
 ('褒める → ひらめく',t,13.2,2.3,None,[(0,*u('praise'),0),(1.3,*u('use'),0)]),
 ('仲間の光 → 負け',t,13.2,3.6,None,[(0,*u('gather'),0),(1.6,*u('lose'),0)]),
 ('Lvアップ 大きい方 → 軽い方',t,13.2,2.7,None,[(0,*u('levelup'),0),(1.7,*u('levelup','levelup-s'),0)])]
make(clips,'su2','bgm-monsuc-cup.mp3')
