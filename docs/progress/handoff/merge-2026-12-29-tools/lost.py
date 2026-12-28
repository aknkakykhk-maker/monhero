# 使い方: lost.py <PR番号> <SHA> <mainのSHA> : PR が足した行が HEAD に残っているか
import subprocess,sys
g=lambda *a:subprocess.run(['git','-C','/home/user/monhero',*a],capture_output=True,text=True,errors='replace').stdout
n,s,mn=sys.argv[1:4];b=g('merge-base',mn,s).strip()
for f in g('diff','--name-only',b,s,'--','monster-hero/src/parts','monster-hero/data').split():
    if f.endswith(('.webp','.png','.mp3')): continue
    add=[l[1:] for l in g('diff','-U0',b,s,'--',f).split('\n') if l.startswith('+') and not l.startswith('+++') and l[1:].strip()]
    cur=set(g('show','HEAD:'+f).split('\n'));miss=[l for l in add if l not in cur]
    if miss: print(f'#{n} {f.split("/")[-1]}: 足した{len(add)}行のうち、そのまま無い{len(miss)}行');[print('     ',l.strip()[:150]) for l in miss[:4]]
print(f'#{n} 確かめた')
