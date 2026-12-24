import json,re
from judge2 import X
import api as A
O='/home/user/monhero/docs/progress/xmas-special-review-2026-12-25/'
m=json.load(open('mine2.json'));cell=lambda s:str(s).replace('|','／').replace('\n',' ')
K={'size':'大きさ','layout':'配置','bgm':'曲','timing':'曲の切り替え','se':'環境音・効果音'}
G={'大きさ':'絵','配置':'絵','背景':'絵','表情':'絵','size':'絵','layout':'絵','曲':'曲','bgm':'曲','timing':'曲','環境音':'音','効果音':'音','se':'音'}
def rs(s):
    o=set()
    for a in re.split('[・,]',re.sub(r'\b\d+-(?=\d+[〜-])','',s) if '〜' in s else s):
        v=[int(x) for x in re.findall(r'\d+',a)]
        if v:o|=set(range(v[0],(v[1] if len(v)>1 else v[0])+1))
    return o
f={}
for n in range(5,15):
    t=json.load(open(f'res{n}.json'))['json']['text'];f[n]=json.loads(re.sub(r'^```(json)?|```\s*$','',t.strip()))
T={5:'お揃いの花の輪',6:'メリークリスマス！',7:'ずっと一緒に',8:'小さな足跡',9:'もう一度、あの温もりを',10:'守りたいもの',11:'氷華の幻影',12:'わたしだけの居場所',13:'エピローグ「だいすき」',14:'エピソードゼロ「あしたも」'}
L=[];P=L.append
P('''# クリスマス特別編の演出の見直し(2回目: 第5話〜エピソードゼロ)

1回目(第1〜4話・大きさの決め・共通の一覧 共1〜14・曲の表・音の測り方)は [README.md](README.md)。ここは続き。担当: セイヤ。
**まだ何も直していない。** 物語の筋に触れるので、更新履歴・PR の題名には写さない。

## いちばん言いたい事

1. **真夜中が昼に見える**: 後半の山場(第8〜12話)の背景が、昼のように明るい雪原。一枚絵は夜なので、入るたびに昼と夜が入れ替わる。研究所の外は、手持ちの夜の絵がそのまま使える
2. **山場に曲が無い**: 花の輪の贈り物(5話)・約束(7話)・別れ(8話)・再会(9話)・飛び出す(10話)・変身と決着(11話)・光の輪に花が咲く(12話)・「だいすき」(13話)。どれも風だけか無音
3. **いるはずの相手がいない**: 抱きしめる場面でうさぎだけが宙に浮く。倒れるゴーレム・減っていく仲間も画面に出ない
4. **博士がいつもピース**: 絵が1枚だけなので「早く逃げるんだ！！」でも笑顔のピース。新しい絵が要る
5. **効果音が1段落遅い所が5つ**ある(下の共19)

写真は `ep05.jpg`〜`ep14.jpg`(縦390)。`night-plan.jpg` は夜の背景と「抱く」位置の案(左 今・右 案。**試し絵**で、ゲームには入れていない。雪道の青の濃さは調整前)。

## 共通の一覧(1回目の続き)

| 番号 | 種類 | 重さ | どこ | 何が悪いか | なぜ起きるか | 直し方 | 見つけた人 |
| --- | --- | --- | --- | --- | --- | --- | --- |''')
c=m['common']+[{"id":"共19","kind":"効果音","w":"中","rows":"5-369・8-306・9-279・10-166・10-279","what":"効果音が、音の書いてある段落の次で鳴る(「とくん、とくん」368・「きぃ……。」305・「ドシン。」278・「ドゴォッ！！」165・「ドゴォォンッ！！」278)","why":"表 xmasSpecialFx の段落番号","fix":"5つとも1つ前の段落へ","who":"8話だけセ・ほかはA"}]
who={'共15':'セ・A(8話11)','共16':'セ・A(6話5・7話2・8話10・9話11・12話8)','共17':'セ・A(9話2)','共18':'セ・A(9話13)'}
for x in c:P(f"| {x['id']} | {x['kind']} | {x['w']} | {cell(x['rows'])} | {cell(x['what'])} | {cell(x['why'])} | {cell(x['fix'])} | {x.get('who') or who[x['id']]} |")
C={(5,10):'共1',(5,9):'共19',(8,5):'共19',(9,9):'共19',(8,11):'共15',(6,5):'共16',(8,10):'共16',(9,11):'共16',(12,8):'共16',(9,2):'共17',(9,13):'共18',(11,13):'共1'}
stat=[];ex=[]
for n in range(5,15):
    o,t=A.runs(n);mus=sum(x[4] for x in o if x[2]!='silence');dead=sum(x[4] for x in o if x[2]=='silence' and x[3]=='none')
    P(f"\n## {'第%d話「%s」'%(n,T[n]) if n<13 else T[n]}(読む時間のめやす {t/60:.0f}分・曲 {mus*100/t:.0f}%・環境音だけ {100-(mus+dead)*100/t:.0f}%・完全な無音 {dead*100/t:.0f}%)\n\n| 段落 | 種類 | 重さ | 何が悪いか | 直し方 | 見つけた人 |\n| --- | --- | --- | --- | --- | --- |")
    F=f[n]['findings'];
    for q in F:q['rows']=re.sub(r'^%d-(?=\d+[〜,])'%n,'',str(q['rows'])).replace('〜','-')
    used={};v=[X.get(n,{}).get(k,('当',''))[0] for k in range(1,len(F)+1)];stat.append((n,len(F),v.count('当'),v.count('外れ'),v.count('好み')))
    for k,q in enumerate(F,1):
        if v[k-1]!='当':ex.append((n,k,q,X[n][k]));continue
        if (n,k) in C:used[k]=1;continue
        best=None
        for j,y in enumerate(m[str(n)]):
            a,b=rs(q['rows']),rs(y['rows']);ov=len(a&b)
            if G[y['kind']]==G[q['kind']] and ov and ov>=.3*min(len(a),len(b)):
                if best is None or ov>best[0]:best=(ov,j)
        if best:used[k]=1;m[str(n)][best[1]].setdefault('a',[]).append(k)
    for y in m[str(n)]:
        if y['fix']=='そのまま':continue
        P(f"| {n}-{y['rows']} | {y['kind']} | {y['w']} | {cell(y['what'])} | {cell(y['fix'])} | セ{'・A('+'・'.join(f'{n}話{k}' for k in y['a'])+')' if y.get('a') else ''} |")
    for k,q in enumerate(F,1):
        if v[k-1]=='当' and k not in used:
            cm=X.get(n,{}).get(k,('',''))[1];P(f"| {n}-{q['rows']} | {K[q['kind']]} | {q['weight']} | {cell(q['what'])} | {cell(q['fix'])}{'(セイヤ: '+cm+')' if cm else ''} | Aだけ({n}話{k}) |")
