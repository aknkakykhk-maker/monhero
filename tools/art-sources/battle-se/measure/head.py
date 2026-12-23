# 音の頭の遅れ: v-* の1本ずつ、鳴り出し(いちばん大きい所の -20dB)が頭から何 ms か。打撃・当たり(-hit)は 15ms 以内、ほかは 60ms 以内が目安。WORK=… python3 measure/head.py
import sys,os,numpy as np;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import all_techs as A,json,re
use=set(re.findall(r'v-[a-z0-9-]+(?:\{[mn]\})?',json.dumps(A.T)));N=[f for f in sorted(A.F) if f.startswith('v-') and any(re.fullmatch(re.sub(r'\\\{[mn]\\\}','[123]',re.escape(u)),f) for u in use)];o=[]
for n in N:
    x=np.abs(A.ld(A.F[n]));t=np.argmax(x>x.max()*.1)/44.1
    if t>(15 if '-hit' in n else 60):o.append((n,round(float(t))))
print('調べた音',len(N),'/ 遅い音',o)
