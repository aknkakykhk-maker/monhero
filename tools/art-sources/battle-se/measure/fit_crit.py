# 作り込んだ技の、会心・とどめ(モッチ砲以外)の時に当たりを下げる量を決める → ../moves-crit.json(その後 moves-assign.py を回す)
#   割れない所(山 0.97 まで)で、なるべく下げない。会心の音は1発目に付くので、後の大きい当たりまで下げると会心のほうが小さく聞こえる
import sys,os,json;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import all_techs as A,numpy as np
D=json.load(open(A.TP));H=os.path.dirname(A.TP)+'/';MV=json.load(open(H+'moves-marks.json'));G=lambda v:10**(v/20);M=G(D['master'])/.794;L={}
def snd(s):
    k=s.replace('{n}','1');return L.setdefault(k,A.ld(A.F[k]))
out={}
for k in MV:
    if k=='_':continue
    n=k if k in A.T else k.split('/')[1];e=A.T[n]
    if not any(a[1].startswith('v-') for a in e['go']+e['land']):continue
    pk={c:0 for c in(0,-1,-2,-3,-4)}
    for sp in(1,2):
        x,I,_,an=A.render({'go':e['go'],'land':[]},sp);y=A.render({'go':[],'land':e['land']},sp)[0] if e['go'] else A.render(e,sp)[0]-x
        if e['go']:y=A.render(e,sp)[0]-x
        cr=np.zeros(len(x))
        for a,s,o,d in D['crit']:
            z=snd(s)*G(d)*.794;q=max(0,int((an[a]+o)*44.1));z=z[:len(x)-q];cr[q:q+len(z)]+=z
        for c in pk:pk[c]=max(pk[c],np.abs((x+y*G(c)+cr)*M).max())
    out[k]=next((c for c in pk if pk[c]<=.97),-5)
json.dump(out,open(H+'moves-crit.json','w'),ensure_ascii=False,indent=0);print('技',len(out),{c:sum(v==c for v in out.values()) for c in(0,-1,-2,-3,-4,-5)})
