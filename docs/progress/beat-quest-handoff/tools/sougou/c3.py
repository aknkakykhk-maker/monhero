exec(open('/tmp/claude-0/s/522633182774/scratchpad/m2/tot.py').read())
Z={2:(1.42,1,0,0),9:(1.08,1,0,0),10:(1,1,478,0),11:(1.39,1,0,100),16:(1.32,1,630,0),17:(1.04,1,0,0),18:(1.23,1.1,340,0),19:(1.5,1,270,92)}
old={n:parts(s[str(n)]['hp'],s[str(n)]['df'],s[str(n)]['atk'],s[str(n)]['spd'],v[str(n)]['sum'],NA[n],True)*k for n in range(1,21)}
new={}
for n in range(1,21):
    a,l,d,sp=Z.get(n,(1,1,0,0));q=s[str(n)]
    new[n]=parts(q['hp']*l,max(q['df'],d),q['atk']*a,max(q['spd'],sp),v[str(n)]['sum']*a,NA[n])*k
json.dump({str(n):dict(old=old[n],new=new[n],line=L[n],name=s[str(n)]['name']) for n in new},open(P+'c3.json','w'))
print(' '.join(f"{n}:{old[n]:.0f}→{new[n]:.0f}({L[n]:.0f})" for n in new))
