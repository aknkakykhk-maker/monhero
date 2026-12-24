# 曲の全体を約12秒おきに測り、声の割合が高い所の秒を出す。 python scan.py <曲> …
import sys;ks=sys.argv[1:];sys.argv=['x']
exec(open('feat.py').read().split('for k in dict')[0])
for k in ks:
    x=load(k);d=x.shape[1]/SR;r=[]
    t=1.
    while t+L/SR<d:r.append((int(t),round(voc(x[:,int(t*SR):][:,:L]),2)));t+=12
    print(k,'最大',max(v for _,v in r),'0.2以上の秒',[q for q in r if q[1]>=.2],[v for _,v in r],flush=True)
