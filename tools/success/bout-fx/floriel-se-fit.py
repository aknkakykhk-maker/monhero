# フロリエルの技の音の大きさ(floriel-se.js の db)を、ほかの子の同じ段の平均へ合わせる。
#   先に bout-bench.js で、ほかの子(例 Ark・Kyubi)とフロリエルの info-*.json を出しておく: python3 floriel-se-fit.py <ほかの子の場所,…> <フロリエルの場所>
#   当たりの 0.35秒と、技全体の2つの平均のずれを消す。山が 0.95 を超える時は、そこまで下げる。直したら node floriel-se.js
import sys,json,re,subprocess,os,statistics as st
H=os.path.dirname(os.path.abspath(__file__));T='/tmp/flo-fit-%d'%os.getpid()
def lv(d,i):subprocess.run([sys.executable,H+'/bout-se-mix.py',d,f'{T}/{i}','--wav'],check=True,stdout=subprocess.DEVNULL);return json.load(open(f'{T}/{i}/levels.json'))
rank=json.loads(subprocess.check_output(['node','-e',f"const L={{}};for(const t of require('{H}/bout-floriel').florielTechs())L['Floriel/'+t.name]=t.rank;const c={{window:{{}}}};c.globalThis=c;const vm=require('vm');vm.createContext(c);vm.runInContext(require('fs').readFileSync('{H}/../../../monster-hero/data/assistant-masmon-techs.js','utf8')+';globalThis.T=ASSISTANT_MASMON_TECHS',c);for(const s in c.T.species)if(s!=='Floriel')for(const t of c.T.species[s].techs||c.T.species[s])L[s+'/'+t.name]=t.rank;console.log(JSON.stringify(L))"]))
R=[x for i,d in enumerate(sys.argv[1].split(',')) for x in lv(d,i)];ref={r:(st.mean(x['hit'] for x in R if rank[x['sp']+'/'+x['name']]==r),st.mean(x['all'] for x in R if rank[x['sp']+'/'+x['name']]==r)) for r in range(1,6)};print('段ごとの平均(当たり・全体)',{r:tuple(round(v,1) for v in a) for r,a in ref.items()})
p=H+'/floriel-se.js';s=open(p).read()
for x in lv(sys.argv[2],'f'):
    r=rank['Floriel/'+x['name']];d=((ref[r][0]-x['hit'])+(ref[r][1]-x['all']))/2;import math;d=min(d,20*math.log10(.95/x['peak']))
    m=re.search('  '+x['name']+r': \{ db: (-?[\d.]+)',s);v=round(float(m.group(1))+d,1);s=s[:m.start(1)]+str(v)+s[m.end(1):];print(x['name'],'段',r,'ずれ %.1f → db %s'%(-d,v))
open(p,'w').write(s)
