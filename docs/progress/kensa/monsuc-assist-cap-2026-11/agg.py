import json,glob,collections,sys
rows=[json.loads(l) for f in glob.glob(sys.argv[1]+'/*.jsonl') for l in open(f)]
G=collections.defaultdict(list)
for r in rows: G[(r['case'],r['type'],r['sel'],r['gen'])].append(r)
q=lambda a,p: sorted(a)[min(len(a)-1,int(p*len(a)))]
tab={}
for k,v in G.items():
    pw=[x['power'] for x in v]; t1=[x['top1'] for x in v]
    tab[k]=dict(n=len(v),p50=q(pw,.5),p90=q(pw,.9),mx=max(pw),top50=q(t1,.5),cap50=q([x['cap'] for x in v],.5),hit=round(sum(x['hitCap'] for x in v)/len(v),2),win=round(sum(x['wins'] for x in v)/max(1,sum(x['matches'] for x in v)),3))
json.dump({'|'.join(map(str,k)):v for k,v in sorted(tab.items())},open(sys.argv[2],'w'),ensure_ascii=False,indent=0)
cases=['now','R','H','S','C','G']; types=['shugyo','cup','train','battleS']
def plateau(c,t,s):
    m=[tab.get((c,t,s,g),{}).get('p50') for g in range(1,17)]
    for g in range(2,14):
        w=m[g-1:g+3]
        if None not in w and max(w)<=min(w)*1.04: return g
    return None
summ=[]
for c in cases:
  for t in types:
    a={s:[tab.get((c,t,s,g)) for g in (1,4,8,12,16)] for s in ('auto','kufu')}
    if None in a['auto'] or None in a['kufu']: continue
    summ.append(dict(case=c,type=t,g1=a['auto'][0]['p50'],auto=[x['p50'] for x in a['auto']],kufu=[x['p50'] for x in a['kufu']],max16=max(a['auto'][4]['mx'],a['kufu'][4]['mx']),top16=[a['auto'][4]['top50'],a['kufu'][4]['top50']],hit16=[a['auto'][4]['hit'],a['kufu'][4]['hit']],win16=[a['auto'][4]['win'],a['kufu'][4]['win']],plateau=[plateau(c,t,'auto'),plateau(c,t,'kufu')]))
json.dump(summ,open(sys.argv[3],'w'),ensure_ascii=False,indent=0)
for x in summ: print(x['case'],x['type'],'g1',x['g1'],'auto',x['auto'],'kufu',x['kufu'],'max',x['max16'],'top',x['top16'],'hit',x['hit16'],'pl',x['plateau'])
