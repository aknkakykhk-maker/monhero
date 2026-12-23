# 作り込んだ技の強さ・割れ・一定の高さの音・音の無い瞬間。WORK=… python3 measure/moves_check.py [種類/技 …]
import sys,json;sys.path.insert(0,'measure')   # battle-se のフォルダで動かす
import os;import all_techs as A,numpy as np;from steady import steady
MV=json.load(open('moves-marks.json'))
for n0 in (sys.argv[1:] or [k for k in MV if k!='_']):
    n=n0 if n0 in A.T else n0.split('/')[1];r=A.m(n);x,I,_,_=A.render(A.T[n]);x=x[:np.nonzero(np.abs(x)>1e-3)[0][-1]]
    lost=[a for a in MV[n0]['marks'] if not a.endswith('End') and a not in {q[0] for q in A.T[n]['go']+A.T[n]['land']}]
    print(n,'当%.1f 山%.2f(×2 %.2f) 一定%.0f 小スピ%.1f'%(r[0],r[1],A.m(n,2)[1],steady(x),r[2]),'音の無い瞬間',lost)
