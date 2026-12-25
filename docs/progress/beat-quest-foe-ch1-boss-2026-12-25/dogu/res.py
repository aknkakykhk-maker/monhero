import re
p='/home/user/monhero/monster-hero/src/parts/39-beat-quest-bout.jsx';s=open(p).read()
def f(m):
    a,b=m[1],m[2]
    if 'BEAT_QUEST_BOUT_MATES.list =' in a: return a.split('\n')[0]+'\n'+b
    k=", seats: ally ? [] : [front, ...(every ? up.filter((i) => i !== front).slice(0, 2) : [])] };";assert k in a
    assert b.rstrip().endswith(' };');return b.rstrip()[:-3]+k+'\n'
s=re.sub(r'<<<<<<<[^\n]*\n(.*?)=======\n(.*?)>>>>>>>[^\n]*\n',f,s,flags=re.S);print('<<<<' in s);open(p,'w').write(s)
