"""第3〜12章の実測と採用済みのCを突き合わせる。引数の順番は balance.md を参照。"""
from pathlib import Path
from statistics import mean
import csv
import json
import sys
from matplotlib import font_manager, pyplot as plt

src, ref, out = map(Path, sys.argv[1:])
out.mkdir(parents=True, exist_ok=True)
data = [json.loads(line) for line in src.read_text(encoding='utf-8').splitlines()]
assert [x['n'] for x in data] == list(range(11, 121))
with ref.open(encoding='utf-8-sig') as f:
    c = {int(x['話']): x for x in csv.DictReader(f) if x['案'] == 'C'}
roman = ['', *'ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩⅪⅫ', 'ⅩⅢ', 'ⅩⅣ']
def turns(g):
    return round(g['boss'] / g['wins'], 2)
def none(e):
    return sum(g['wins'] for g in e['none'])
def gear(o):
    return f"{roman[o['tier']]}＋{o['plus']}"

changed = []
with (out/'episodes.csv').open('w', encoding='utf-8-sig', newline='') as f:
    w = csv.writer(f, lineterminator='\n')
    w.writerow('章 話 山場 種族 見た目 仲間Lv 装備ランク 武器強化 初戦HP 山場HP 攻撃倍率 被ダメ倍率 素早さ Cの山場の番 実測の山場の番 ふつう80%勝数60 ふつう60%勝数60 ふつう100%勝数60 装備なし80%勝数60 装備なし80%再測定勝数60 装備なし80%勝率120回％ 前章末の装備と強化 持ち越し勝数60 持ち越しの山場の番'.split())
    for e in data:
        n, b, o, g = e['n'], e['boss'], e['opt'], e['grade']
        j = (n+9)//10
        base = c[n]
        fields = {
            '仲間Lv': o['lv'], '武器強化': o['plus'], '敵Lv': b['lv'], 'ライフ': b['hp'],
            '攻撃倍率': b['atk'], '受ける倍率': b['adventureTaken'], '素早さ': b['speed'],
            '道中ライフ元': b['crowd']['hp'], '道中攻撃元': b['crowd']['atk'],
            'ふつう勝数60': g[1]['wins'], 'ふつうの番': turns(g[1]),
            '装備なし勝数60': e['none'][0]['wins'], '再測定勝数60': e['none'][1]['wins']
        }
        for k, val in fields.items():
            assert float(base[k]) == val, (n, k, base[k], val)
        assert base['仮の種族'] == b['sp'] and base['装備ランク'] == roman[o['tier']]
        assert g[1]['wins'] == 60 and all(x['runs']==60 for x in g+e['none'])
        if base['名前'] != b['name']:
            changed.append(f"第{n}話「{b['name']}」")
        keep = e.get('keep')
        extra = [gear(keep['opt']), keep['stat']['wins'], turns(keep['stat'])] if keep else ['', '', '']
        w.writerow([j, n, b['name'], b['sp'], b.get('look', ''), o['lv'], roman[o['tier']], o['plus'],
                    e['first'], b['hp'], b['atk'], b['adventureTaken'], b['speed'], base['ふつうの番'],
                    turns(g[1]), g[1]['wins'], g[0]['wins'], g[2]['wins'],
                    *[x['wins'] for x in e['none']], f'{none(e)/1.2:.2f}', *extra])

