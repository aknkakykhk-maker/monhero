import json,sys,re,os,subprocess
sys.path.insert(0,'.');import size
src=open('/home/user/monhero/monster-hero/src/parts/79-xmas-special.jsx').read()
S=src.split('// xmas-special-score:start')[1].split('// xmas-special-score:end')[0]
SC={int(k):json.loads(v) for k,v in re.findall(r'"(\d+)": (\[\[.*\]\])',S)}
fx=src.split('const xmasSpecialFx = {')[1].split('\n};')[0]
book=json.load(open('/home/user/monhero/monster-hero/data/xmas-special-2026.json'))
seMap=dict(re.findall(r"'([^']+)':'(audio/se-flower[^']+)'",src))
FX={}
for m in re.finditer(r'\n  (\d+):\{([\s\S]*?)\n  \}',fx):
    FX[int(m[1])]={int(a):(b,float(c)) for a,b,c in re.findall(r"(\d+):\[(null|'[^']+'|xmasSpecialSe\['[^']+'\]),(-?\d+)\]",m[2])}
L=json.load(open('loud.json'))
J={'mua':'みゅあ','momosuke':'ももすけ','atsu':'あつ','kiki':'きき','kyuko':'きゅうこ','sorashido':'ソラシド','erubin':'えるびん','dra':'ドラ','issa-hakase':'イッサ博士','Golem':'ゴーレム','Suezo':'スエゾー','Metalner':'メタルナー','Iblis':'イブリース','Ark':'アーク','Illumine':'イルミネ','Dreamy':'ドリーミィ','Dino':'ディノ','Orihime':'オリヒメ','KenshiMocchi':'ケンシモッチー'}
B={'original_title':'タイトルテーマ','original_prep':'強化テーマ','original_home':'HOMEテーマ','original_battle':'バトルテーマ','senjou_no_shippuu':'戦場の疾風','melo_sparkling_pink_overture':'Sparkling Pink Overture','silence':'無音'}
def nm(k):
    if k.startswith('rabbit'):return 'うさぎ' if k.split(':')[1] in('halo','flowers') else 'みゅアーク('+k.split(':')[1]+')'
    return J.get(k,k)
def cue(n,i):
    c=['silence','none']
    for r in SC[n]:
        if r[0]<=i:c=r[1:]
    return c
def se(n,i):
    t=book[n-1][1][i][4];f,db=FX.get(n,{}).get(i,(None,0))
    if t in seMap:f=seMap[t]
    elif f and f.startswith('xmas'):f=seMap[re.search(r"\['([^']+)",f)[1]]
    if not f or f=='null':return None
    f=f.strip("'").split('/')[-1];return f,round(float(L[f]['I'])+db,1)
def dur(r):return .11*len(r[0])+.5
def table(n,D='s390'):
    rec=json.load(open(f'{D}/e{n}.json'));rows=book[n-1][1];out=[];t=0;pc=None;sc=None
    for r in rec:
        i=r['i'];R=rows[i]
        if R[2]!=sc:sc=R[2];out.append(f'■場所:{sc} 背景画像:{os.path.basename(r["bg"] or "")}')
        c=cue(n,i)
        if c!=pc:out.append(f'  ♪{int(t//60)}:{int(t%60):02d} ここから 曲={B[c[0]]} 環境音={c[1]}');pc=c
        s=se(n,i)
        if s:out.append(f'  ◆効果音 {s[0]}(出る大きさのめやす {s[1]} LUFS)')
        if r['cg'] or r['insert']:v='一枚絵:'+os.path.basename(r['cg'] or r['insert'])
        else:v=' '.join(f"{nm(size.who(f))}{round(size.scr(f)[3]-size.scr(f)[1])}px@{round((size.scr(f)[0]+size.scr(f)[2])/7.8)}%" for f in r['figs']) or '立ち絵なし'
        out.append(f"{i}|{R[1] or '地の文'}|{v}|{R[0]}");t+=dur(R)
    return '\n'.join(out)
def runs(n):
    rows=book[n-1][1];o=[];t=0;st=0;p=cue(n,0);a=0
    for i in range(len(rows)+1):
        c=cue(n,i) if i<len(rows) else None
        if c!=p:o.append((a,i-1,p[0],p[1],round(t-st)));p=c;st=t;a=i
        if i<len(rows):t+=dur(rows[i])
    return o,t
if __name__=='__main__':
    for n in map(int,sys.argv[1].split(',')):
        o,t=runs(n);mus=sum(x[4] for x in o if x[2]!='silence');dead=sum(x[4] for x in o if x[2]=='silence' and x[3]=='none')
        print(f'第{n}話 {t/60:.1f}分 曲{mus*100/t:.0f}% 環境音だけ{100-(mus+dead)*100/t:.0f}% 完全な無音{dead*100/t:.0f}%')
        for x in o:print('   ',f'{x[0]}-{x[1]} {B[x[2]]}/{x[3]} {x[4]}秒')
