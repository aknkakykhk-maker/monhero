import json,glob,os,sys
sys.argv=['x'];exec(open('/tmp/claude-0/s/714829606722/scratchpad/se/meas.py').read().split("if __name__")[0])
from concurrent.futures import ThreadPoolExecutor
S='/tmp/claude-0/s/714829606722/scratchpad/se/';out={}
def one(a):
    k,p=a
    try:
        m=met(p);return k,{q:(float(v) if not isinstance(v,(list,int)) else v) for q,v in m.items()}
    except Exception as e:return k,{'err':str(e)[:80]}
L_=[]
for d,g in(('new',S+'kit/*.mp3'),('new',S+'ex32/*.mp3'),('new',S+'boss32/*.mp3')):L_+=[(d+':'+os.path.basename(p)[3:-4],p[len(S):]) for p in glob.glob(g)]
L_+=[('now:'+os.path.basename(p)[3:-4],p) for p in glob.glob('/home/user/monhero/monster-hero/audio/se-*.mp3') if not os.path.basename(p).startswith(('se-cb-','se-rt-','se-xmas','se-flower'))]
with ThreadPoolExecutor(3) as ex:
    for k,m in ex.map(one,L_):out[k]=m
json.dump(out,open(S+'audit.json','w'),default=lambda o:float(o));print(len(out),[k for k,v in out.items() if 'err' in v][:5])
