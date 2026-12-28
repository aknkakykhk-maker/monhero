import json,subprocess,sys
def g(r,f): return json.loads(subprocess.run(['git','show',f'{r}:{f}'],capture_output=True).stdout)
def walk(a,b,p=''):
    out=[]
    if isinstance(a,dict) and isinstance(b,dict):
        for k in list(dict.fromkeys(list(a)+list(b))):
            if k not in a: out.append(('+',p+'/'+k,json.dumps(b[k],ensure_ascii=False)[:160]))
            elif k not in b: out.append(('-',p+'/'+k,''))
            else: out+=walk(a[k],b[k],p+'/'+k)
    elif isinstance(a,list) and isinstance(b,list):
        if a!=b:
            sa=[json.dumps(x,sort_keys=True,ensure_ascii=False) for x in a]; sb=[json.dumps(x,sort_keys=True,ensure_ascii=False) for x in b]
            gone=[x for x in sa if x not in sb]; new=[x for x in sb if x not in sa]
            out.append(('~',p,f'消えた{len(gone)} {gone[:2]} 足した{len(new)} {[n[:110] for n in new[:4]]}'))
    elif a!=b: out.append(('~',p,f'{str(a)[:80]} -> {str(b)[:80]}'))
    return out
for f in sys.argv[3:]:
    w=walk(g(sys.argv[1],f),g(sys.argv[2],f)); print('==',f,len(w))
    for x in w[:26]: print('  ',x[0],x[1],x[2][:260])
