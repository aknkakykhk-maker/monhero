import json,glob,collections,sys
rows=[json.loads(l) for f in glob.glob(sys.argv[1]+'/*.jsonl') for l in open(f)]
q=lambda a,p: sorted(a)[min(len(a)-1,int(p*len(a)))]
B=[(1,1),(2,10),(21,30),(41,50),(61,70),(71,80)]
G=collections.defaultdict(list)
for r in rows: G[(r['case'],r['type'],r['strat'])].append(r)
out=[]
for k,v in sorted(G.items()):
    def band(lo,hi,f='power',p=.5):
        a=[x[f] for x in v if lo<=x['n']<=hi]; return q(a,p) if a else None
    o=dict(case=k[0],type=k[1],strat=k[2],bands=[band(lo,hi) for lo,hi in B],p90_last=band(71,80,'power',.9),max_last=max(x['power'] for x in v if x['n']>70),
           top_last=band(71,80,'top1'),hit_last=round(sum(x['hitCap'] for x in v if x['n']>70)/max(1,sum(1 for x in v if x['n']>70)),2),
           win_last=round(sum(x['wins'] for x in v if x['n']>70)/max(1,sum(x['matches'] for x in v if x['n']>70)),3),
           slope_last=None)
    # 伸び続けるか: 61-70 と 71-80 の中央の比
    o['slope_last']=round(o['bands'][5]/o['bands'][4],3) if o['bands'][4] else None
    o['grow']=round(o['bands'][5]/o['bands'][1],2)
    out.append(o)
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False,indent=0)
for o in out: print(o['case'],o['type'],o['strat'],o['bands'],'p90',o['p90_last'],'max',o['max_last'],'top',o['top_last'],'hit',o['hit_last'],'x',o['grow'],'slope',o['slope_last'],'win',o['win_last'])
