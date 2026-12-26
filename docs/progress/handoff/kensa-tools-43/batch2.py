# 束が「元の枝の差を足しただけか」を1行ずつ比べる。
#   python3 batch.py <束の1つ前> <束の先端> <名前>:<その枝が main から分かれた所>:<枝の先端> [...]
# どのコミットも先に git fetch --depth=1 で取っておく。何も出なければ足し算どおり(requests.json と docs は出てよい)
import subprocess, collections, sys
R = '/home/user/monhero'; C = collections.Counter
g = lambda *a: subprocess.run(['git', *a], capture_output=True, cwd=R, check=True).stdout.decode('utf8', 'replace')
def lines(a, b):
    d = collections.defaultdict(lambda: (C(), C())); f = None
    for l in g('diff', '-U0', '--no-renames', a, b).split('\n'):
        if l.startswith('diff --git'): f = l.split(' b/')[-1]; d[f]
        elif l.startswith('+++') or (l.startswith('---') and l[4:6] in ('a/', '/d')): pass
        elif l.startswith('+'): d[f][0][l[1:]] += 1
        elif l.startswith('-'): d[f][1][l[1:]] += 1
    return d
prev, top = sys.argv[1:3]; bd = lines(prev, top)
want = collections.defaultdict(lambda: (C(), C())); who = collections.defaultdict(list)
for s in sys.argv[3:]:
    n, a, b = s.split(':')
    for f, (p, m) in lines(a, b).items(): want[f][0].update(p); want[f][1].update(m); who[f].append(n)
print('2本以上が触るファイル:', [(f, w) for f, w in who.items() if len(w) > 1])
for f in sorted(set(bd) | set(want)):
    if f.startswith('docs/'): continue
    p, m = bd.get(f, (C(), C())); wp, wm = want[f] if f in want else (C(), C())
    if f not in want: print('束だけの変更', f, sum(p.values()), sum(m.values())); continue
    for t, c in (('束に無い+', wp - p), ('束だけ+', p - wp), ('束に無い-', wm - m), ('束だけ-', m - wm)):
        try: body = set(g('show', top + ':' + f).split('\n'))
        except Exception: body = set()
        for l, k in c.items():
            if (t == '束に無い+' and l in body) or (t == '束に無い-' and l not in body): continue
            print(t, who[f], f.split('/')[-1], k, l[:230])
