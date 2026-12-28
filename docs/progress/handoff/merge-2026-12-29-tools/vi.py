# 控えの2つを合わせる: vi.py <ours> <theirs> 。main に有る古い分は落とす
import json,subprocess,sys
F='tools/browser/visual-intended.json'
g=lambda r:json.loads(subprocess.run(['git','show',f'{r}:{F}'],capture_output=True,text=True,check=True).stdout)
o,t=g(sys.argv[1]),g(sys.argv[2]);m={json.dumps(e,sort_keys=True,ensure_ascii=False) for e in g('origin/main')['entries']}
out=[];seen=set()
for e in o['entries']+t['entries']:
    k=json.dumps(e,sort_keys=True,ensure_ascii=False)
    if k in m or k in seen: continue
    seen.add(k);out.append(e)
o['entries']=out;open(F,'w').write(json.dumps(o,ensure_ascii=False,indent=1)+'\n');print('控え',len(out))
