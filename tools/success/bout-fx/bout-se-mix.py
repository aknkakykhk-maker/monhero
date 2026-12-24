# bout-bench.js --video のコマに、ゲームの部品(56-monsuc-bout-se.jsx)と同じ決まりで技の音を重ね、1技1本の mp4 にする。大きさも測る
#   python3 bout-se-mix.py <コマの場所> <出す場所> [--wav(音の大きさだけ測る)] 。表は monster-hero/data/monsuc-bout-se.json をそのまま読む
import sys,os,json,glob,subprocess,numpy as np
D,OUT=sys.argv[1:3];LV=[];ONLY='--wav' in sys.argv;R=os.path.abspath(os.path.dirname(__file__)+'/../../../monster-hero')+'/';SR=44100;T=json.load(open(R+'data/monsuc-bout-se.json'));C={};os.makedirs(OUT,exist_ok=True)
def snd(n):
    a,_,b=n.partition(':');p=R+'audio/se-'+(f'{a}-{b}' if b else 'mb-'+a)+'.mp3'
    if n not in C:C[n]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
    return C[n]
for q in [x for f in sorted(glob.glob(D+'/info-*.json')) for x in json.load(open(f))]:
    n=q['name'];t=q['times'];row=T['tech'].get(f"{t.get('fam')}/{n}") or T['tech'].get(n)
    dirs=[p for p in glob.glob(D+'/*') if os.path.isdir(p) and os.path.basename(p).split('-',1)[1]==n];F=len(glob.glob(dirs[0]+'/*.jpg')) if dirs else 0;x=np.zeros(int((max(F/30,(q['total']-q['cut'])/1000)+.9)*SR));hit=t['hit'];M=[hit]+[v for v in t.get('multi',[]) if v>hit+1] if t.get('multi') and t['multi'][0]>=hit else [hit+v for v in (t.get('multi') or [0])]
    hush=t.get('hush')
    def lay(rows,db):
        for r in rows:
            at,_,pick=r[0].partition('#');v=M if at=='multi' else M[:-1] if at=='mid' else M[-1:] if at=='last' else t.get(at);L=[] if v is None else v if isinstance(v,list) else [v]
            if pick:a,_,b=pick.partition('-');L=L[int(a):(int(b) if b else int(a))+1]
            for i,w in enumerate(L):
                rate=(r[4] if len(r)>4 else 1)*((r[5] if len(r)>5 else 1)**i);y=snd(r[1].replace('{n}',str(i%2+1)).replace('{m}',str(i%3+1)));y=np.interp(np.arange(0,len(y),rate),np.arange(len(y)),y);s=w+r[2]
                if hush is not None and at!='hush' and s<hush-120 and at not in('hit','last','mid','multi'):k=int((hush-s)/1000*SR);z=int(.09*SR);y=y[:k+z];m=min(z,max(0,len(y)-k));y[len(y)-m:]*=np.linspace(1,0,m) if m else 1
                a=int((s-q['cut'])/1000*SR)
                if a<0:y=y[-a:];a=0
                y=y[:max(0,len(x)-a)];x[a:a+len(y)]+=y*10**((db+r[3])/20)
    if row:lay(T['rows'][row[0]][0],T['master']+row[1]);lay(T['rows'][row[0]][1],T['master']+row[1])
    if q.get('big') or t.get('big'):lay(T['big'],T['master'])
    w=x[int((hit-q['cut'])/1000*SR):][:int(.35*SR)];print(n,'音' if row else '音なし','山 %.2f 当たり %.1fdB 全体 %.1fdB'%(abs(x).max(),20*np.log10(np.sqrt((w**2).mean())+1e-9),20*np.log10(np.sqrt((x**2).mean())+1e-9)))
    LV.append({'name':n,'sp':q['sp'],'hit':20*np.log10(np.sqrt((w**2).mean())+1e-9),'all':20*np.log10(np.sqrt((x**2).mean())+1e-9),'peak':abs(x).max()})
    if ONLY or not F:continue
    y=np.tanh(x*1.0);p=f'{OUT}/{n}.mp4';subprocess.run(['ffmpeg','-v','error','-y','-framerate','30','-i',dirs[0]+'/%05d.jpg','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-vf','scale=390:-2,tpad=stop_mode=clone:stop_duration=0.6,format=yuv420p','-c:v','libx264','-crf','19','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',p],input=y.astype(np.float32).tobytes(),check=True);print(' ',p,os.path.getsize(p)//1024,'KB')
json.dump(LV,open(OUT+'/levels.json','w'),ensure_ascii=False)
