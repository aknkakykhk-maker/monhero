import json
D='/home/user/monhero/docs/progress/xmas-special-stage-2026-12-25/'
J=dict(normal='ふつう',happy='大喜び',excited='うれしい',wink='ウインク',surprise='驚き',troubled='困り顔',crying='泣き顔',angry='怒り')
JM=dict(J,happy='両手を上げて大喜び',excited='胸の前で手を合わせてにっこり')
rows=json.load(open('expr-diff.json'));eps=sorted({r[0] for r in rows})
o=[open('readme-head.md').read().rstrip(),'','## 表情・姿勢の選び直し(一覧)','',f'手持ちの絵からだけ選び直した。{len(rows)}か所。番号は「話-段落」(0から)。','']
for n in eps:
    r=[x for x in rows if x[0]==n];name=f'第{n}話' if n<13 else ('エピローグ' if n==13 else 'エピソードゼロ')
    o+=[f'<details><summary>{name}({len(r)}か所)</summary>','','| 番号 | だれ | せりふ | 前 | 後 |','| --- | --- | --- | --- | --- |']
    for _,i,w,t,a,b in r:
        j=JM if w=='みゅあ' else J;o.append(f'| {n}-{i} | {w} | {t} | {j[a]} | {j[b]} |')
    o+=['','</details>','']
open(D+'README.md','w').write('\n'.join(o))
