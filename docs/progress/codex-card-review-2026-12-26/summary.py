"""対戦のjsonlを集計する。第1引数は作業ディレクトリ。"""
import json,sys,statistics as st,math,collections as co
from pathlib import Path
p=Path(sys.argv[1])
def read(name,n):
    a=[json.loads(l) for l in (p/name).read_text().splitlines()]
    assert len(a)==n,(name,len(a))
    return a
names=dict(mua='みゅあ',momosuke='ももすけ',kiki='きき',kyuko='きゅうこ',dra='ドラ',atsu='あつ',sorashido='ソラシド',erubin='えるびん',speed='スピード',powerful='パワフル',miracle='ミラクル')
titles=dict(kits='初期同士 HARD',easy='初期対助手 EASY',equal='同じ打ち手 HARD',master='助手同士 MASTER')
series={k:read(k+'.jsonl',n) for k,n in zip(titles,[3000,4800,4480,4480])}
allgames=sum(series.values(),[])
base={(r['seed'],r['first']):r for r in allgames}
assert len(base)==len(allgames)
def pm(xs,scale=100,dec=1):
    assert len(xs)%2==0
    a=[(x+y)*scale/2 for x,y in zip(xs[::2],xs[1::2])]
    return f'{st.mean(a):.{dec}f} ± {1.96*st.stdev(a)/math.sqrt(len(a)):.{dec}f}'
def rate(a,f):return pm([f(x) for x in a])
def tbl(s):
    print('\n'+s+'\n'+'|'.join(['---']*(1+s.count('|'))))
def row(*a):print('|'.join(map(str,a)))
def by(a,key):
    d=co.defaultdict(list)
    for x in a:d[key(x)].append(x)
    return d
def win(x,k):return x['ab'[x['w']]]==k
def pct(n,d):return f'{100*n/d:.1f}' if d else '—'
print('''# 勝率・試合の長さ・打ち手の行動

各組で山札・乱数の種を固定して先攻を交換。±は同じ種の2試合を1組にした平均の標準誤差×1.96（近似95%幅）。勝率と差は百分率とポイント、長さは手番数。組み合わせを均等に混ぜた集団の目安で、対戦相手を固定した真の値や人間の強さを表さない。探索的な比較で多重比較の補正なし。ターンは片側の番を1とし、飛ばした番や山札切れの番も本体の turn に従う。''')
tbl('条件|試合|先勝数|先攻%|後攻%|平均手番|10%／中央値／90%|全員KO／同時KO／山切れ|見送り即敗北を回避可能／確勝を見送り')
for k,a in [*series.items(),('全体',allgames)]:
    t=sorted(x['t'] for x in a)
    assert all(x['first']==i%2 and x['seed']==a[i-i%2]['seed'] for i,x in enumerate(a))
    row(titles.get(k,k),len(a),sum(x['w']==x['first'] for x in a),rate(a,lambda x:x['first']==x['w']),rate(a,lambda x:x['first']!=x['w']),pm([x['t'] for x in a],1,2),'／'.join(str(t[math.ceil(q*len(t))-1]) for q in (.1,.5,.9)),'／'.join(str(sum(x['r'].startswith(r) for x in a)) for r in ['全員','同時','山札']),'／'.join(str(sum(any(('win' in o)==v for o in x['odd']) for x in a)) for v in (False,True)))
print('\n見送りは両側を集計した該当試合数。守り1枚を使った後は全て見送り、同じ攻撃での敗北を避けられたもの。確勝は相手が残り1体で、合法な守りが一切なく、1手で勝てたのに攻撃を終えた場合。守り2枚が必要な例は別途 [手の再現](ai.md)。')
for k,a in series.items():
    print('\n## '+titles[k])
    tbl('担当／デッキ|試合|勝ち|勝率%|自身が先攻%|自身が後攻%|1枚で即敗北を避けられた見送り')
    for u,name in names.items():
        g=[x for x in a if u in (x['a'],x['b'])]
        if not g:continue
        row(name,len(g),sum(win(x,u) for x in g),rate(g,lambda x:win(x,u)),*[pct(sum(win(x,u) and (x['ab'[x['first']]]==u)==v for x in g),len(g)/2) for v in (True,False)],sum(x['ab'[o['p']]]==u and 'card'in o for x in g for o in x['odd']))
    tbl('左|右|試合|左勝数|左勝率%|平均手番')
    for (u,v),g in by(a,lambda x:(x['a'],x['b'])).items():
        row(names[u],names[v],len(g),sum(win(x,u) for x in g),rate(g,lambda x:win(x,u)),pm([x['t'] for x in g],1))
print('''
## 条件を1つだけ変えた試算

同じ対戦の前後の勝敗差も先後2試合でまとめてから幅を計算。試合ごとの乱数をそろえても、手が変わった後の抽選は異なる。変化の内訳は負けから勝ち／勝ちから負け。入替は既存札で組み替えた比較専用。対象の札を全て指定の札に入れ替え、数字は元のまま。''')
for file,n in [('buff',6000),('extra',4800),('combo',2000),('swap',4000),('guard',2000)]:
    print('\n### '+dict(buff='初期対戦でのミラクル',extra='EASYでのミラクル（助手側も同じ変更）',combo='右爪・左爪・ツノのうちツノ3枚を冷気弾へ',guard='ステップ3枚を同じ費用0の回避札・緊急回避へ',swap='頭つき2枚を巴投げへ／ステップ3枚をショットガンへ')[file])
    tbl('対象|相手|試合|元の勝率%|仮の勝率%|差|逆転／悪化|平均手番の差')
    for id,g in by(read(file+'.out',n),lambda x:x['id']).items():
        who={'085→089':'speed','059→054':'powerful','059→109':'powerful'}.get(id,'miracle')
        for k,h in [('全体',g),*by(g,lambda x:x['k']).items()]:
            b=[base[x['seed'],x['first']] for x in h]
            assert all(x['k'] in (r['a'],r['b']) and who in (r['a'],r['b']) for x,r in zip(h,b))
            old=[win(r,who) for r in b]
            new=[r['ab'[x['w']]]==who for x,r in zip(h,b)]
            diff=[x-y for x,y in zip(new,old)]
            row(id,names.get(k,k),len(h),pm(old),pm(new),pm(diff),str(diff.count(1))+'／'+str(diff.count(-1)),pm([x['t']-r['t'] for x,r in zip(h,b)],1,2))
