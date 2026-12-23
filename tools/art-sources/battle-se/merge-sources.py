# 新しく作った音の出どころを monsuc/sources.json へ足す。リポジトリの根で: python3 tools/art-sources/battle-se/merge-sources.py <出す先> …
import json,glob,sys
p='tools/art-sources/battle-se/monsuc/sources.json';a=json.load(open(p))
for d in sys.argv[1:]:a.update(json.load(open(d+'/sources.json')))
import os;a={k:v for k,v in a.items() if os.path.exists(f'tools/art-sources/battle-se/monsuc/{k}.mp3')};json.dump(a,open(p,'w'),ensure_ascii=False,indent=1);print('出どころ',len(a),'音',len(glob.glob('tools/art-sources/battle-se/monsuc/*.mp3')))
