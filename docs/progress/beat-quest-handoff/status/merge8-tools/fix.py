import re,json,subprocess
p='tools/browser/visual-intended.json'; o=open(p).read(); d=json.loads(o); n=[e for e in d['entries'] if e.get('ok')!='r1222-086']
if len(n)!=len(d['entries']): open(p,'w').write(o[:o.index('"entries"')]+'"entries": []\n}\n' if not n else json.dumps({**d,'entries':n},ensure_ascii=False,indent=1)+'\n')
now=subprocess.run(['date','+%Y-%m-%d %H:%M'],env={'TZ':'Asia/Tokyo'},capture_output=True,text=True).stdout.strip()
p='monster-hero/data/changelog.js'; t=open(p).read()
m=next(e for e in re.finditer(r"^  \{\n.*?^  \},\n",t,re.M|re.S) if '新曲「Beyond the Falling Sky」を追加しました' in e.group(0))
e=re.sub(r'date: "[^"]+"',f'date: "{now}"',m.group(0),count=1)
t=t[:m.start()]+t[m.end():]; i=t.index('const CHANGELOG = [\n')+len('const CHANGELOG = [\n')
open(p,'w').write(t[:i]+e+t[i:]); print(now)
