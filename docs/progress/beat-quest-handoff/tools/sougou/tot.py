import json,math
P='/tmp/claude-0/s/522633182774/scratchpad/m2/'
v=json.load(open(P+'v.json'))['v0'];s=json.load(open(P+'st2.json'))
NA={1:1,2:1,3:1,4:1,5:1,6:2,7:2,8:2,9:2,10:3,11:1,12:2,13:1,14:2,15:1,16:2,17:2,18:2,19:3,20:3}
def parts(hp,df,atk,spd,sm,na,cap=False):
    t=df if not cap else min(df,190)+max(0,df-190)*.22
    ae=min(atk,50)+max(0,atk-50)*.08; cut=300/(300+t*.9+ae*.45)
    return math.sqrt(hp/cut*sm*spd/60)*(1+.06*na)
R={n:parts(s[str(n)]['hp'],s[str(n)]['df'],s[str(n)]['atk'],s[str(n)]['spd'],v[str(n)]['sum'],NA[n]) for n in range(1,21)}
k=1000/R[20];R={n:x*k for n,x in R.items()}
p=math.log((300-R[1])/(1000-R[1]))/math.log(9/19)
L={n:R[1]+(1000-R[1])*((n-1)/19)**p for n in R}
