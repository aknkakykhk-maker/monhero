# 更新履歴を項目ごとに3者で合わせる: cl3.py <ours> <theirs>。作業中のファイルへ書く
import subprocess,re,sys
F='monster-hero/data/changelog.js'
def show(r):return subprocess.run(['git','show',f'{r}:{F}'],capture_output=True,text=True,check=True).stdout
def parse(t):
    i=t.index('const CHANGELOG = [\n')+len('const CHANGELOG = [\n');j=t.index('\n];',i)+1
    body=t[i:j];parts=re.findall(r'  \{.*?\n  \},?\n|(?:(?!  \{).)*?\n',body,re.S)
    assert ''.join(parts)==body,'分け方が合わない'
    return t[:i],parts,t[j:]
o,th=sys.argv[1:3];b=subprocess.run(['git','merge-base',o,th],capture_output=True,text=True,check=True).stdout.strip()
hb,B,tb=parse(show(b));ho,O,to=parse(show(o));ht,T,tt=parse(show(th))
assert ht==hb and tt==tb,'項目の外が変わっている'
sb,so,st=set(B),set(O),set(T)
rem=[x for x in B if x not in st];add=[x for x in T if x not in sb]
for x in rem:
    if x not in so:print('もう無い:',x[:90].replace('\n',' '))
R=[x for x in O if x not in rem]
new=[x for x in add if x not in so]
d=lambda x:(re.search(r'date: *["\']([^"\']+)',x) or [0,''])[1]
for x in new:
    k=0
    while k<len(R) and (d(R[k])>d(x) or (d(R[k])=='' )):k+=1
    R.insert(k,x)
open(F,'w').write(ho+''.join(R)+to)
print(f'足した {len(new)}・消した/替えた {len(rem)}');[print('  +',d(x),re.search(r'title: *(.{0,40})',x)[1]) for x in new];[print('  -',d(x)) for x in rem]
