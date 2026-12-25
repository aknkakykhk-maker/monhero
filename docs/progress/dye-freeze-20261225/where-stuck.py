import re,sys
cur=None;thr=None;out=[]
for l in open(sys.argv[1],encoding='utf8',errors='replace'):
    if l.startswith('####'): out.append(l.strip()); continue
    m=re.match(r'Thread (\d+) .*?"([^"]+)"',l) or re.match(r'Thread (\d+) (.*)',l)
    if l.startswith('Thread'): thr=[m.group(1),m.group(2),''] ; out.append(thr); continue
    if l.startswith('#') and isinstance(thr,list) and out[-1] is thr:
        f=re.search(r'(?:in )?([A-Za-z_][\w]*) \(',l); t='不明' if '?? ()' in l else (f.group(1) if f else '')
        ab=re.search(r'abstime=(\w+)',l); fw=re.search(r'cond=(0x\w+)',l)
        if ab and '期限' not in thr[2]: thr[2]+=(' 期限なし' if ab.group(1)=='0x0' else ' 期限あり')
        if t!='不明' and len(thr[2])<90: thr[2]+=' '+t
from collections import Counter
sec=None;C=Counter()
def flush():
    for (n,d),k in C.most_common(): print(f'  {k}x {n} | {d[:120]}')
    C.clear()
for o in out:
    if isinstance(o,str): flush(); print(o)
    else: C[(re.sub(r'\d+$','',o[1]),o[2])]+=1
flush()
