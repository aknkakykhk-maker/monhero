# 録った音の大きさを0.5秒ごとに出す。 python3 lv.py <名前.json> …
import json,sys,numpy as np,subprocess
def pcm(f,r):
    x=np.fromfile(f,np.int16).reshape(-1,2)/32768
    if r!=48000:
        x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','s16le','-ar',str(int(r)),'-ac','2','-i',f,'-ar','48000','-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2)
    return x
def db(x): return round(20*np.log10(np.sqrt((x**2).mean())+1e-6)) if len(x) else None
if __name__=='__main__':
  for j in sys.argv[1:]:
    d=json.load(open(j));b=j[:-5];xs=[pcm(f'{b}.{k}.pcm',r) for k,(r,l) in enumerate(d['tap'])]
    print('##',b.split('/')[-1],'出口ごとの大きさ(dBFS, 0.5秒ごと)')
    for k,x in enumerate(xs):print(f'  口{k}:',' '.join(str(db(x[int(t*24000):int((t+1)*24000)])) for t in range(int(len(x)/24000))))
    print('  送り:',' '.join(f'{i}@{t/1000:.1f}' for i,t in d['marks']))
