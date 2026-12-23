# 書いた技を、なかまのファイルの同じ名前の技と入れかえる。使い方: python3 put.py <なかまの.js> <書いた.js> … 同じ名前の技を、頭の説明の行ごと入れかえる
import re,sys
p=sys.argv[1];L=open(p).read().split('\n');K=re.compile(r'^ {2,4}([^\s:/]+): [{(]')
def blocks(L):
    st=[i for i in range(len(L)-1) if re.match(r'^ {2,4}// ',L[i]) and K.match(L[i+1])];end=next(i for i in range(len(L)) if L[i].startswith('  };') and i>st[-1]);st.append(end)
    return {K.match(L[a+1])[1]:(a,b) for a,b in zip(st,st[1:])}
for f in sys.argv[2:]:
    N=[x for x in open(f).read().rstrip('\n').split('\n')]
    N2=N+['  };'];B=blocks(N2)
    for k,(a,b) in B.items():
        O=blocks(L);t=N2[a:b]
        if k in O: x,y=O[k];L[x:y]=t;print('入れかえ',k)
        else: e=max(v[1] for v in O.values());L[e:e]=t;print('足した',k)
open(p,'w').write('\n'.join(L))
