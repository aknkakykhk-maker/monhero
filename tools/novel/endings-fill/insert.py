#!/usr/bin/env python3
# 事件簿の結末の場面へ、書き足しの行を差しこむ(r1129 社長「エンドの説明感が足りない」)。
#   python3 tools/novel/endings-fill/insert.py <書き足しの表.txt>
#   表の1行: 台本のファイル || 直後に差しこむ行の番号 || 番号 || 話し手 || 表情 || 台詞(区切りは「 || 」)
#   同じ番号の行が台本にもうあれば、その行は飛ばす(2回流しても二重にならない)
import sys, os, collections
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
groups = collections.OrderedDict()
for ln in open(sys.argv[1], encoding='utf-8'):
    ln = ln.rstrip('\n')
    if not ln or ln.startswith('#'):
        continue
    f, anchor, rid, who, face, text = ln.split(' || ')
    groups.setdefault((f, anchor), []).append((rid, who, face, text))
for (f, anchor), rows in groups.items():
    p = os.path.join(ROOT, f)
    lines = open(p, encoding='utf-8').read().split('\n')
    have = {l.split('|')[1].strip() for l in lines if l.startswith('| ') and l.count('|') > 3}
    idx = [i for i, l in enumerate(lines) if l.startswith('| %s |' % anchor)]
    if len(idx) != 1:
        sys.exit('差しこむ所が1つに決まらない: %s %s (%d)' % (f, anchor, len(idx)))
    new = ['| %s | %s | %s | %s |' % r for r in rows if r[0] not in have]
    lines[idx[0] + 1:idx[0] + 1] = new
    open(p, 'w', encoding='utf-8').write('\n'.join(lines))
    print('%s %s: %d行' % (os.path.basename(f), anchor, len(new)))
