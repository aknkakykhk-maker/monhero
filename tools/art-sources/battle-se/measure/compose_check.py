# 組んだ技(compose.py)を、ゲームの部品 MonsucBoutSe と同じ決まりで鳴らして測る(前の all_techs.py・final.py・fit_crit.py・moves_check.py の代わり)
#   WORK=<作業用の置き場> python3 measure/compose_check.py [--fit] [種類 …]
#     --fit = 技ごとの大きさ(当たりの強さをそろえる)と、会心の時に下げる量を決めて compose-fit.json へ書く。そのあと compose.py をもう1度
#   出す物: 当たりの強さのばらつき・山(ふつう/×2/会心/とどめ。1.0 以下が合格)・同時に鳴る数(12まで)・一発目の出遅れ・何も鳴らない瞬間・子ごとに読む量
import sys,os,json,re,subprocess,numpy as np
from concurrent.futures import ProcessPoolExecutor
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';W=os.environ['WORK']+'/';SR=44100;sys.path.insert(0,H)
import compose as K
D=json.load(open(H+'monsuc-table.json'));MV=json.load(open(H+'moves-marks.json'));FM=json.load(open(H+'families.json'));G=lambda v:10**(v/20);C={};MAXV=12
def path(n):a,_,b=n.partition(':');return W+'kit/bt2/'+(b if a=='bt2' else f'{a}-{b}')+'.mp3' if b else H+f'monsuc/{n}.mp3'
def ld(n):
    if n not in C:C[n]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',path(n),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
    return C[n]
def key(n):return n if len(FM[n.split('/')[1]])>1 else n.split('/')[1]
def cues(rows,q,db,quiet=True):   # → [(時刻ms, 音, dB, 高さ, 止める時刻)]
    z=q.get('hush');z=z[0] if isinstance(z,list) else z;U=lambda t,e,at:(z,90) if quiet and z is not None and at!='hush' and t<z-120 and (e is None or e>z) else None if e is None else(e,30)   # 「しん」の瞬間に、前から鳴っている音を消す(部品の quiet と同じ)
    out=[];hit=q['hit'];M=[hit+v for v in q['multi']]
    for r in rows:
        k,n,off,d=r[:4];rate=r[4] if len(r)>4 else 1;st=r[5] if len(r)>5 else 1;at,_,pick=k.partition('#')
        t=M if at=='multi' else M[:-1] if at=='mid' else M[-1:] if at=='last' else q.get(at);t=[] if t is None else t if isinstance(t,list) else [t]
        if pick:a,s,b=pick.partition('-');a=int(a);b=(int(b) if b else 99) if s else a;t=t[a:b+1]
        for i,x in enumerate(t):
            s=n.replace('{m}',str(i%3+1)).replace('{n}',str(i%2+1));out.append((x+off,s,db+d,max(.4,min(2.5,rate*st**i)),U(x+off,q.get(at+'End') if not pick else None,at)))
    return out
def times(n,sp=1):
    m=MV[n];z=0  # 技の始まりを 0 に。いちばん早い瞬間より 60ms 前から
    first=min([0]+[min(v) if isinstance(v,list) else v for v in m['marks'].values()]);hit=(100-first)/sp;f=lambda v:hit+v/sp
    q={a:[f(x) for x in v] if isinstance(v,list) else f(v) for a,v in m['marks'].items()};q.update(hit=hit,multi=[v/sp for v in m['multi']],down=hit+1080/sp,blast=hit+120/sp);return q
def mix(cs,L=6.5):
    x=np.zeros(int(L*SR));lv=[];mx=0
    for t,n,db,rate,until in sorted(cs,key=lambda c:c[0]):
        y=ld(n);y=np.interp(np.arange(int(len(y)/rate))*rate,np.arange(len(y)),y) if rate!=1 else y;a=int(max(0,t)*SR/1000);y=y*G(max(-24,min(6,db)))
        if until is not None and until[0]>t:F=int(until[1]*SR/1000);k=int((until[0]-t)*SR/1000);y=y[:k+F].copy();r=min(F,len(y));y[-r:]*=np.linspace(1,0,r) if len(y)>k else 1
        lv=[v for v in lv if v[1]>a]
        if len(lv)>=MAXV:lv.sort(key=lambda v:v[1]);o=lv.pop(0);x[a:o[1]]-=o[2][a-o[0]:][:len(x)-a]
        y=y[:len(x)-a];x[a:a+len(y)]+=y;lv.append((a,a+len(y),y));mx=max(mx,len(lv))
    return x,mx
