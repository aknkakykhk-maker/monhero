"""港の案の再計算（Python 3、追加パッケージ不要）。各列は材料どうし独立の抽選。"""
from math import prod

def lap(n):
    # 朝4時からn周目。手下、ボス、かけらの順に各戦の期待値
    m = [1 + min(25, (n-1)*4+i)*.02 for i in range(4)]
    return [[v/2 for v in m[:3]], [m[3]], [2*v for v in m[:3]]+[8*m[3]]]

def route(counts):
    bag = {k: [] for k in '草音弦羽石皮鼓片'}
    miss = {15:1, 20:1}
    for e,count in enumerate(counts,11):
        if e%2: n=0
        a,b = ('草音' if e<=13 else '弦羽' if e<=16 else '石皮' if e<=19 else '石鼓')
        bag[a].append(2)
        bag[b].append(1)
        bag['片'].append(15) # 12/18の平均。10話で最低120、目安25周を含め最低470
        for _ in range(count):
            n+=1
            x,y,z=lap(n)
            bag[a]+=x
            bag[b]+=y
            bag['片']+=z
            if e in miss: miss[e]*=1-.005*y[0]
        print(e, *(round(sum(bag[k]),2) for k in bag))
    print('抽選',*(f'{1-p:.4%}' for p in [*miss.values(),prod(miss.values())]))
    return bag

def add(dist, values):
    for value in values:
        n=int(value)
        p=value-n
        dist=[0]*n+[a*(1-p)+b*p for a,b in zip(dist+[0],[0]+dist)]
    return dist

def goal(bag, key, cost, sub=None):
    main=add([1],bag[key])
    side=add([1],bag[sub]) if sub else [1]
    extra=0
    small=0
    crossed=None
    quantiles=[]
    for n in range(101):
        chance=sum(main[cost:])*sum(side[60:] if sub else side)
        if sum(bag[key])+extra>=cost-1e-8 and (not sub or small+sum(bag[sub])>=60) and crossed is None:
            crossed=n
        while len(quantiles)<3 and chance>=[.1,.5,.9][len(quantiles)]:
            quantiles.append(n)
        if len(quantiles)==3 and crossed is not None: break
        x,y,_=lap(n%5+1)
        main=add(main,y)
        if sub: side=add(side,x)
        small+=sum(x)
        extra+=sum(y)
    assert len(quantiles)==3 and crossed is not None
    print(key,cost,'平均量到達',crossed,'10/50/90%',quantiles)
    return quantiles

if __name__=='__main__':
    for n in range(1,9):
        print(n,*(round(sum(v),2) for v in lap(n)))
    normal=route([2,3]*5)
    assert [round(sum(v),2) for v in normal.values()]==[18.03,11.3,20.52,13,25.70,11.3,4.9,571]
    for k in '音羽皮鼓': goal(normal,k,30)
    spear=goal(normal,'羽',80,'弦')
    axe=goal(normal,'鼓',80,'石')
    assert spear==[52,55,59] and axe==[59,62,65]
    route([1,2,1,1,1,2,1,1,1,2])
