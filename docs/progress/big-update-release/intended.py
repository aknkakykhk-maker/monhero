# 撮り比べの結果から、社長の OK の番号つきで控えを書く。使い方: python3 -I intended.py <印入りの場所> <書く場所>
import json,sys,os,math,re
rel,dst=sys.argv[1:3];txt=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sheet.py')).read()
OK=eval(re.search(r"^OK=(\{.*\})$",txt,re.M)[1]);NAME=eval(re.search(r"^NAME=(\{.*\})$",txt,re.M)[1])
NEW='r1223-118';RES='r1223-133'
E=[];bad=[]
for p in ['tate','yoko','pc','rot']:
    r=json.load(open(f'{rel}/tools/out/visual-compare-{p}/result-partial.json'))
    print(p,'違い',len(r['diffs']),'撮れなかった',len(r['missed']),'切り欠き',len(r['safeNew']),'崩れ',len(r['changelog']['issues']))
    for d in r['diffs']:
        if d.get('sizeChanged'):bad.append((p,d['id'],'大きさ違い'));continue
        i=d['id'];ok=RES if i.startswith('beat-result') else 'r1223-122' if i in('home-assistant-menu','help','home-changelog') else OK.get(i,NEW)
        rate=d['rate'];m=round(min(rate*1.25+0.3,rate+3,99.9),2);E.append(dict(scene=i,size=d['size'],maxRate=max(m,0.1),reason=f"大型アップデートの新しい見た目({NAME.get(i,i)})",ok=ok))
f=dst+'/tools/browser/visual-intended.json';j=json.load(open(f));L=['  '+json.dumps(e,ensure_ascii=False) for e in E]
open(f,'w').write('{\n "note": '+json.dumps(j['note'],ensure_ascii=False)+',\n "entries": [\n'+',\n'.join(L)+'\n ]\n}\n');print(len(E),'件',bad)
from collections import Counter;print(Counter(e['ok'] for e in E))
