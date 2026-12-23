# 音の途切れを、出来上がりの波から探す。WORK=… python3 measure/gaps.py [最短の技の長さ ms] [途切れ ms] → 静かな所(-48dB 未満)が続く時間と、その間にある絵の瞬間(hush・still など、わざと静かな所は [静] と出す)
import sys,re;sys.argv,A=[sys.argv[0]],sys.argv[1:]
from compose_check import *
MINL,GAP=(int(A[0]) if A else 3000),(int(A[1]) if len(A)>1 else 280)
def g(n):
    m=MV[n];q=times(n);go,land=K.rows(n,m);x=mix(cues(go,q,D['master'])+cues(land,q,D['master']))[0];h=q['hit'];pts=sorted([(v,a) for a,vs in q.items() if a not in('hit','multi','down','blast') and not a.endswith('End') for v in(vs if isinstance(vs,list) else [vs])]+[(h+v,'当') for v in m['multi']])
    if m['len']-pts[0][0]+h<MINL:return
    k=441;e=20*np.log10(np.sqrt((x[:len(x)//k*k].reshape(-1,k)**2).mean(1))+1e-9)<-48;end=pts[-1][0];o=[];i=0
    while i<len(e):
        j=i
        while j<len(e) and e[j]:j+=1
        if (j-i)*10>=GAP and i*10<end and i*10>=pts[0][0]-10:
            pre=[a for v,a in pts if v<=i*10+30][-1:];o.append(f"{int(i*10-h)}〜{int(min(j*10,end)-h)}"+('[静]' if any(re.match('hush|still|hold|quiet|calm|nothing|mute|stop|half',a) for v,a in pts if i*10-150<=v<=j*10+30) else '')+' 前='+''.join(pre)+' 中='+','.join(a for v,a in pts if i*10+30<v<j*10-20))
        i=max(j,i+1)
    return n,round(end-pts[0][0]),o
if __name__=='__main__':
    with ProcessPoolExecutor(4) as ex:
        for r in ex.map(g,list(K.T),chunksize=4):
            if r and (r[2] or MINL>=3000):print(*r)
