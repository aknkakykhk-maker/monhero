import csv,json,math,re,statistics,sys
from pathlib import Path
from collections import Counter
from unicodedata import normalize
base,features,out=map(Path,sys.argv[1:4])
with base.open() as r:
 x=list(csv.DictReader(r))
m={(r['id'],r['d']):r for r in json.loads(features.read_text())}
assert len(x)==len(m)==690 and len({(r['song_id'],r['difficulty']) for r in x})==690
keys=('avg_nps','peak4_nps','p90_1s_heads','peak_500ms_nps','chord_share','short_same_area_share','heads_with_active_hold_share','tail_share','slide_motion_per_sec','flick_share','any_sky_share','fast_mixed_height_share','near_mixed_height_share','chain_nodes_per_head','rest_time_share','slide_seconds_per_sec')
def family(s):
 return re.sub(r'(?:_short|_long|_full|_advanced|_remix|_piano|_alt|_ver|_rework|_revised|_edit|_2|_3)+$','',s)
def same(a,b):
 sa,sb=family(a['song_id']),family(b['song_id'])
 if sa==sb or sb.startswith(sa+'_') or sa.startswith(sb+'_'):return True
 ta,tb=(re.sub(r'[^\w]','',normalize('NFKC',re.split(r'\bshort\b|\blong\b|\bremix\b|\bver\b|ピアノ|戦闘版',r['title'],flags=re.I)[0]).lower()) for r in (a,b))
 return ta==tb and bool(ta)
def num(r,k):return int(r[k])
for r in x:
 k=r['song_id'],r['difficulty']; a=m[k]
 assert int(r['shown'])==int(a['lv']) and int(r['notes'])==int(a['notes'])
 r['values']=a['f']
bands={d:[r for r in x if r['difficulty']==d] for d in ['EASY','NORMAL','HARD','EXPERT','MASTER','HELL']}
def q(a,t):return sorted(a)[int(t*(len(a)-1))]
def median(l):return statistics.median(l)
def distance_features(rr, peers, axes):
 stats=[]
 for i in axes:
  vals=[p['values'][i] for p in peers]
  mid=median(vals)
  # do not over-weight rare or constant features
  sd=max(q(vals,.75)-q(vals,.25),statistics.pstdev(vals),1e-5)
  stats.append((i,sd))
 return sorted([(sum(min(3,abs(rr['values'][i]-p['values'][i])/sd)**2 for i,sd in stats)/len(axes),p['song_id'],p) for p in peers],key=lambda p:(p[0],p[1]))
for r in x:
 d=r['difficulty']
 pool=[p for p in bands[d] if not p['fixed'] and not same(p,r)]
 dists=[distance_features(r,pool,axes) for axes in [tuple(range(len(keys))), (0,1,2,3,4,5,14),(0,1,4,6,7,8,9,10,11,12,13,15)]]
 estimates=[]; peerSets=[]
 for result in dists:
  local=[]; levels=[]
  for dist,_,p in result:
   if any(same(p,q) for q in local):continue
   local.append(p);levels.append(num(p,'shown'))
   if len(local)==7:break
  assert len(local)==7
  estimates.append(median(levels));peerSets.append((local,levels))
 peers,levels=peerSets[0]; shown=num(r,'shown'); calc=num(r,'baseline_formula'); medianGap=int(estimates[0])-shown
 stable=1 if min(estimates)>=shown+3 else -1 if max(estimates)<=shown-3 else 0
 already=num(r,'proposal_A')-shown
 if r['fixed'] and (stable or abs(calc-shown)>=3): status='固定・再確認'
 elif r['fixed']:status='固定・維持'
 elif stable==1 and calc-shown>=3:status='上げ候補・複数指標'
 elif stable==-1 and calc-shown<=-3:status='下げ候補・複数指標'
 elif stable==1 and calc-shown<=-3 or stable==-1 and calc-shown>=3:status='指標が逆・要試遊'
 elif stable==1:status='上げ方向・比較候補'
 elif stable==-1:status='下げ方向・比較候補'
 elif abs(calc-shown)>=3:status='計算式の差を確認'
 elif already:status='速度演出のみ候補'
 else:status='変更根拠なし'
 r.update({'candidate':status,'display_vs_native':calc-shown,'peer_full':estimates[0],'peer_pressure':estimates[1],'peer_coord':estimates[2],
  'peer_range_low':q(levels,.25),'peer_range_high':q(levels,.75),'peer_full_ids':';'.join(p['song_id'] for p in peers),'peer_stable_dir':stable})
tab=['song_id','title','difficulty','notes','shown','baseline_formula','display_vs_native','S','C','fx_kind','fixed','proposal_A','delta_A','candidate','peer_full','peer_pressure','peer_coord','peer_range_low','peer_range_high','peer_stable_dir','peer_full_ids',*keys]
with out.open('w',newline='') as sink:
 w=csv.DictWriter(sink,fieldnames=tab,extrasaction='ignore');w.writeheader()
 for r in x:w.writerow({**r,**dict(zip(keys,[round(v,6) for v in r['values']]))})
print(Counter(r['candidate'] for r in x))
for k in (-1,1):
 print('DIR',k)
 for r in sorted((a for a in x if a['peer_stable_dir']==k and not a['fixed']),key=lambda r:k*(int(r['shown'])-r['peer_full']))[:14]:
  print(r['title'],r['difficulty'],r['shown'],r['baseline_formula'],r['peer_full'],r['peer_pressure'],r['peer_coord'],r['candidate'])
print('ERR', {d:round(statistics.mean(abs(int(r['shown'])-r['peer_full']) for r in band),2) for d,band in bands.items()})
