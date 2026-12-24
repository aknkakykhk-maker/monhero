import json,sys,subprocess,re,numpy as np,api
book=api.book
def mom(f):
    o=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',f,'-af','ebur128=framelog=info','-f','null','-'],capture_output=True,text=True).stderr
    return np.array([[float(a),float(b)] for a,b in re.findall(r't:\s*([\d.]+)\s+TARGET.*?M:\s*(-?[\d.]+)',o)])
def lv(M,a,b):
    v=M[(M[:,0]>=a)&(M[:,0]<b),1]
    return None if len(v)==0 else round(float(np.median(v)),1)
for n in map(int,sys.argv[1].split(',')):
    d=json.load(open(f'aud/a{n}.json'));mk=[x/1000 for x in d['marks']]+[d['marks'][-1]/1000+3];A=mom(f'aud/a{n}-0.webm');Z=mom(f'aud/a{n}-1.webm');M=A
    print(f'第{n}話 録音{M[-1,0]:.0f}秒')
    pc=None;o,_=api.runs(n)
    for a,b,bgm,amb,sec in o:
        t0,t1=mk[a],mk[b+1];ev=[e for e in d['ev'] if t0*1000-50<=e['t']<t0*1000+4000 and e['dur']>15]
        st=[round(e['t']/1000-t0,2) for e in ev if e['k']=='start'];sp=[round(e['t']/1000-t0,2) for e in ev if e['k']=='stop']
        print(f"  {a}-{b} {api.B[bgm]}/{amb} 開始{t0:.1f}s 長さ{t1-t0:.0f}s 前2秒{lv(M,t0-2.2,t0-.2)} 直後1秒{lv(M,t0+.4,t0+1.4)} 落着き{lv(M,t0+3,min(t1,t0+4.9))} 鳴り始め+{st} 止め+{sp}",end='')
        q=M[(M[:,0]>=t0)&(M[:,0]<t1)];print(f' | 環境音の口 直後{lv(Z,t0+.4,t0+1.4)} 落着き{lv(Z,t0+3,min(t1,t0+4.9))}',end='');low=(q[:,1]<-60).mean() if len(q) else 0
        print(f" 無音率{low*100:.0f}%")
    for i in range(len(mk)-1):
        s=api.se(n,i)
        if s:
            q=M[(M[:,0]>=mk[i])&(M[:,0]<mk[i]+3)][:,1];q0=lv(M,mk[i]-1.5,mk[i]-.1);q=Z[(Z[:,0]>=mk[i])&(Z[:,0]<mk[i]+3)][:,1];print(f'   SE {i} {s[0]} 最大{q.max() if len(q) else None} 直前{q0} 段落の長さ{mk[i+1]-mk[i]:.1f}s')
