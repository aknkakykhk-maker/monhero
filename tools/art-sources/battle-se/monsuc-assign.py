# 技の一覧(bout-techs.js の LIST を JSON にした物)→ monsuc-table.json の tech。python3 monsuc-assign.py <techs.json>
import json,sys,re,os
L=json.load(open(sys.argv[1]));TP='monsuc-table.json';T=json.load(open(TP));KEEP=['もちき','でこぴん','大でこぴん','アッパー','のびーるパンチ','ぺろりん','さくら吹雪','モッチ砲','超モッチ砲']
def G(*a):return [["gather",n,0,g] for n,g in a]
def R(*a):return [["release",n,0,g] for n,g in a]
def H(*a):return [["hit",(n+'-{n}' if n in V2 else n),-20 if n.startswith('bt2:') else 0,g] for n,g in a]
def MU(*a):return [["mid","hit-tick-{n}",0,-4]]+[["last",(n+'-{n}' if n in V2 else n),-20 if n.startswith('bt2:') else 0,g] for n,g in a]
V2={'k-'+k for k in 'palm fist foot strike body quake teeth claw cut thrust whip spit splat beam blast bolt sound heart mind gas gust bang bomb'.split()}|{'hit-press','mochiki-hit','flick-hit','hit-body','hit-rock'}
D=('smash-dash',-6);SW=('go-swing',-5);g0=('smash-gather',-8)
# [起きる事の頭の言葉, 放つまで, 当たり(飛び散る物まで)]。上から順に最初に合った物
RULE=[
# 光線
('細い光線を当て続ける',G(('go-beam',-8))+R(('go-thinbeam',-4)),H(('k-beam',-1))),('目から熱い視線',G(('go-beam',-9))+R(('go-thinbeam',-5)),H(('k-beam',-3),('hit-mist',-10))),
('3本の光線',G(('go-beam',-7))+R(('go-thinbeam',-3)),H(('k-beam',0),('k-sound',-8))),('どくろの形',G(('go-beam',-8))+R(('go-thinbeam',-5)),H(('k-beam',-2),('hit-shadow',-6))),('杖の先',G(('go-swell',-9))+R(('go-thinbeam',-5)),H(('hit-party',-2))),
# かむ
('かみつく',R(D),H(('k-teeth',0))),('まるごと食べる',G(g0)+R(('go-leap',-7)),H(('k-teeth',-1),('k-body',-7))),
# 稲妻(名前がそう言う技だけ)
('稲妻を落とす',G(('go-swell',-10)),H(('bt2:b-bolt',-1),('k-bolt',-4))),('稲妻をまとって',R(SW),MU(('k-bolt',0),('k-fist',-6))),
# 体当たり
('体ごとぶつかる',G(g0)+R(D),H(('k-body',0))),('もち肌の体ごと',G(('mochiki-gather',-7))+R(D),H(('mochiki-hit',1))),('もち肌の頭',G(('mochiki-gather',-8))+R(D),H(('k-strike',0),('mochiki-hit',-6))),
('盾を前に',R(D),H(('guard-hit',0),('k-body',-4))),('一気に間合い',R(('go-warp',-9),D),H(('k-strike',0),('k-gust',-9))),('いるかのように',R(('go-leap',-6)),H(('hit-splash',0),('k-body',-6))),
# 爆ぜる
('花が開いて',G(('petal-swirl',-7)),H(('hit-bloom',0),('petal-fall',-10))),('大きな光が一気に',G(('go-swell',-5)),H(('hit-bigbang',0))),('桃色のハート',G(('go-swell',-8)),H(('hit-party',0),('k-bomb',-8))),
('火の粉をあげて',G(('go-swell',-9)),H(('bt2:b-fire',0),('k-bomb',-6))),('泡がふくらんで',G(('go-knead',-9)),H(('hit-bubble',1))),('虹色の幕',G(('go-swell',-7)),H(('hit-curtain',0))),('金の光が体から',G(('go-swell',-6)),H(('k-blast',0))),('まぶしい電気',G(('go-swell',-9)),H(('k-bolt',1))),
# 太い光線(3段階は下で決める)
('太い光を',None,None),('花の中心',G(('petal-swirl',-9),('go-beam',-9))+R(('go-thinbeam',-3)),H(('k-beam',0),('hit-bloom',-7))),
# ハート
('投げキッス',R(('go-pop',-6)),H(('k-heart',0))),('水の玉のキス',R(('go-pop',-6)),H(('k-heart',-2),('hit-bubble',-4))),('好きの気持ち',G(('go-swell',-7)),H(('k-heart',1),('k-body',-9))),('夢の力',G(('go-swell',-7)),H(('hit-curtain',-2),('k-heart',-5))),
# ひっかく
('つめでひっかく',R(SW),H(('k-claw',0))),('まぼろしと一緒',R(('go-warp',-8),SW),H(('k-claw',0),('k-claw',-8))),
# 連打
('左右に続けて',R(SW),MU(('k-fist',0))),('もみくちゃ',R(('go-leap',-8)),H(('hit-swarm',1))),('仲間の5人',R(('go-leap',-7),('go-parade',-10)),H(('hit-swarm',1))),
# 降らせる
('鳥のおとしもの',R(('go-fall',-6)),H(('k-splat',0))),('提灯が頭',R(('go-fall',-7)),H(('hit-lantern',0))),('星が降る',R(('go-fall',-5)),MU(('hit-star',0))),('大きなお菓子',R(('go-fall',-6)),H(('hit-press',-1))),('月から',R(('go-fall',-4)),H(('hit-bigbang',1))),
('雨のように',R(('go-toss',-7)),H(('hit-rain',1))),('水晶が',R(('go-fall',-9)),H(('hit-crystal',0),('hit-rain',-8))),('光の剣',R(('go-fall',-7),('go-draw',-9)),H(('hit-greatsword',0))),
('おなら',R(('go-breath',-6)),H(('k-gas',2))),
# 念
('念の力',G(('go-swell',-8)),H(('k-mind',0),('k-quake',-9))),('頭に直接',G(('go-swell',-9)),H(('k-mind',1))),('時間を止めて',G(('go-swell',-11)),H(('hit-clock',0))),('目で見つめて',G(('go-swell',-7)),H(('k-mind',0),('hit-press-air',-6))),('急におどろかす',[],H(('k-bang',0),('hit-squeak',-9))),('祈りの光',G(('go-swell',-6)),H(('hit-pray',1))),
# 地面
('地面をゆらす',G(('go-dig',-6)),H(('k-quake',1),('hit-throwdown',-6))),('根っこが',G(('go-dig',-7)),H(('hit-root',0))),('いばらが',G(('go-dig',-7)),H(('hit-root',0),('k-thrust',-5))),('小さな仲間',R(('go-parade',-8)),H(('hit-swarm',0))),('影の軍団',G(('go-dig',-8)),H(('hit-shadow',0),('hit-swarm',-4))),('九本の尾',G(('go-swell',-9)),H(('bt2:b-fire',0),('hit-shadow',-9))),
# 打つ
('手のひらで打つ',R(SW),H(('k-palm',0))),('大きな手で',G(g0)+R(('go-swing',-3)),H(('k-palm',1),('k-body',-6))),('両手ではさむ',R(SW),H(('hit-clap',1))),('拳でまっすぐ',G(g0)+R(D),H(('k-fist',1))),('おもちゃのハンマー',R(SW),H(('hit-squeak',1),('k-strike',-7))),('鉄球',G(('go-spin',-6)),H(('hit-iron',0))),('体を密着',G(('go-swell',-12)),H(('hit-press-air',2))),('目にもとまらない',R(('go-warp',-8)),H(('k-thrust',1))),
# 蹴る
('回し蹴り',R(SW),H(('k-foot',1))),('助走して',R(('go-leap',-5)),H(('k-foot',2))),('宙返り',R(('go-spin',-6)),MU(('k-foot',1))),('高く跳んで',R(('go-leap',-6),('go-fall',-9)),H(('hit-press',1),('k-foot',-4))),('空を駆けて',R(('go-leap',-5)),H(('k-blast',0),('k-foot',-5))),
# しなる
('平たい舌',R(('lick-out',-3)),H(('k-spit',-3))),('しなる物',R(('go-swing',-4)),H(('k-whip',0))),('水のむち',R(('go-swing',-6)),H(('k-whip',-2),('hit-splash',-4))),
# 突く
('一点を突く',R(('go-swing',-8)),H(('k-thrust',0))),('体から太い針',R(('go-warp',-13)),H(('k-thrust',1))),
# のしかかる
('跳び上がって',R(('go-leap',-4)),H(('hit-press',1))),('板の体',R(('go-fall',-12)),H(('hit-press',2))),
# 転がる
('もちの体を丸めて',R(('go-roll',-4)),H(('mochiki-hit',1),('k-body',-6))),('体を回して',R(('go-spin',-4)),H(('k-body',0))),('竜巻のように',R(('go-spin',-3)),H(('k-gust',1),('k-body',-4))),('ドリルのように',R(('go-spin',-3)),H(('k-thrust',0),('k-quake',-7))),('大きな玉に',R(('go-roll',-4)),H(('k-body',0),('hit-party',-9))),('雪だるまを',R(('go-roll',-4)),H(('hit-snow',1))),('炎をまとった',R(('go-roll',-5)),H(('bt2:h-fire',1),('k-body',-4))),
# 撃つ
('つばを飛ばす',R(('go-pop',-6)),H(('k-spit',0))),('種を撃ち',R(('go-pop',-4)),MU(('k-strike',-2),('bit-rock',-8))),('弾を撃ちこむ',R(('go-gun',-2)),H(('k-bang',-1))),('水の弾',R(('go-pop',-4)),MU(('k-spit',0))),('氷の矢',R(('go-bow',-4)),H(('k-thrust',-1),('hit-crystal',-4))),('矢を射る',R(('go-bow',-3)),H(('k-thrust',0))),('冷たい息',R(('go-breath',-4)),H(('hit-mist',0),('bt2:h-ice',-6))),('小さな火の玉',R(('go-pop',-8)),H(('bt2:h-fire',1))),('花びらの刃',R(('petal-gust',-4)),H(('k-cut',0),('bit-leaf',-7))),('目に見えない刃',R(('go-draw',-7)),H(('k-gust',0),('k-cut',-3))),
# 歌
('歌や音',G(('go-swell',-10)),H(('k-sound',2))),('にぎやかな行進',G(('go-parade',-5)),H(('hit-party',0),('hit-swarm',-8))),('鈴の音',R(('go-toss',-10)),H(('hit-bells',2),('hit-party',-7))),('吠える声',[],H(('hit-roar',1))),
# 斬る
('刃で斬り抜ける',R(('go-draw',-5)),H(('k-cut',0))),('十字に斬る',R(('go-draw',-6)),MU(('k-cut',1))),('踊るように',R(('go-draw',-6)),MU(('k-cut',1))),('地を蹴って',R(('go-leap',-9),('go-draw',-6)),H(('k-cut',1))),('黒い刃',R(('go-draw',-5)),H(('k-cut',0),('hit-shadow',-7))),('毒を',R(('go-draw',-6)),H(('k-cut',-1),('k-spit',-9))),('花びらを散らしながら',R(('petal-gust',-6),('go-draw',-7)),H(('k-cut',0),('petal-fall',-10))),('花びらを氷らせて',R(('go-draw',-6)),H(('k-cut',-1),('hit-crystal',-3))),('赤い雪',R(('go-draw',-6)),MU(('k-cut',1),('hit-mist',-11))),('氷の刃',R(('go-draw',-6)),H(('k-cut',-1),('hit-crystal',-3))),
# 舞う
('花びらで包んで',None,None),('風の渦',G(('petal-gust',-8))+R(('go-spin',-4)),H(('k-gust',2))),('雪の嵐',G(('go-breath',-6)),H(('k-gust',1),('hit-snow',-4))),('羽を広げて',R(('petal-gust',-4)),H(('k-gust',0),('bit-leaf',-4))),
('つかんで投げ',R(('blow-swing',-5)),H(('blow-spin',-9))+[["down","hit-throwdown",0,2]]),
# 放る
('カードを投げる',R(('go-card',-3)),MU(('k-cut',-1),('bit-leaf',-10))),('数字がそろった',R(('go-card',-3)),MU(('k-cut',-2),('hit-coin',-3))),('爆弾を放る',R(('go-toss',-5)),H(('k-bomb',1))),('提灯を投げる',R(('go-toss',-5)),H(('hit-lantern',1))),('苺を',R(('go-toss',-6)),H(('k-splat',0),('k-heart',-10))),('果物を',R(('go-toss',-6)),H(('k-splat',1))),('おおきなコイン',R(('go-toss',-6)),H(('hit-coin',1))),('音符を撃つ',R(('go-pop',-6)),H(('k-sound',1))),('贈り物を渡して',R(('go-toss',-8)),H(('hit-party',1),('k-heart',-5))),
('竜が昇る',G(g0)+R(('upper-rise',-3)),H(('hit-body',1),('k-fist',-5))),('消えて',R(('go-warp',-3)),H(('k-strike',1))),
# 波
('水の波',G(('go-wave',-4)),H(('hit-splash',1))),('氷の中に',G(('go-breath',-8)),H(('bt2:b-ice',0),('hit-crystal',-4))),('赤い霧',G(('go-breath',-6)),H(('hit-mist',1),('hit-shadow',-8))),('花のみつ',R(('go-knead',-8)),H(('k-splat',1))),
]
BEAM={'':0,'-mid':1,'-big':2}
def cannon(tag,mochi):
    c=[["gather",'cannon-charge'+tag,0,-10+(tag=='-big')],["hit",'cannon-fire'+tag,-90,-4+(tag=='-big')]]
    return {"go":c,"land":[["sustainEnd","cannon-burst" if mochi else "k-blast-{n}",0,0 if mochi else 1]]}
