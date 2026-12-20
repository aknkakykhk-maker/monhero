from pathlib import Path
from hashlib import sha256
import json
import sys
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parent
out=['# 起動画面の比較','', '左が現行、右が試作です。画面の大きさごとに両方のPNGの全バイトを照合しています。', '']
for w in [390,844,320]:
    logs=[json.loads(s) for s in (root/f'{w}-levels.jsonl').read_text().splitlines()]
    rows={}
    for r in logs: rows[r['k'],r['s']]=r['audio']
    for k in ['entry','title','home']:
        assert rows[k,'a']==rows[k,'c']
    out.extend([f'## 幅{w}', '', '| 場面 | 現行 | 試作 | 同一PNGのSHA-256（先頭12桁） |','| --- | --- | --- | --- |'])
    for k,name in [('entry','入口'),('title','タイトル'),('guide','案内あり'),('home','HOME')]:
        a=f'{w}-{k}-a.png'; c=f'{w}-{k}-c.png'
        v=(root/a).read_bytes()
        assert v==(root/c).read_bytes(), (a,c)
        out.append(f'| {name} | [![現行]({a})]({a}) | [![試作]({c})]({c}) | `{sha256(v).hexdigest()[:12]}` |')
    out.extend(['',f'[音量と曲の記録]({w}-levels.jsonl)',''])
(root/'compare.md').write_text('\n'.join(out))
print('12 identical PNG pairs, 9 matching audio settings')
