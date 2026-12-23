# 技だけの短い動画に、部品(56-monsuc-bout-se.jsx)と同じ決まりで音を付ける。
#   WORK=… REPO=… python3 measure/clip_mix.py <動画> <出す mp4> '<設定の JSON>'
#   設定: {"at":{"技の名前":動画の中の行の始まり(秒)}, "drop":[[外すコマの頭,終わり]], "tail":終わりに足す秒, "body":{"技":"rock"}, "q":{"技":{1手の行に足す物}}(作り込んだ技は当たりが行の始まりの1秒後), "gain":全体の上げ(dB・見本は2), "big":帯の行の差し替え}
#   時刻は WORK/ms/sound-times.json の同じ名前の行。混ぜた音は WORK/ms/clip.wav(曲あり)・clip_se.wav(効果音だけ)
import os,sys,json,subprocess,re,numpy as np
W=os.environ['WORK']+'/';R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';SR=44100
V,OUT,O=sys.argv[1],sys.argv[2],json.loads(sys.argv[3]);D=json.load(open(R+'monsuc-table.json'));J={q['name']:q for q in json.load(open(W+'ms/sound-times.json'))['times']}
G=lambda v:10**(v/20);C={}
def rd(p):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
def snd(n):
    a,_,b=n.partition(':');p=W+'kit/bt2/'+(b if a=='bt2' else f'{a}-{b}')+'.mp3' if b else R+f'monsuc/{n}.mp3';return C.setdefault(n,rd(p))
nf=int(subprocess.run(['ffprobe','-v','error','-count_frames','-select_streams','v','-show_entries','stream=nb_read_frames','-of','csv=p=0',V],capture_output=True,text=True).stdout.strip().strip(','))
drop=O.get('drop',[]);cut=lambda t:t-sum((b-a+1)/30 for a,b in drop if t*30>b);L=(nf-sum(b-a+1 for a,b in drop))/30+O.get('tail',0);x=np.zeros(int(L*SR));turn={};bed=np.ones(len(x))
def put(t,n,db,until=None,f=.03):
    y=snd(n).copy();i=int(t*SR)
    if until is not None:k=max(0,int((until-t)*SR));z=int(f*SR);y=y[:k+z];m=min(z,len(y)-k) if len(y)>k else 0;y[len(y)-m:]*=np.linspace(1,0,m)
    if i<0:y=y[-i:];i=0
    y=y[:max(0,len(x)-i)];x[i:i+len(y)]+=y*G(db)
def lay(q,t0,rows,db):
    hit=q['hit'];M=[hit+v for v in(q['multi'] or [0])]
    for a,n,o,d in rows:
        T=M if a=='multi' else M[:-1] if a=='mid' else M[-1:] if a=='last' else [q[a]] if q.get(a) is not None else [hit+v for v in(lambda k:k if isinstance(k,list) else [k])(q['marks'][a])] if a in q.get('marks',{}) else []
        for i,t in enumerate(T):
            s=n.replace('{m}',str(i%3+1))
            if '{n}' in s:c=turn.get(s,0);turn[s]=c+1;s=s.replace('{n}',str(c%2+1))
            u,f=(q['release'],.03) if a=='gather' else (q['sustainEnd']+60,.03) if n.startswith('cannon-fire') and q.get('sustainEnd') else (hit+q['marks'][a+'End'],.08) if a+'End' in q.get('marks',{}) else (None,0)
            put(t0+(t+o)/1000,s,db+d,None if u is None else t0+u/1000,f)
mo={'モッチ砲','大モッチ砲','超モッチ砲'};B=D['master']
MV=json.load(open(R+'moves-marks.json'))
for n,t0 in O['at'] if isinstance(O['at'],list) else O['at'].items():   # 同じ技を何回も出す時は [[技, 秒], …]
    if '/' in n and n not in D['tech']:MV[n.split('/')[1]]=MV[n];n=n.split('/')[1]
    if n in MV:J[n]=dict(dict(gather=0,release=980,hit=1000,sustainEnd=None,blast=1170,down=2080,stick=[],res='hit',crit=False,fin=False,big=False,cut=None),multi=MV[n]['multi'],marks=MV[n]['marks'],**{k:v for k,v in O.get('q',{}).get(n,{}).items()})
    t0=cut(t0);q=J[n];e=D['tech'][n];db=D['techDb'].get(n,0);cr=D['techCritLandDb'].get(n,D['critLandDb']);fin=q['fin'] and('mochi' if n in mo else 'any')
    lay(q,t0,e['go'],B+db)
    if q['big']:lay(q,t0,O.get('big',D['big']),B)
    if q['res'] in('guard','evade'):lay(q,t0,D[q['res']],B)
    else:
        lay(q,t0,e['land'],B+db+(D['finLandDb'] if fin=='any' else cr if fin or q['crit'] else 0))
        if fin:lay(q,t0,D['fin'][fin],B);lay(q,t0,D['fin']['down'][O.get('body',{}).get(n,'soft')],B)
        elif q['crit']:lay(q,t0,D['crit'],B)
    if q['crit'] or fin:a,z=int((t0+(q['release']-90)/1000)*SR),int((t0+q['hit']/1000)*SR);h=SR//20;bed[a:z]=.1;bed[max(0,a-h):a]=np.linspace(1,.1,a-max(0,a-h));bed[z:z+4*h]=np.linspace(.1,1,4*h)[:len(bed[z:z+4*h])]
up=G(O.get('gain',2));b=np.tile(snd('crowd-bed')[:10*SR],9)[:len(x)];b=b/np.sqrt((b**2).mean())*G(-35)*bed;song=np.resize(rd(os.environ['REPO']+'/monster-hero/audio/bgm-battle-ichika.mp3'),len(x))*G(-10.4)
print('効果音の山 %.2f(部品の大きさのまま)'%np.abs(x).max())
c=G(-2.2);k=.7*c;end=np.ones(len(x));z=int(.6*SR);end[-z:]=np.linspace(1,0,z)
for f,y in(('clip',x*up+b+song),('clip_se',x*up)):
    y=y*end;o=np.abs(y)>k;y=np.where(o,np.sign(y)*(k+(c-k)*np.tanh((np.abs(y)-k)/(c-k))),y);print(f,'抑えた割合 %.2f%%'%(o.mean()*100));subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','pcm_s16le',W+f'ms/{f}.wav'],input=y.astype(np.float32).tobytes(),check=True)
sel="select='not("+('+'.join(f'between(n,{a},{b})' for a,b in drop) or '0')+")',setpts=N/30/TB,"
subprocess.run(['ffmpeg','-v','error','-y','-i',V,'-i',W+'ms/clip.wav','-vf',sel+f"tpad=stop_mode=clone:stop_duration={O.get('tail',0)},format=yuv420p",'-r','30','-c:v','libx264','-crf','20','-preset','medium','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',OUT],check=True)
