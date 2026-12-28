import re,glob,collections
c=collections.Counter()
for f in glob.glob('/home/user/monhero/monster-hero/src/parts/*.jsx'):
    for l in open(f):
        m=re.match(r'(?:const|let|function|class) +([A-Za-z_$][\w$]*)',l)
        if m:c[m.group(1)]+=1
print('2重の名前:',[k for k,v in c.items() if v>1])
