# bq-moves.tsv から BQ-MOVES.md(章ごとの読みやすい形)を作る。 python3 bq-moves-md.py <種族の技の一覧 own.json>
import collections,sys,os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../docs/progress/battle-fx-boost-20261222/')
R=[(l.split('\t')+['']*9)[:9] for l in open(D+'bq-moves.tsv').read().rstrip('\n').split('\n')[1:]]
import json
F=json.load(open(sys.argv[1]))
J=dict(punch='なぐる',onetwo='連続で打つ',flurry='乱れ打ち',kick='ける',charge='体当たり',tumble='回って当たる',airroll='空中回転',spinner='こま回り',squash='ふみつぶす',topple='たおれこむ',dive='急降下',judo='投げる',tail='しっぽ',bite='かみつく',lick='なめる',claw='ひっかく',slash='斬る',lance='突く',needle='針',blink='消えて現れる',boo='おどかす',wobble='ゆらす',fart='おなら',kiss='キッス',sing='歌・声',glare='にらむ光線',ray='光線',cannon='弾',card='投げる札',breath='息',mist='霧',bubble='泡',zap='雷',rain='降らせる',rock='落とす',storm='嵐・波',tremor='地面をゆらす',root='根',psyche='念力',nova='大爆発')
E=dict(f='火',i='氷',w='水',d='闇',b='雷',y='光');E['']=''
c=collections.Counter(r[7] for r in R);miss=set(c)-set(J);assert not miss,miss
o=['# ビートクエストの敵の技 × 動き の割り当て表','',f'120体・{len(R)}技。1行ずつの全部は [`bq-moves.tsv`](bq-moves.tsv)(作り直すのは `tools/battle/fx-boost/bq-moves.js`)。','ここは章ごとに、敵ごとにまとめた物。かっこの中は当てた動き(と属性)。','','## 動きの数','','| 動き | 技の数 |','| --- | --- |']
o+=[f'| {J[k]} | {n} |' for k,n in c.most_common()]
for ch in range(12):
    o+=['',f'## 第{ch+1}章','']
    for no in range(ch*10+1,ch*10+11):
        r=[x for x in R if x[1]==str(no)]
        o.append(f'- **{no} {F[str(no)]["name"]}** — '+'・'.join(f'{x[2]}({J[x[7]]}{E[x[8]]and"・"+E[x[8]]})' for x in r))
open(D+'BQ-MOVES.md','w').write('\n'.join(o)+'\n')
