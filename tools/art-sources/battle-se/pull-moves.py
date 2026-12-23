# 絵の側の技のファイル(monster-hero/data/bout-moves/*.js)から、瞬間(marks)・続けて当たる所・止めの長さを読んで moves-marks.json を作る
#   python3 pull-moves.py <枝 か コミット> … (例: origin/claude/monsuc-boutfx-20261223)。何本渡してもよい。同じ技は後ろが勝つ。枝の後ろに :ham,ghost と書くと、その種類のファイルだけ読む
#   絵の時刻 m を、×1 の時の本当の ms に直す: 当たりより後は m + 止め×0.9(56-monsuc-boutfx-show.jsx の inv と同じ)。止めが書いていない技は、強さで決まる70〜125の真ん中 90 とみなす
print("★ 前の道具。計算で作る行を読み落とすので、pull-real.js を使う")
import subprocess,re,json,sys,os
RES={'mid':'half','last':'final','hit':'hit0','multi':'multi0'}   # 表の言葉と重なる瞬間の名前は、絵の側でこう直してもらう
H=os.path.dirname(os.path.abspath(__file__))+'/';P=H+'moves-marks.json';O=json.load(open(P)) if os.path.exists(P) else {};git=lambda *a:subprocess.run(['git',*a],capture_output=True,text=True,check=True,cwd=H+'../../..').stdout
O={k:v for k,v in O.items() if v and k!='_'};new=[];chg=[]
for a in sys.argv[1:]:
    r,_,only=a.partition(':');only=only.split(',') if only else None
    for f in git('ls-tree','-r','--name-only',r,'monster-hero/data/bout-moves').split():
        if only and os.path.basename(f)[:-3] not in only:continue
        s=git('show',f'{r}:{f}');sp=os.path.basename(f)[:-3];cm=''
        for l in s.split('\n'):
            c=re.match(r' +// (.+)',l);m=re.match(r" +(?=(?:\"([^\"]+)\"|'([^']+)'|([^'\":(){}\s]+)): \{ (?:[^{}]|\{[^{}]*\})*?\blen: )",l);m=m and [0,m[1] or m[2] or m[3]]
            if c and not m:cm=c[1] if ': ' in c[1] else cm;continue
            if not m:continue
            h=l.split(" k: '")[0];N=lambda k,d:float(x[1]) if(x:=re.search(rf'\b{k}: (-?[\d.]+)',h)) else d;mk=re.search(r'marks: \{([^}]*)\}',h);st=N('stop',90);iv=lambda v:round(v if v<=0 else v+st*.9)
            mu=re.search(r'\bm: \[([^\]]*)\]',h);e={'sp':sp,'what':cm,'len':N('len',1050),'stop':st,'multi':[iv(float(v)) for v in mu[1].split(',')] if mu else [0],'marks':{RES.get(a,a):[iv(float(v)) for v in b[1:-1].split(',')] if b[0]=='[' else iv(float(b)) for a,b in re.findall(r"(\w+): (\[[^\]]*\]|-?[\d.]+)",mk[1])} if mk else {}};n=f'{sp}/{m[1]}'
            if n not in O:new.append(n)
            elif O[n]!=e:chg.append(n)
            O[n]=e;cm=''
SK={}
for a in sys.argv[1:]:   # 共通の「空から放つ」作り(MSX_KIT.sky)で書いた技: 行に len が無いので、common.js の瞬間を使う
    r,_,only=a.partition(':');only=only.split(',') if only else None
    for f in git('ls-tree','-r','--name-only',r,'monster-hero/data/bout-moves').split():
        sp=os.path.basename(f)[:-3]
        if sp=='common' or only and sp not in only:continue
        for t,o in re.findall(r"(?m)^ +([^\s':\"(){}]+): \(\(\) => \{ const \w+ = MSX_KIT\.sky\(\{ (.*)",git('show',f'{r}:{f}')):
            c=git('show',f'{r}:monster-hero/data/bout-moves/common.js');l=next(x for x in c.split('\n') if "show: 'sky', marks:" in x);st=float(re.search(r'stop: (\d+)',l)[1]);iv=lambda v:round(v if v<=0 else v+st*.9);fo=re.search(r"form: '(\w+)'",o);fo=fo[1] if fo else 'dive'
            m=re.search(r"m: F === 'rain' \? \[([^\]]*)\] : \[([^\]]*)\]",l)[1 if fo=='rain' else 2];mk=re.search(r'marks: \{([^}]*)\}',l)[1]
            O[f'{sp}/{t}']={'sp':sp,'what':f'空から放つ({fo})','len':2300,'stop':st,'multi':[iv(float(v)) for v in m.split(',')],'marks':{RES.get(k,k):iv(float(v)) for k,v in re.findall(r'(\w+): (-?[\d.]+)',mk)}};SK[f'{sp}/{t}']=fo
print('空から放つ技',SK)
O={'_':'pull-moves.py が作る。当たりを 0 とした、×1 の時の本当の ms(止めを入れた後)',**O};json.dump(O,open(P,'w'),ensure_ascii=False,indent=1);print('技',len(O)-1,'/ 増えた',new,'/ 変わった',chg)