chapters = range(3,13)
group = {j: data[(j-2)*10:(j-1)*10] for j in range(2,13)}
avg = {j: mean(turns(e['grade'][1]) for e in rows) for j, rows in group.items()}
bare = {j: sum(none(e) for e in rows) for j, rows in group.items()}
growth = {j: 100*(avg[j]/avg[j-1]-1) for j in chapters}
ct = []
bounds = []
for j in chapters:
    rows = group[j]
    low = sum(e['grade'][0]['wins'] for e in rows)
    ct.append(f"|{j}|{roman[j]}〜{roman[j+2]}|{avg[j]:.3f}|+{growth[j]:.2f}%|600|{bare[j]:,}（{bare[j]/12:.2f}%）|{low}|")
    start = rows[0]
    last = group[j-1][-1]
    a, b = turns(last['grade'][1]), turns(start['grade'][1])
    k = start['keep']
    assert k['opt']['tier'] == last['opt']['tier'] and k['stat']['wins'] == 60
    bounds.append(f"|{j-1}→{j}|{last['n']}→{start['n']}|{a:.2f}→{b:.2f}|{b-a:+.2f}|{gear(k['opt'])}|{turns(k['stat']):.2f}|")

navy, teal, orange, gray = '#183348', '#006F7A', '#B24619', '#476075'
jp = Path('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc')
if jp.exists():
    font_manager.fontManager.addfont(jp)
plt.rcParams.update({'font.family':'Noto Sans CJK JP', 'font.size':12.5, 'text.color':navy,
                     'xtick.color':gray, 'ytick.color':gray})
fig, axes = plt.subplots(2,1,figsize=(11.2,8.45))
fig.subplots_adjust(left=.081,right=.951,bottom=.12,top=.811,hspace=.54)
fig.text(.06,.923,'第3〜12章　山場の長さと装備なしの勝率',size=22,weight='bold')
fig.text(.06,.87,'難しさC　｜　HARD・成績80%　　各章10話の平均。水色は第8章以降。',size=13,color=gray)
for idx, (ax, ys, label, clr, mark, limits, yticks) in enumerate([
    (axes[0], [avg[j] for j in chapters], 'ふつうの装備で山場にかかった番数', teal, 'o', (7.5,14.6), range(8,15,2)),
    (axes[1], [bare[j]/12 for j in chapters], '装備なしで道中から最後まで勝った割合（%）', orange, 'D', (20,109), range(20,101,20))
]):
    ax.set_title(label, loc='left', pad=12, weight='bold', size=14)
    ax.set_xlim(2.56,12.44)
    ax.set_xticks(list(chapters), [str(j)+'章' for j in chapters])
    ax.set_ylim(*limits)
    ax.set_yticks(list(yticks))
    ax.set_axisbelow(True)
    ax.axvspan(7.5,12.44,color='#ebf6fa',zorder=-1)
    ax.grid(axis='y',color='#d1dce5')
    ax.spines[:].set_visible(False)
    ax.tick_params(length=0,pad=7)
    ax.plot(list(chapters), ys, color=clr, marker=mark, lw=2.6, ms=7)
    for j, y in zip(chapters, ys):
        text = f'{y:.3f}' if idx==0 else f'{y:.2f}'
        ax.annotate(text, (j,y), xytext=(0,9), textcoords='offset points', color=clr, ha='center', fontsize=11.8)
