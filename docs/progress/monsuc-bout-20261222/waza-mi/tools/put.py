# put.py <塊.js> [<頭に足す.js>] : 名前が同じ技は置きかえ、無ければ末尾へ
import sys,re
p='/home/user/monhero/monster-hero/data/bout-moves/%s.js'%(sys.argv[3] if len(sys.argv)>3 else 'kyubi');s=open(p).read();b=open(sys.argv[1]).read()
if len(sys.argv)>2 and sys.argv[2]!='-':
    h=open(sys.argv[2]).read().rstrip()+'\n'
    for l in h.split('\n'):
        m=re.match(r'(MSX_FX_TEX\.\w+|const \w+) = ',l)
        if not m:continue
        L=[x for x in s.split('\n') if x.startswith(m.group(1)+' = ')]
        s=s.replace(L[0],l) if L else s.replace('\nMSX_FX_MOVES.','\n'+l+'\n\nMSX_FX_MOVES.',1) if False else re.sub(r'\n+MSX_FX_MOVES\.(\w+) = \{',lambda g:'\n'+l+'\n\nMSX_FX_MOVES.'+g.group(1)+' = {',s,count=1)
R=re.compile(r"(?m)^(?:  //.*\n)+  (?:'[^'\n]+'|[^\s:'/{}]+): (?=\{|MSX_KIT|\(\(\))")
def split(t):
    I=[m.start() for m in R.finditer(t)]+[len(t)];return[(re.search(r"(?m)^  ((?:'[^'\n]+')|[^\s:'/{}]+): ",t[a:]).group(1),t[a:e]) for a,e in zip(I,I[1:])]
end=s.rindex('\n};')+1;st=s.index('MSX_FX_MOVES.',s.index('\nMSX_FX_MOVES.'));st=s.index('\n',st)+1;D=split(s[st:end]);O=[n for n,_ in D];D=dict(D)
for n,t in split(b):
    if n not in D:O.append(n)
    D[n]=t if t.endswith('\n') else t+'\n'
open(p,'w').write(s[:st]+''.join(D[n] for n in O)+s[end:]);print(len(O),O)
