import json,numpy as np,subprocess,sys,os
from concurrent.futures import ThreadPoolExecutor
S=os.environ['WORK']+'/';R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';TP=R+'monsuc-table.json';T=json.load(open(TP))['tech'];SR=44100
def ld(p):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
F={f[:-4]:R+'monsuc/'+f for f in os.listdir(R+'monsuc') if f.endswith('.mp3')};F.update({'bt2:'+f[:-4]:S+'kit/bt2/'+f for f in os.listdir(S+'kit/bt2')})
need={a[1].replace('{n}',v).replace('{m}',v) for e in T.values() for a in e['go']+e['land'] for v in'123'}&set(F)
with ThreadPoolExecutor(4) as ex:C=dict(zip(need,ex.map(lambda n:ld(F[n]),need)))
MV=json.load(open(R+'moves-marks.json')) if os.path.exists(R+'moves-marks.json') else {}
def render(e,sp=1,g=.794):   # 見本と同じ全体の下げ -2dB
    k=1/sp;big=any('big' in a[1] for a in e['go']);mid=any('-mid' in a[1] for a in e['go']);can=any(a[1].startswith('cannon-fire') for a in e['go']);w=(1190 if big else 850 if mid else 670) if can else 480
    an=dict(gather=0,release=w*k,hit=(w+(90 if can else 150))*k);an['sustainEnd']=an['hit']+(620 if big else 550 if mid else 430)*(k if not can else 1);an['down']=an['hit']+800*k;an['blast']=an['hit']
    M=[an['hit']+d*k for d in(0,110,220)]
    mb=next((int(a[1][-1]) for a in e['go'] if a[1].startswith('cannon-fire-m') and a[1][-1].isdigit()),0)   # モッチ砲3つ(mochi-beam.py)は決まった時刻で
    if mb:w,z=((640,430),(1080,520),(1190,620))[mb-1];an=dict(gather=0,release=w*k,hit=(w+90)*k);an.update(sustainEnd=an['hit']+z*k,down=an['hit']+1080*k,blast=an['hit']+170*k);M=[an['hit']+d*k for d in((0,130,260) if mb==1 else(0,130,260,390))]
    mv=next((MV[k] for k in MV if k!='_' for t in[k if k in T else k.split('/')[-1]] if t in T and(e['go']==T[t]['go'] if e['go'] else e['land'] and e['land']==T[t]['land']) and any(a[0] in MV[k]['marks'] for a in T[t]['go']+T[t]['land'])),None)   # 作り込んだ技: 瞬間は moves-marks.json
    if mv:an.update(gather=0,release=980*k,hit=1000*k,blast=1170*k,down=2080*k);M=[an['hit']+d*k for d in mv['multi']];an.update({a:[an['hit']+d*k for d in v] if isinstance(v,list) else an['hit']+v*k for a,v in mv['marks'].items()})
    x=np.zeros(int(4.2*SR));I=int(an['hit']*SR/1000)
    for a,n,o,d in e['go']+e['land']:
        for i,t in enumerate(M if a=='multi' else M[:-1] if a=='mid' else [M[-1]] if a=='last' else an[a] if isinstance(an[a],list) else [an[a]]):
            y=C[n.replace('{n}',str(i%2+1)).replace('{m}',str(i%3+1))];p=int((t+o)*SR/1000)
            if p<0:y=y[-p:];p=0
            if a=='gather':
                c=int((an['release']-t)*SR/1000);y=y[:c].copy();r=min(len(y),1323);y[-r:]*=np.linspace(1,0,r)
            if mb and n.startswith('cannon-fire'):c=int((an['sustainEnd']+90-t)*SR/1000);y=y[:c].copy();r=min(len(y),1323);y[-r:]*=np.linspace(1,0,r)   # 部品と同じ止め方
            if mv and a+'End' in an:y=y[:max(1,int((an[a+'End']+80-t)*SR/1000))].copy();r=min(len(y),3528);y[-r:]*=np.linspace(1,0,r)
            y=y[:len(x)-p];x[p:p+len(y)]+=y*10**(d/20)*g
    return x,I,M,an
def rms(s):return 20*np.log10(np.sqrt((s[:len(s)//2205*2205].reshape(-1,2205)**2).mean(1)).max()+1e-9)
f=np.fft.rfftfreq(int(4.2*SR),1/SR);sm=1/(1+(400/np.maximum(f,1))**4)
def m(n,sp=1):
    e=T[n];x,I,M,an=render(e,sp);H=x[I-100:];P=np.abs(np.fft.rfft(x))**2;pre=x[:max(1,I-900)];return rms(H),np.abs(x).max(),10*np.log10((P*sm).sum()/P.sum()),rms(pre) if len(pre)>2205 else -99,np.argmax(np.abs(H)>.02)/SR*1000
if __name__=='__main__':
    A={n:m(n) for n in T};B={n:m(n,2) for n in T};h=np.array([v[0] for v in A.values()]);md=np.median(h);print('当たりの強さ 中央%.1f 幅 %.1f〜%.1f'%(md,h.min(),h.max()))
    print('弱い',[(n,round(v[0]-md,1)) for n,v in A.items() if v[0]<md-4][:20]);print('強い',[(n,round(v[0]-md,1)) for n,v in A.items() if v[0]>md+4][:20])
    print('割れる(×1)',[(n,round(v[1],2)) for n,v in A.items() if v[1]>.97][:15],'(×2)',[(n,round(v[1],2)) for n,v in B.items() if v[1]>.97][:15])
    print('小さいスピーカーで4dBより減る',[(n,round(v[2],1)) for n,v in A.items() if v[2]<-4][:25]);print('溜めが当たりより大きい',[(n,round(v[3]-v[0],1)) for n,v in A.items() if v[3]>v[0]-3][:20])
    print('当たりの出遅れ20ms超',[(n,round(v[4])) for n,v in A.items() if v[4]>20][:20])
