# peak2.py <記録> 命令... : chromium の種類ごとの PSS(MB)を0.5秒ごとに。合計の山の時の内訳を出す
import sys,subprocess,os,time,re
log,cmd=sys.argv[1],sys.argv[2:]
p=subprocess.Popen(cmd,stdout=open(log,'w'),stderr=subprocess.STDOUT)
def kids():
    par={}
    for d in os.listdir('/proc'):
        if d.isdigit():
            try: par.setdefault(int(open(f'/proc/{d}/stat').read().rsplit(')',1)[1].split()[1]),[]).append(int(d))
            except: pass
    o=[];st=[p.pid]
    while st:
        for k in par.get(st.pop(),[]): o.append(k);st.append(k)
    return o
best=(0,{},0);t0=time.time();ser=[]
while p.poll() is None:
    r={}
    for k in kids():
        try:
            c=open(f'/proc/{k}/cmdline').read()
            if 'chrom' not in c: continue
            m=re.search(r'--type=([\w-]+)',c);ty=m.group(1) if m else 'browser'
            if ty=='utility': ty='util'
            v=dict(re.findall(r'^(Pss|Pss_Anon|Pss_Shmem):\s+(\d+)',open(f'/proc/{k}/smaps_rollup').read(),re.M))
            r[ty]=r.get(ty,0)+int(v.get('Pss',0))//1024
            r[ty+'_anon']=r.get(ty+'_anon',0)+int(v.get('Pss_Anon',0))//1024
        except Exception: pass
    s=sum(v for k,v in r.items() if not k.endswith('_anon'));t=time.time()-t0;ser.append((round(t),s))
    if s>best[0]: best=(s,r,t)
    time.sleep(.5)
print('PEAK_MB',best[0],'t=%.0f'%best[2],best[1]);print('10秒ごと',[s for i,(t,s) in enumerate(ser) if i%20==0])
import json;z=[s for t,s in ser if t>15];z.sort();print('MED',z[len(z)//2] if z else 0);json.dump(ser,open(log+'.ser','w'))
