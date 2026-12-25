# fill.sh <札> <話> <技> [大きさ] : 1コマに塗る広さ(画面何枚分か)を絵ごとに
S=__S__; cd /home/user/monhero; python3 $S/mkfill.py; timeout 110 node tools/mode/_fill.js --out $S/st/f-$1 --eps $2 --tech "$3" --judge bad --team Mocchi,Tiger,Suezo --steps --size ${4:-844x390} 2>&1 | tail -1; rm -f tools/mode/_fill.js
python3 - $1 <<'P'
import json,sys
j=json.load(open(f'__S__/st/f-{sys.argv[1]}/fill.json'));F=[f for f in j['F'] if -1100<f['t']-j['hit']<1900];n=len(F)
T=[(f['t']-j['hit'],sum(v[0] for v in f['k'].values()),sum(v[1] for v in f['k'].values())) for f in F]
print(sys.argv[1],'コマ',n,'平均 %.2f枚 三角%.0f'%(sum(t[1] for t in T)/n,sum(t[2] for t in T)/n),'最大 %.2f枚 @%d'%max((t[1],t[0]) for t in T))
A={}
for f in F:
    for k,v in f['k'].items():
        a=A.setdefault(k,[0,0,0]);a[0]+=v[0]/n;a[1]+=v[1]/n;a[2]=max(a[2],v[0])
for k,v in sorted(A.items(),key=lambda x:-x[1][0])[:16]:print('  %-14s 平均%.2f 最大%.2f 三角%.0f'%(k,v[0],v[2],v[1]))
P
