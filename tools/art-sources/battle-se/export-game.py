# monsuc-table.json → ゲーム用の小さい表と音。python3 export-game.py <OK済みの se-bt2-* などがある所> <monster-hero のフォルダ>
#   同じ中身の行は1つにまとめる。音の名前: 今回作った物 = se-mb-<名前>.mp3 / bt2: su: cb: = se-bt2-* などそのまま
import json,re,os,sys,shutil
H=os.path.dirname(os.path.abspath(__file__));OK,G=sys.argv[1:3];T=json.load(open(H+'/monsuc-table.json'));rows=[];ix={};tech={}
for n,e in T['tech'].items():
    k=json.dumps([e['go'],e['land']],ensure_ascii=False)
    if k not in ix:ix[k]=len(rows);rows.append([e['go'],e['land']])
    a=[ix[k]];d=T['techDb'].get(n,0);c=T.get('techCritLandDb',{}).get(n)
    if d or c is not None:a.append(d)   # [行, 大きさ, 会心の時の当たり, とどめの時の当たり]
    if c is not None:a.append(c)
    f=T.get('techFinLandDb',{}).get(n)
    if f is not None:a.append(f)
    tech[n]=a
F=T['fin'];out={'master':T['master'],'critLandDb':T['critLandDb'],'finLandDb':T['finLandDb'],'rows':rows,'tech':tech,'guard':T['guard'],'evade':T['evade'],'crit':T['crit'],'big':T['big'],'fin':{'mochiTechs':['モッチ砲','大モッチ砲','超モッチ砲'],'mochi':F['mochi'],'any':F['any'],'down':F['down']},'etc':T['etc']}
s=json.dumps(out,ensure_ascii=False,separators=(',',':'))
N={'crowd-bed'}
for n in re.findall(r'"((?:[a-z0-9]+:)?[a-z][a-z0-9-]*(?:\{[nm]\})?)"',s):
    for v in(('1','2','3') if '{m}' in n else('1','2') if '{n}' in n else('',)):N.add(re.sub(r'\{[nm]\}',v,n))
b=c=0;keep=set()
for n in sorted(N):
    p,_,q=n.partition(':');f=f'{H}/monsuc/{n}.mp3' if not q else f'{OK}/se-{p}-{q}.mp3'
    if not os.path.exists(f):
        if q:sys.exit('無い: '+f)
        continue   # 表の言葉(hit など)
    d=f'{G}/audio/se-'+(f'{p}-{q}' if q else f'mb-{n}')+'.mp3';shutil.copy(f,d);keep.add(os.path.basename(d));b+=os.path.getsize(f);c+=1
# 音の長さ(ms)。同時に鳴る数を数えるのに使う
import subprocess
from concurrent.futures import ThreadPoolExecutor
def ms(f):return round(float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True,check=True).stdout)*1000)
L={(n if ':' in n else n):(f'{H}/monsuc/{n}.mp3' if ':' not in n else f"{OK}/se-{n.replace(':','-')}.mp3") for n in sorted(N)};L={n:f for n,f in L.items() if os.path.exists(f)}
with ThreadPoolExecutor(8) as ex:out['len']=dict(zip(L,ex.map(ms,L.values())))
s=json.dumps(out,ensure_ascii=False,separators=(',',':'));open(G+'/data/monsuc-bout-se.json','w').write(s+'\n')
print('技',len(tech),'行',len(rows),'表',len(s.encode()),'バイト / 音',c,'本',b//1024,'KB')
old=[f for f in os.listdir(G+'/audio') if f.startswith('se-mb-') and f not in keep]   # 表から外れた se-mb-* は消す(正本からいつでも書き出せる)
for f in old:os.remove(G+'/audio/'+f)
print('外した音',len(old),old[:40])