rms=lambda s:20*np.log10(np.sqrt((s[:len(s)//2205*2205].reshape(-1,2205)**2).mean(1)).max()+1e-9)
def one(n):
    go,land=K.rows(n,MV[n]);B=D['master'];q=times(n);r={}
    x,mx=mix(cues(go,q,B)+cues(land,q,B));I=int(q['hit']*SR/1000);r['hit']=rms(x[I:]);r['go']=rms(x[:I]) if I>4410 else -99;r['v']=mx
    r['on']=float(np.argmax(np.abs(x[I:])>.12*np.abs(x[I:I+13230]).max())/SR*1000)
    pk={}
    for sp in(1,2):
        qq=times(n,sp);g=mix(cues(go,qq,B))[0];l=mix(cues(land,qq,B))[0];c=mix(cues(D['crit'],qq,B))[0];f=mix(cues(D['fin']['any'],qq,B,False)+cues(D['fin']['down']['rock'],qq,B,False))[0]
        pk[sp]=(g,l,c,f)
    r['pk']={(sp,a):float(np.abs(g*a+l*a).max()) for sp,(g,l,c,f) in pk.items() for a in(1,)}
    r['fit']=(pk,);used={re.split('#',c[0])[0] for c in go+land};r['mute']=[a for a in MV[n]['marks'] if not a.endswith('End') and a not in used and not re.match('hush|still|hold|total|peak|hit0|half|final',a) and (lambda t:min([abs(t-v) for v in MV[n]['multi']]+[999])>60)(MV[n]['marks'][a] if not isinstance(MV[n]['marks'][a],list) else MV[n]['marks'][a][0])]
    return n,r
TARGET=float(os.environ.get('HIT_DB','-14'))
def work(n):
    n,r=one(n);pk=r.pop('fit')[0];r['t']=TARGET+(1 if 'x-' in K.T[n] else 0);a=max(-8,min(6,r['t']-r['hit']))   # 専用の音がある大技は 1dB 大きく
    top=max(np.abs(g+l).max() for g,l,_,_ in pk.values())
    a=min(a,20*np.log10(.95/top));a=round(float(a),1);crit=-6;FN=lambda k,d:max(np.abs((g+l*G(d))*k+f).max() for g,l,_,f in pk.values());fd=D['finLandDb']
    while FN(G(a),fd)>.99 and fd>-20:fd-=1   # とどめの時に当たりを下げる量(とどめの音が重なって割れない所まで)
    a0=a
    while FN(G(a),fd)>1 and a>a0-2.5:a=round(a-.1,1)   # それでも割れる時だけ、技の全体を少し下げる
    k=G(a)
    for c in(0,-1,-2,-3,-4,-5):
        if max(np.abs((g+l*G(c))*k+cr).max() for g,l,cr,_ in pk.values())<=.98:crit=c;break
    fin=FN(k,fd);r['fd']=fd;r.update(a=a,crit=crit,top=float(top*k),fin=float(fin));return n,r
if __name__=='__main__':
    A=sys.argv[1:];fit='--fit' in A;sps=[a for a in A if not a.startswith('--')];names=[n for n in K.T if not sps or n.split('/')[0] in sps]
    with ProcessPoolExecutor(4) as ex:R=dict(ex.map(work,names,chunksize=4))
    if fit:
        p=H+'compose-fit.json';o=json.load(open(p)) if os.path.exists(p) else {};o.update({n:[r['a'],r['crit'],r['fd']] for n,r in R.items()});o={n:v for n,v in o.items() if n in K.T};json.dump(o,open(p,'w'),ensure_ascii=False,indent=0)
    h=np.array([r['hit']+r['a'] for r in R.values()]);print('技',len(R),'当たりの強さ 中央%.1f 幅%.1f〜%.1f'%(np.median(h),h.min(),h.max()),'直す量 %.1f〜%.1f'%(min(r['a'] for r in R.values()),max(r['a'] for r in R.values())))
    print('山 ふつう%.2f とどめ%.2f'%(max(r['top'] for r in R.values()),max(r['fin'] for r in R.values())),'とどめで超える',[(n,round(r['fin'],2)) for n,r in R.items() if r['fin']>1],'とどめで下げる',sorted({r['fd'] for r in R.values()}),'会心で下げる',{c:sum(r['crit']==c for r in R.values()) for c in range(0,-7,-1)})
    print('弱い',[(n,round(r['hit']+r['a'],1)) for n,r in R.items() if r['hit']+r['a']<r['t']-1.5]);print('溜めが当たりより大きい',[(n,round(r['go']-r['hit'],1)) for n,r in R.items() if r['go']>r['hit']-1.5]);print('出遅れ 20ms 超',[(n,round(r['on'])) for n,r in R.items() if r['on']>20])
    print('同時に鳴る数 最大',max(r['v'] for r in R.values()),'上限に届く',[n for n,r in R.items() if r['v']>=MAXV]);print('音の無い瞬間',[(n,r['mute']) for n,r in R.items() if r['mute']])
    def dur(s):return len(ld(s))/SR
    com={c[1] for k in('guard','evade','crit','big') for c in D[k]}|{c[1] for c in D['fin']['any']+D['fin']['down']['rock']+D['fin']['down']['soft']}|{'crowd-bed'}|{v[0].replace('{n}',x) for v in D['etc'].values() for x in'12'}
    sz=lambda S:(sum(os.path.getsize(path(s)) for s in S)/1024,sum(dur(s) for s in S)*48000*4/1048576)
    print('共通の音 %.0fKB・解くと %.1fMB'%sz(com))
    for sp in sorted({n.split('/')[0] for n in R}):
        S={c[1].replace('{m}',x).replace('{n}',x) for n in R if n.startswith(sp+'/') for g in K.rows(n,MV[n]) for c in g for x in('1','2')};print(' ',sp,len(S),'本 %.0fKB・解くと %.1fMB'%sz(S))