P('''
## 作り手では直せない物(窓口へ・新しい絵が要る)

| 要る絵 | 使う所 | 無い時の代わり |
| --- | --- | --- |
| イッサ博士の表情3枚(真顔・苦しい・うつむく) | 第5・9・10・12・13・14話 | 腰から上に切って手を隠す(顔は笑顔のまま) |
| 変身したイブリース・アーク(天使の姿) | 第3・6・9・10・11・12・14話 | 既にある一枚絵を長く残す |
| 雪のクリスマスの街 | 第5話 81〜144 | 一枚絵 ichika11 をぼかして敷く |
| 研究所の白い廊下 | 第9話 211〜318・第14話 | 手持ちの研究所の部屋の絵 |

## 曲の案の足し

1回目の「曲の表」に、次の役を足す。どれも聴いてもらって決める。

| 場面の役 | 案 | 使う所 |
| --- | --- | --- |
| うさぎの曲(心が通う所) | Close To Your Heart -BGM-(または HOME を外して新しく1曲) | 5-304・7-188・9-324・11-310・12-139・13-73 |
| 静かな思い出・別れ | Erfolg(ピアノ ver.・頭の2.1秒を飛ばす) | 8-278・12-62・13-35・14-0 |
| 変身と決着(ここだけの曲) | 歌の無い曲の中に決め手が無い。API の案は 天翔る翼・英雄の証・Hopes and Dreams(歌の有無は未確認) | 11-20〜99・11-248〜277 |
| 大きなディノ | ボステーマ(歌の有無は未確認) | 10-139〜164・11-176〜 |
| 不安・前ぶれ | プロフィールテーマ | 5-150・8-149・5-287 |

戦場の疾風は最初の約1秒が小さく(-32 LUFS)、入りが弱い。「頭から強く」の場面には向かない。

## API の点検(第5〜14話)

| 話 | 件数 | 当たり | 外れ | 好みの問題 |
| --- | --- | --- | --- | --- |''')
for s in stat:P(f"| 第{s[0]}話 | {s[1]} | {s[2]} | {s[3]} | {s[4]} |".replace('第13話','エピローグ').replace('第14話','エピソードゼロ'))
tt=[sum(s[i] for s in stat) for i in range(1,5)];P(f"| 合計 | {tt[0]} | {tt[1]} | {tt[2]} | {tt[3]} |")
P('''
**使った額: 2回目は 1.24ドル。1回目と合わせて 4.28ドル**(上限15ドル)。

### 外れ・好みと分けた物

| 話・番号 | 段落 | API の言い分 | 分け方 | 理由・採りたい所 |
| --- | --- | --- | --- | --- |''')
for n,k,q,(v,cm) in ex:P(f"| {n}話{k} | {n}-{q['rows']} | {cell(q['what'])} → {cell(q['fix'])} | {v} | {cell(cm)} |")
P('\n### 流れの案(API・そのまま)\n')
for n in range(5,15):
    P(f'- 第{n}話');[P('  - '+x) for x in f[n]['flow']]
