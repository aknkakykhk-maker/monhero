# 「しん」とする瞬間(hush)に、どれだけ音が残るか。hush の 60ms 後から次の瞬間の 20ms 前までの大きさを、当たりと比べる(dB)。-20 より上が要注意
import sys;sys.argv,A=[sys.argv[0]],sys.argv[1:]
from compose_check import *
for n in K.T:
    m=MV[n]
    if 'hush' not in m['marks'] or (A and n.split('/')[0] not in A):continue
    q=times(n);go,land=K.rows(n,m);x=mix(cues(go,q,0)+cues(land,q,0))[0];a=q['hush'];nx=min([v for k,vs in q.items() if k not in("down",) for v in(vs if isinstance(vs,list) else [vs]) if v>a+5]+[q["hit"]+v for v in m["multi"] if q["hit"]+v>a+5]);s=x[int((a+60)*44.1):int((nx-20)*44.1)]
    if len(s)>2205:print(n,round(rms(s)-rms(x[int(q['hit']*44.1):]),1),'間',round(nx-a),[r[:2] for r in go+land if False])