fig.text(.06,.027,'上は各話60回の勝利時。下は各話120回。第120話はムーの復活後を含む。',size=12,color=gray)
fig.savefig(out/'balance.png',dpi=145)
plt.close(fig)
checks = sorted(data[10:], key=lambda e: e['grade'][0]['wins'])[:4]
risk = '、'.join(f"第{e['n']}話「{e['boss']['name']}」{e['grade'][0]['wins']}勝" for e in checks)
report = f"""# 第3〜12章の強さを通して確認

ふつうの装備・成績80%では全100話で計6,000回すべて勝ちました。山場の長さは第3章の8.275番から第12章の13.344番へ、章ごとに平均{100*((avg[12]/avg[3])**(1/9)-1):.2f}%ずつ伸びています。装備なしの勝率は94.50%から33.42%に下がりました。

**難しさCを保つ案です。** 成績60%でつまずきやすい第71・74・84・92話は、次に実際に遊んで確かめたい所です。

![上はふつうの装備での山場の平均番数、下は装備なしでの勝率。各章の値は下表に記載。](balance.png)

## 章ごとの結果

第2章の平均{avg[2]:.3f}番を第3章の比較の出発点にしました。山場は敵と味方の行動を合わせて数えました。勝数は道中から最後まで勝てた回数です。右端だけは成績60%です。

|章|装備ランク|山場の平均番|前章比|ふつう80% / 600|装備なし80% / 1,200|ふつう60% / 600|
|---:|---|---:|---:|---:|---:|---:|
{chr(10).join(ct)}

- 山場の番数が最も伸びるのは第3→4章の+{growth[4]:.2f}%、最も小さいのは第4→5章の+{growth[5]:.2f}%です。第7→8章以降も+{min(growth[j] for j in range(8,13)):.2f}〜{max(growth[j] for j in range(8,13)):.2f}%で続きます。
- 成績60%の勝数が少ない順に、各60回中、{risk}です。第8章に2話が集まっています。
- 第120話はムーが復活すると覚醒した姿になり、その後もう一度姿が変わります。戦いの名前はすべて「ムー」です。HPは88,500・88,750・88,750、合計266,000。復活後も合わせた山場は平均14.33番、装備なしは29勝／120回でした。

## 章をまたぐとき

ふつうの装備は章末でその章の上限、次の章の初めで新しい章の下限に合わせるため、装備ランクが1つ下がります。そこで、隊のLvだけ次の話に合わせ、前章末の5品を持ち越してもう一度試しました。持ち越しでも各話60回すべて勝ちました。

|章|通し話数|山場の番数　章末→章初め|差|持ち越す装備ランクと武器強化|持ち越し時の章初め|
|---|---|---:|---:|---|---:|
{chr(10).join(bounds)}

第81・111話で前の話より長くなりますが、持ち越すとどちらも前の話より短くなります。今の装備を使い続ける人には、この2か所で急に難しくなる兆候は見られませんでした。

## 照合の範囲と仮定

- [全話の表](episodes.csv) に比較用の第2章も含めました。採用済みのCと各話の仲間Lv、装備ランク、武器強化、敵の種族・Lv・HP・攻撃倍率・被ダメ倍率・素早さ、道中のHPと攻撃の元の値、成績80%の山場の番数と勝数、装備なしの2組の勝数を照合し、すべて一致しました。敵名が以前と違うのは{'、'.join(changed)}です。
- HARDでモッチー、ライガー、ピクシーを使いました。物語の基準経験値から各話の出発時のLvを求めました。ふつうの装備はN・★1、武器の強化は上限の半分。防具とアクセ計4品は同じ装備ランクです。各章の最初の話は下限、続く4話は中央、後半5話は上限で測りました。
- 成績は行動ごとに20判定を模擬し、60%と80%は中心から±8ポイント、100%は固定。乱数は52000＋通し話数×1000＋0〜59、装備なしには52500からの別の60回を追加しました。山場の章平均は各話の勝利時の平均を小数第2桁に丸めてから10話を平均しました。伸びの平均は第3章から第12章への倍率の9乗根を使いました。
- 装備を拾う順番や実際の打鍵は模擬していません。成績が同じでも隊や武器が変われば結果が変わります。装備なしの勝率は目安で、小さな差だけでは強さを判断できません。

## 測り直すとき

全章の難しさC・装備ランクⅩⅣまで・第120話の復活を組み合わせた作業場所の直下で実行します。D に [measure.js](measure.js) と [report.py](report.py) のフォルダー、C に引き継ぎの requests/bq-balance-c-20261219-1832-codex3、OUT に出力先を指定します。Node.js、Python 3、Matplotlib、日本語フォント Noto Sans CJK JP を使います。

```sh
mkdir -p "$OUT"
node "$D/measure.js" 11 120 > "$OUT/raw.jsonl"
python3 "$D/report.py" "$OUT/raw.jsonl" "$C/episodes.csv" "$OUT"
```
"""
(out/'balance.md').write_text(report, encoding='utf-8')
