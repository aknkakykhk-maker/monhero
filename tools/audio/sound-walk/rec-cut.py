import json,numpy as np,subprocess,sys
SR=44100
def ev(n):
    o=[]
    for l in open(n+'.jsonl'): o+=json.loads(l)['ev']
    return sorted(o,key=lambda e:e['t'])
W={}
for n in ('b100','a100','b30','a30'):
    e=ev(n);x=np.fromfile(n+'.f32',np.float32).reshape(-1,2)
    cap=[q for q in e if q['k']=='cap'][0]['t'];c=[q for q in e if q['k']=='buf' and 'cannon-charge-m1' in str(q['n'])][0]['t']
    # 記録と時刻のずれを、最初の大きい音で合わせる
    f=[q for q in e if q['k']=='buf' and 'fight-hit' in str(q['n'])][0]['t'];thr=np.abs(x).max()*.0+1e-4
    s=int((c-cap)/1000*SR);seg=x[s-int(7*SR):s+int(7*SR)];W[n]=seg
    pk=np.abs(seg).max();print(n,'切り出し',seg.shape[0]/SR,'秒 山%.3f'%pk,'割れた点',int((np.abs(seg)>=1).sum()),'全体の大きさ %.1fdB'%(20*np.log10(np.sqrt((seg**2).mean()))))
d=lambda a,b:20*np.log10(np.sqrt((W[a]**2).mean())/np.sqrt((W[b]**2).mean()))
print('100: 後-前 %.1fdB'%d('a100','b100'),' 30: 後-前 %.1fdB'%d('a30','b30'))
gap=np.zeros((SR,2),np.float32)
def out(n,parts):
    y=np.clip(np.concatenate(parts),-1,1).astype(np.float32);subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-b:a','192k',n],input=y.tobytes(),check=True)
out('会心の割れ_音量100_前のあとに後.mp3',[W['b100'],gap,W['a100']])
g=.9/np.abs(W['b30']).max();out('会心の割れ_音量30_前のあとに後_聞きやすく同じだけ大きくした.mp3',[W['b30']*g,gap,W['a30']*g]);print('30の倍率 %.1fdB'%(20*np.log10(g)))
