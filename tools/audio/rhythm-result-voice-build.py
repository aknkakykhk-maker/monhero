#!/usr/bin/env python3
"""モンヒロビートの結果の声(助手8人)のアレンジを作る(2026-12-22 社長「いいかんじにまかせた。テンションとかもかえれるなら」)。
  使い方: pip install --target=<入れる所> pyworld してから
          PYTHONPATH=<入れる所> python3 tools/audio/rhythm-result-voice-build.py <書き出す所> [強さ 1か2]
  元の声: tools/art-sources/beat-result-voices/monbee-result-voices.zip(もらったまま。手を加えない)
  やり方: 声の高さを調べ(pyworld の harvest)、元の波形を1周期ごとに切って並べ直す(PSOLA)。声を作り直さないので、声色は変わらない
          → 明るさ(3.2kHz)と張り → 段ごとの響き。きらきらと歓声は声に焼きこまず、共通の音 voice-fx-ae / voice-fx-am を重ねて鳴らす
  人ごとの強さ(TUNE)の決め方: 自分の曲がある5人は、その曲の歌の明るさ・高さの幅へ少しだけ寄せる。無い3人は data/assistants.js の性格に合わせる
"""
import subprocess,numpy as np,sys,os,zipfile,io,tempfile
import pyworld as pw
SR=48000;U=4
def load(f,ch=1,ss=None,t=None):
    c=['ffmpeg','-v','error']+(['-ss',str(ss),'-t',str(t)] if ss is not None else [])+['-i',f,'-f','f32le','-ac',str(ch),'-ar',str(SR),'-']
    x=np.frombuffer(subprocess.run(c,capture_output=True).stdout,np.float32).astype(np.float64);return x.reshape(-1,ch) if ch>1 else x
def f0of(x,lo=70,hi=800):
    f,t=pw.harvest(x,SR,f0_floor=lo,f0_ceil=hi,frame_period=5.0);f=pw.stonemask(x,f,t,SR)
    # 1オクターブの取り違えを直す: まわり0.35秒の声の真ん中から大きく外れた所は、2倍か半分に折り返す
    v=np.where(f>0)[0];g=np.log2(np.maximum(f,1));m=np.median(g[v])
    for _ in range(3):
        for i in v:
            w=v[np.abs(v-i)<=35];c=.7*np.median(g[w])+.3*m
            if g[i]-c>.62:g[i]-=1
            elif g[i]-c<-.62:g[i]+=1
    f=f.copy();f[v]=2**g[v];return f,t
def parts(x,f,t):
    """声のある始まり・終わりと、最後の伸ばし(いちばん最後の声のかたまりの後ろ側)"""
    e=np.array([np.sqrt((np.pad(x,(0,960))[int(q*SR):int(q*SR)+480]**2).mean()+1e-12) for q in t]);v=(f>0)&(e>e.max()*.05);w=np.where(v)[0];a,b=w[0],w[-1];i=b
    while i>a and v[i-3:i].any():i-=1
    return a,b,max(i,b-int(.34/.005)),e
def contour(f,t,p,a,b,c):
    """目標の高さ(比)。expr 抑揚の倍率 / lim 動かす幅の上限 / up 全体 / head 出だしの山 / rise 最後の伸ばしの上がり / vib ゆれ(半音) / shape 1本目と2本目の違い"""
    v=f>0;m=np.exp(np.mean(np.log(f[v])));s=np.zeros(len(f));s[v]=12*np.log2(f[v]/m);n=np.arange(len(f));pos=np.clip((n-a)/max(1,b-a),0,1);z=np.clip((n-c)/max(1,b-c),0,1)
    d=s*(p['expr']-1);T=p['lim']*np.tanh(d/p['lim'])+p['up']+p['head']*np.exp(-((pos-(.10 if p['shape']==0 else .24))/(.13 if p['shape']==0 else .17))**2)
    T+=(p['rise'] if p['shape']==0 else p['rise']*.72)*(z**.7 if p['shape']==0 else np.sin(np.pi*np.minimum(1,z*.75)))   # 1本目は上げきる・2本目は上げて少し戻す
    k=np.hanning(13);k/=k.sum();T=np.convolve(np.pad(T,6,'edge'),k,'valid')+p['vib']*np.sin(2*np.pi*5.6*t)*np.clip((z-.35)/.4,0,1)
    return 2**(T/12)
