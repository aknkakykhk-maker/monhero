import json,subprocess,datetime as D,statistics as st,concurrent.futures as cf
R='repos/aknkakykhk-maker/monhero'
def api(p):
    r=subprocess.run(['gh','api',p],capture_output=True,text=True); return json.loads(r.stdout) if r.returncode==0 else {}
P=lambda s:D.datetime.fromisoformat(s.replace('Z','+00:00')) if s else None
runs=[r for r in api(R+'/actions/runs?branch=main&event=push&per_page=40').get('workflow_runs',[]) if r['conclusion']=='success' or r['status']!='completed']
def one(r):
    j={x['name']:x for x in api(f"{R}/actions/runs/{r['id']}/jobs?per_page=60").get('jobs',[])}; return r,j
rows=[]
with cf.ThreadPoolExecutor(6) as ex:
    for r,j in ex.map(one,runs):
        b,d=j.get('build'),j.get('deploy')
        if not b or not d or d['conclusion']!='success': print(r['head_sha'][:8],r['status'],{k:(v['status'],v['conclusion']) for k,v in j.items() if v['conclusion']!='skipped'}); continue
        s=lambda a,z:(P(z)-P(a)).total_seconds()
        x=dict(sha=r['head_sha'][:8],at=(P(r['created_at'])+D.timedelta(hours=9)).strftime('%d %H:%M'),wait_run=s(r['created_at'],b['created_at']),wait_build=s(b['created_at'],b['started_at']),build=s(b['started_at'],b['completed_at']),wait_dep=s(b['completed_at'],d['started_at']),dep=s(d['started_at'],d['completed_at']),total=s(r['created_at'],d['completed_at'])); rows.append(x)
        print(x['at'],x['sha'],'列待ち%d 台待ち%d build%d 台待ち%d deploy%d 合計%d'%(x['wait_run'],x['wait_build'],x['build'],x['wait_dep'],x['dep'],x['total']))
for k in ('wait_run','wait_build','build','wait_dep','dep','total'): v=sorted(x[k] for x in rows); print(k,'中央',v[len(v)//2],'9割',v[int(len(v)*.9)],'最大',v[-1])
json.dump(rows,open('/tmp/publish-wait.json','w'))