P('''
## 確かめた事・まだの事

- 確かめた: 第5話〜エピソードゼロの全段落を縦390で送り(エラー0・文の食い違い0)、選んだ場面を目で見た。API だけの指摘は、文と段落の表に当てて分けた(1件ずつ画面を拡大して見たのは一部)
- 音は切り替わりの前後を録って測った(AUDIO_DONE)。測り方と限りは1回目と同じ
- まだ: SMALL_DONE。実機・WebKit・過去イベントから開いた時の見え方
- 「歌の無い曲」は、1回目の表で「測定済み」と書いた物だけが確か。ほかは未確認

## 文に直したい所(書き出すだけ)

無し。ただし、効果音の指定が文と合わない所が1つ: 7-60「クッキーを美味しそうに食べていた」に「笑い声と拍手」が付いている(39「笑い声に包まれた」の方が合う)。台本の指定なので、作者に確認が要る。
''')
import os
ad=sorted(int(x[1:-5]) for x in os.listdir('aud') if x.endswith('.json') and int(x[1:-5])>4);miss=[n for n in range(5,15) if n not in ad]
sm=[n for n in range(5,15) if os.path.exists(f's320/e{n}.json') and os.path.exists(f's844/e{n}.json')]
s='\n'.join(L).replace('AUDIO_DONE','第'+'・'.join(map(str,ad))+'話'+(f'。第{"・".join(map(str,miss))}話はまだ録っていない' if miss else 'の全部')).replace('SMALL_DONE','縦320と横844 は'+(f'第{"・".join(map(str,sm))}話を送っただけで、目では見ていない' if sm else '第5話から先は送っていない'))
open(O+'README-2.md','w').write(s);json.dump({str(n):f[n] for n in f},open(O+'api-findings-2.json','w'),ensure_ascii=False,indent=1);print(tt,len(s),ad,sm)