def timing(t,f,p,a,b,c):
    """元の時刻 → 出来上がりの時刻。全体は少し速く、最後の伸ばしの声だけ長く"""
    r=np.full(len(t),1/p['speed']);n=np.arange(len(t));q=(n>=c+3)&(n<=b)&(f>0);r[q]=p['hold'];k=np.hanning(9);r=np.convolve(np.pad(r,4,'edge'),k/k.sum(),'valid');return np.concatenate([[0],np.cumsum(r)[:-1]])*.005
def up(x,k):
    n=len(x);X=np.fft.rfft(x);return np.fft.irfft(np.concatenate([X,np.zeros(n*k//2+1-len(X))]),n*k)*k
def down(y,k):
    n=len(y)//k*k;Y=np.fft.rfft(y[:n]);return np.fft.irfft(Y[:n//k//2+1],n//k)/k
def psola2(x,f,t,ratio,om):
    X=up(x[:len(x)//2*2],U);S=SR*U;n=len(X);tt=np.arange(n)/S;vm=np.interp(tt,t,(f>0)*1.0)>.5;F=np.interp(tt,t[f>0],f[f>0]);R=np.interp(tt,t,ratio)
    q=np.abs(np.fft.rfft(X));sg=1 if np.percentile(X,99.9)>-np.percentile(X,.1) else -1
    # 印: 前の周期といちばん似た所へ(相関)。無声は5msごと
    M=[];i=0;pv=False
    while i<n-1:
        T=int(S/F[i])
        if vm[i]:
            if not pv:j=i+int(np.argmax(sg*X[i:i+T])) if i+T<n else i
            else:
                a=X[max(0,p-T//2):p+T//2];best=(-9,i)
                for d in range(-int(T*.18),int(T*.18)+1,2):
                    c=i+d;b=X[max(0,c-T//2):c-T//2+len(a)]
                    if c-T//2<0 or len(b)<len(a):continue
                    v=(a*b).sum()/np.sqrt((a*a).sum()*(b*b).sum()+1e-12)
                    if v>best[0]:best=(v,c)
                j=best[1]
            if M and j<=M[-1][0]:j=M[-1][0]+T//2
            if j>=n:break
            M.append((j,T,1));p=j;i=j+T;pv=True
        else:M.append((i,int(.005*S),0));i+=int(.005*S);pv=False
    pos=np.array([m[0] for m in M]);N=int((om[-1]+.005)*S);y=np.zeros(N+S//4);w=np.zeros(N+S//4);o=float(np.interp(pos[0]/S,t,om)*S)
    while o<N:
        ti=np.interp(o/S,om,t)*S;k=int(np.argmin(np.abs(pos-ti)));m,T,v=M[k];T=max(8,(M[k+1][0]-m) if v and k+1<len(M) and M[k+1][2] else T);r=R[m] if v else 1.
        a,b=max(0,m-T),min(n,m+T);h=np.hanning(2*T+1)[:2*T][a-(m-T):a-(m-T)+(b-a)];g=int(round(o))-(m-a)
        if g>=0:y[g:g+b-a]+=X[a:b]*h;w[g:g+b-a]+=h
        o+=T/r
    return down(y/np.maximum(w,.4),U)[:int((om[-1]+.005)*SR)]

# 人ごとの持ち味: amt テンションの上げ方の掛け率 / pres 3.2kHz の明るさ(dB・曲の歌へ寄せる分)
TUNE={
 'mua':      dict(amt=1.0, pres=-.5),  # BRAND NEW SKY・「またね」のあとで。元の声が歌より明るいので、明るさは足さない
 'kiki':     dict(amt=.85,pres=3.5),   # 全部必殺技でつ・綺季一閃。歌より声がこもっているので明るく
 'momosuke': dict(amt=1.0, pres=.5),   # きみ待ち♡ループ・だって、すきだもん…
 'dra':      dict(amt=1.0, pres=1.),   # 曲なし。くだけて陽気
 'atsu':     dict(amt=1.05,pres=2.),   # Beyond the Same Sky。勇者らしく張る
 'kyuko':    dict(amt=.72,pres=1.),    # 曲なし。おだやか・落ち着き。いちばん控えめ
 'sorashido':dict(amt=.85,pres=2.),    # 曲なし。ていねい・からっと
 'erubin':   dict(amt=.78,pres=3.),    # Desert Crown。やわらかいまま、こもりを取る
}
# テンションの強さ(2段)。lim・up・head・rise は半音 / hold 最後の伸ばしの長さ / punch 出だしの強さ(dB) / drive 声の張り / dbl 重ねる声(dB・ALL MARVELOUS だけ)
LEVEL={
 1:dict(expr=1.38,lim=3.0,up=.7, head=1.5,rise=1.8,vib=.18,speed=1.045,hold=1.35,punch=2.5,pres=1.5,drive=1.5,dbl=-11.),
 2:dict(expr=1.65,lim=4.2,up=1.3,head=2.4,rise=3.0,vib=.28,speed=1.07, hold=1.6, punch=4.0,pres=2.8,drive=2.2,dbl=-9.),
}
# amt 段ごとの掛け率(上の段ほど高く) / air 8kHz から上 / wet 響きの大きさ(dB) / rt 響きの長さ(秒) / echo 語尾のやまびこ(dB)
TIER={'fc':dict(amt=.55,air=.5,wet=-21.,rt=.4,tail=.2,echo=None,loud=-17.2),'ae':dict(amt=.78,air=1.5,wet=-17.,rt=.8,tail=.5,echo=-19.,loud=-16.6),'am':dict(amt=1.,air=2.,wet=-14.,rt=1.3,tail=.85,echo=-15.,loud=-16.)}
def eq(x,pres,air):
    X=np.fft.rfft(x);q=np.fft.rfftfreq(len(x),1/SR)+1e-6
    d=pres*np.exp(-(np.log2(q/3200)/.75)**2)+air/(1+(8000/q)**4)-24/(1+(q/70)**6);return np.fft.irfft(X*10**(d/20),len(x))
def firm(x):  # 声の張り: 小さい所を少し持ち上げる(大きい山はそのまま下がる。2:1・最大4dB)
    w=int(.012*SR);e=np.sqrt(np.convolve(x*x,np.hanning(w)/np.hanning(w).sum(),'same')+1e-12);r=np.percentile(e,92);d=np.clip(20*np.log10(e/r),-60,20)
    g=np.where(d>0,-d*.5,np.where(d>-14,-d*.22,3.1*np.clip((d+34)/20,0,1)));k=np.hanning(int(.02*SR));return x*10**(np.convolve(g,k/k.sum(),'same')/20)
def hall(x,rt,seed):
    n=int(rt*SR);R=np.random.default_rng(seed);o=[]
    for c in(0,1):
        t=np.arange(n)/SR;h=R.standard_normal(n)*10**(-3*t/rt);H=np.fft.rfft(h);q=np.fft.rfftfreq(n,1/SR);H*=1/(1+(q/5200)**2)*(q/(q+260));h=np.fft.irfft(H,n);h/=np.sqrt((h*h).sum())
        pre=int(.018*SR);z=np.zeros(pre+n);z[pre:]=h
        for d,a in((.011,.35),(.019,.28),(.029,.22)):z[int((d+.002*c)*SR)]+=a
        N=len(x)+len(z);o.append(np.fft.irfft(np.fft.rfft(x,N)*np.fft.rfft(z,N),N))
    return np.stack(o,1)
def lufs(y):
    with tempfile.NamedTemporaryFile(suffix='.f32') as f:
        y.astype(np.float32).tofile(f.name);r=subprocess.run(['ffmpeg','-hide_banner','-f','f32le','-ar',str(SR),'-ac',str(1 if y.ndim==1 else 2),'-i',f.name,'-af','apad=pad_dur=1,ebur128','-f','null','-'],capture_output=True,text=True).stderr
    return float([l for l in r.split('\n') if ' I:' in l][-1].split()[1])
def tension(x,who,tier,k,level,fn=None):
    """高さ・長さ・出だしの強さ。(声, 最後の伸ばしの始まり秒) を返す"""
    L,m=LEVEL[level],TUNE[who]['amt']*TIER[tier]['amt'];f,t=f0of(x);a,b,c,e=parts(x,f,t)
    p=dict(expr=1+(L['expr']-1)*m,lim=L['lim']*max(m,.6),up=L['up']*m,head=L['head']*m,rise=L['rise']*m,vib=L['vib']*m,shape=k,speed=1+(L['speed']-1)*m,hold=1+(L['hold']-1)*m)
    r=contour(f,t,p,a,b,c);om=timing(t,f,p,a,b,c);y=(fn or psola2)(x,f,t,r,om);ta,tb=np.interp([t[a],t[min(len(t)-1,a+int((b-a)*.24))]],t,om);n=np.arange(len(y))/SR
    g=L['punch']*m*np.where(n<ta,1,np.where(n<tb,1,np.exp(-(n-tb)/.09)));return y,float(np.interp(t[c],t,om)),dict(g=10**(g/20),f=f,t=t,r=r,om=om)
def voice(x,who,tier,k,level=2):
    q=TIER[tier];L=LEVEL[level];m=TUNE[who]['amt']*q['amt'];y,tc,I=tension(x,who,tier,k,level)
    y=firm(eq(y,TUNE[who]['pres']*(.7+.3*q['amt'])+L['pres']*m,q['air']));u=L['drive']*m;pk=np.abs(y).max();y=pk*np.tanh(y/pk*(1+u*.28))/np.tanh(1+u*.28)*I['g']   # 張り(やわらかい歪み)のあとで、出だしを強く
    N=len(y)+int(q['tail']*SR)+SR//2;o=np.zeros((N,2));o[:len(y)]+=y[:,None]
    if tier=='am':   # 同じ助手の声を、少し高さと時刻をずらして左右へ
        for ct,ms,pan in((9,17,0),(-8,26,1)):
            i=np.arange(int(len(y)/2**(ct/1200))-1)*2**(ct/1200);z=np.interp(i,np.arange(len(y)),y);s=int(ms*SR/1000);z=z[:N-s];o[s:s+len(z),pan]+=z*10**(L['dbl']/20);o[s:s+len(z),1-pan]+=z*10**((L['dbl']-7)/20)
    if q['echo'] is not None:   # 語尾だけのやまびこ
        i=int(tc*SR);z=y[i:]*np.minimum(1,np.arange(len(y)-i)/(.03*SR));z=eq(np.pad(z,(0,2000)),0,-9)
        for j in(1,2,3):
            s=i+int(.165*j*SR);w=z[:N-s];o[s:s+len(w),j%2]+=w*10**((q['echo']-6*(j-1))/20);o[s:s+len(w),1-j%2]+=w*10**((q['echo']-6*(j-1)-6)/20)
    w=hall(y,q['rt'],7+k);w=np.pad(w,((0,max(0,N-len(w))),(0,0)))[:N];o+=w*(np.sqrt((y**2).mean())/np.sqrt((w[:len(y)]**2).mean()))*10**(q['wet']/20)
    end=np.where(np.abs(y)>np.abs(y).max()*.01)[0][-1];o=o[:min(N,end+int(q['tail']*SR))];F=int(min(q['tail'],.5)*SR);o[-F:]*=np.linspace(1,0,F)[:,None]**1.5
    e=np.sqrt(np.convolve(y*y,np.ones(240)/240,'same'));h=max(0,int(np.argmax(e>e.max()*.006))-int(.03*SR));o=o[h:].copy();o[:int(.004*SR)]*=np.linspace(0,1,int(.004*SR))[:,None]   # 頭の無音は切る(出だしの0.03秒前から)
    o*=10**((q['loud']-lufs(o))/20);pk=np.abs(o).max();return o*(min(1,.8/pk))
def bell(t0,f,g,dec,pan,N):
    t=np.arange(N)/SR-t0;e=np.where(t>=0,np.exp(-np.maximum(t,0)/dec)*np.minimum(1,np.maximum(t,0)/.002),0);y=sum(a*np.sin(2*np.pi*f*m*t)*np.where(t>=0,np.exp(-np.maximum(t,0)*mm),0) for m,a,mm in((1,1,0),(2.756,.35,9),(5.404,.12,20)))
    return np.stack([y*e*g*np.sqrt((1-pan)/2),y*e*g*np.sqrt((1+pan)/2)],1)
def fx(tier):
    """共通の音。ae = きらきら / am = きらきら(長め)+小さい歓声。高さはフルコンボの音(E の和音)に合わせる"""
    E=[2637.02,3951.07,5274.04,3322.44,4978.03];N=int((1.3 if tier=='ae' else 2.3)*SR);o=np.zeros((N,2));R=np.random.default_rng(5)
    seq=[(.02,0),(.11,1),(.2,2),(.42,1),(.62,2)] if tier=='ae' else [(.02,0),(.09,3),(.16,1),(.23,4),(.3,2),(.52,3),(.66,1),(.8,2),(1.02,4),(1.2,2)]
    for i,(t0,n) in enumerate(seq):o+=bell(t0,E[n],.09*(.92**i),.22 if tier=='ae' else .3,-.6 if i%2 else .6,N)
    # 出だしの「ジャン!」(E の和音+シンバル)。声の頭と同時・短く
    n=np.arange(N)/SR;j=np.zeros((N,2));G=.10 if tier=='am' else .06
    for i,(q,g) in enumerate(((329.63,1.),(415.30,.7),(493.88,.9),(659.26,.9),(830.61,.5),(987.77,.5))):
        for d,ch in((1.003,0),(.997,1)):j[:,ch]+=g*sum(np.sin(2*np.pi*q*d*h*n)/h**1.1 for h in(1,2,3,4,5))*np.exp(-n/(.16 if tier=='am' else .10))
    c=R.standard_normal((N,2));C=np.fft.rfft(c,axis=0);q=np.fft.rfftfreq(N,1/SR)[:,None];c=np.fft.irfft(C*(q>5000)*np.minimum(1,(q-5000).clip(0)/2500),N,axis=0);j=j/np.abs(j).max()*G+c/np.abs(c).max()*G*.8*np.exp(-n/.22)[:,None];o+=j*np.minimum(1,n/.004)[:,None]
    m=o.mean(1);w=hall(m,.9,3)[:N];o+=w*.16*np.abs(o).max()/np.abs(w).max()*2
    if tier=='am':
        c=load(os.path.join(ROOT,'monster-hero/audio/se-flower-story-cheer-claps.mp3'),2)[:int(1.9*SR)];n=len(c);e=np.minimum(1,np.arange(n)/(.35*SR))*np.clip((n-np.arange(n))/(1.0*SR),0,1);s=int(.3*SR);c=c*e[:,None];c*=.15/np.abs(c).max();o[s:s+n]+=c[:N-s]
    o[-int(.3*SR):]*=np.linspace(1,0,int(.3*SR))[:,None];return o
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..')
def save(y,f):subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','128k','-joint_stereo','1','-map_metadata','-1',f],input=np.concatenate([y]).astype(np.float32).tobytes(),check=True)
if __name__=='__main__':
    out=sys.argv[1];level=int(sys.argv[2]) if len(sys.argv)>2 else 2;os.makedirs(out,exist_ok=True);z=zipfile.ZipFile(os.path.join(ROOT,'tools/art-sources/beat-result-voices/monbee-result-voices.zip'));names={n.split('/')[-1]:n for n in z.namelist()}
    for who in TUNE:
        for tier in TIER:
            for k in(0,1):
                n='%s_%s_%d.mp3'%(who,tier,k+1)
                with tempfile.NamedTemporaryFile(suffix='.mp3') as f:f.write(z.read(names[n]));f.flush();x=load(f.name)
                save(voice(x,who,tier,k,level),os.path.join(out,'voice-result2-'+n))
    for t in('ae','am'):save(fx(t),os.path.join(out,'voice-fx-%s.mp3'%t))