out={}
for r in L:
    for n in r['names']:
        if n in KEEP and n in T['tech']:out[n]=T['tech'][n];continue
        if n=='大モッチ砲':out[n]=cannon('-mid',True);continue
        q=[x for x in RULE if r['what'].startswith(x[0])];assert len(q)==1,(r['what'],len(q));_,go,land=q[0]
        if r['what'].startswith('太い光を'):e=cannon('-big' if re.search('アストラル|カオス|終焉|エターナル|ナイトメア',n) else '-mid' if 'ギガ' in n or '裁き' in n else '',False)
        elif r['what'].startswith('花びらで包んで'):e=T['tech']['さくら吹雪']
        else:e={"go":go,"land":[list(x) for x in land]}
        if re.match('超|ギガ|セラフ|アビス|メガ|絶|八',n) and r['k']!='cannon':e={"go":e["go"],"land":e["land"]+[["last" if any(a[0]=='last' for a in e['land']) else "down" if r['k']=='throw' else "hit","w-2",0,-7]]}
        elif re.match('大',n) and r['k']!='cannon':e={"go":e["go"],"land":e["land"]+[["hit","w-2",0,-9]]}
        out[n]=e
T['tech']=out
T['_']=T['_'].split(' / mid')[0].replace('multi 続けて当たる所それぞれ','multi 続けて当たる所それぞれ / mid 最後を除く当たり / last 最後の当たり(1回だけなら hit)')
json.dump(T,open(TP,'w'),ensure_ascii=False,indent=1)
s=open(TP).read();s=re.sub(r'\[\s+("[^"\[\]]+"),\s+("[^"\[\]]+"),\s+(-?\d+),\s+(-?\d+)\s+\]',r'[\1,\2,\3,\4]',s);open(TP,'w').write(s);json.loads(s)
N=set(a[1] for e in out.values() for a in e['go']+e['land']);print(len(out),'技 / 使う音',len(N))
json.dump(sorted(N),open('/tmp/claude-0/s/687832194116/scratchpad/ms/used.json','w'))
print('使わなかった規則',[x[0] for x in RULE if not any(r['what'].startswith(x[0]) for r in L)])
