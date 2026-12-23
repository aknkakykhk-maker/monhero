# 戦いの音を重ねて作る(材料 = リポジトリの CC0 の録音 + 合成)。python3 -I kit.py <opengameart のフォルダ> <出す先>
import numpy as np,subprocess,sys,json,os
SR=44100;LIB,OUT=sys.argv[1:3];os.makedirs(OUT,exist_ok=True)
IDX={v['file'].split('opengameart/',1)[1]:v for v in json.load(open(LIB+'/index.json')).values()}
# 観客の声(freesound の CC0。会員でなくても聞ける試聴用の mp3)
CROWD=os.path.join(os.path.dirname(os.path.abspath(__file__)),'crowd')
for k,v in json.load(open(CROWD+'/index.json')).items():IDX['crowd/'+k]=v
USED={};C={};STEM={k.rsplit('.',1)[0]:k for k in IDX}
def src(f):
    if f not in IDX:f=STEM[f.rsplit('.',1)[0]]   # 形式(wav・ogg)だけの違いは、置いてある方を使う
    if f not in C:
        assert IDX[f]['license']=='CC0',f
        x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',(CROWD+f[5:] if f.startswith('crowd/') else LIB+'/'+f),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
        C[f]=x/np.abs(x).max()
    USED.setdefault(CUR,set()).add(f);return C[f]
def filt(x,hp=0,lp=0,o=2):
    if not hp and not lp:return x
    n=len(x)+2048;X=np.fft.rfft(x,n);f=np.fft.rfftfreq(n,1/SR)+1e-6;g=np.ones_like(f)
    if hp:g/=np.sqrt(1+(hp/f)**(2*o))
    if lp:g/=np.sqrt(1+(f/lp)**(2*o))
    return np.fft.irfft(X*g,n)[:len(x)]
def fade(x,a=.001,r=.02):
    x=x.copy();a,r=int(a*SR),min(int(r*SR),len(x));
    if a:x[:a]*=np.linspace(0,1,a)
    if r:x[-r:]*=np.linspace(1,0,r)**1.5
    return x
class M:
    def __init__(s,name,sec):
        global CUR;CUR=name;s.name=name;s.x=np.zeros(int(sec*SR));
    def add(s,x,t,db=0):
        i=int(round(t*SR));
        if i<0:x=x[-i:];i=0
        n=min(len(x),len(s.x)-i)
        if n>0:s.x[i:i+n]+=x[:n]*10**(db/20)
        return s
    # f を高さ rate 倍で。align: 'on' = 立ち上がりを t に / 'pk' = 山を t に
    def rec(s,f,t,db=0,rate=1,hp=0,lp=0,dur=None,r=.05,align='on',rev=False,drive=0):
        x=src(f);n=int(len(x)/rate);x=np.interp(np.arange(n)*rate,np.arange(len(x)),x)
        if rev:x=x[::-1]
        x=filt(x,hp,lp);x/=np.abs(x).max()+1e-9
        if drive:x=np.tanh(x*drive)/np.tanh(drive)
        k=np.argmax(np.abs(x)>.18) if align=='on' else np.abs(x).argmax()
        if align=='on':x=x[max(0,k-40):];k=min(k,40)
        if dur:x=x[:int(dur*SR)]
        return s.add(fade(x,.0005,r),t-k/SR,db)
    # 低い響き。倍音を足して小さいスピーカーでも分かるように
    def sub(s,t,db=0,f0=190,f1=62,dur=.32,drive=3.2):
        n=int(dur*SR);u=np.arange(n)/SR;f=f1+(f0-f1)*np.exp(-u/.045);x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-u/(dur*.33))
        return s.add(fade(np.tanh(x*drive),.0015,.03),t,db-3.5)
    def click(s,t,db=0,hp=2500,ms=9):
        n=int(.04*SR);x=RNG.normal(size=n)*np.exp(-np.arange(n)/SR/(ms/1000/2));x=filt(x,hp);return s.add(x/np.abs(x).max(),t,db)
    # 風の音: 山(t)へ向かって音色が上がり、過ぎると落ちる
    def whoosh(s,t,up=.2,dn=.12,db=0,f0=400,f1=2600,cut=None):
        n=int((up+dn)*SR);u=np.arange(n)/SR;e=np.where(u<up,(u/up)**2.4,np.exp(-(u-up)/(dn*.3)));w=RNG.normal(size=n)
        a=filt(w,f0*.7,f0*1.6);b=filt(w,f1*.6,f1*1.5);m=np.clip(e,0,1);x=(a/a.std()*(1-m)+b/b.std()*m)*e*.25
        if cut is not None:x[int((up+cut)*SR):]=0
        return s.add(fade(x,.002,.01),t-up,db)
    def tone(s,t,fs,dur,db=0,a=.01,dec=.3,vib=0,saw=0,g=0):
        n=int(dur*SR);u=np.arange(n)/SR;x=np.zeros(n)
        for i,f in enumerate(fs):
            p=2*np.pi*np.cumsum(f*(1+vib*np.sin(2*np.pi*6*u))*(1+g*u/dur))/SR
            x+=sum(np.sin(p*k+i)/k**1.1 for k in range(1,(saw or 1)+1) if f*k<15000)
        x*=np.minimum(1,u/a)*np.exp(-u/dec);return s.add(fade(x/np.abs(x).max(),.001,.04),t,db)
    # きらめき・破片: 高い粒を時間に散らす
    def sparks(s,t,dur,n,db=0,lo=2200,hi=6500,dec=.05,shape=1.6):
        for _ in range(n):
            q=t+dur*RNG.random()**shape;f=lo*(hi/lo)**RNG.random();s.tone(q,[f,f*2.76],dec*4,db-8*(q-t)/dur-5*RNG.random(),.001,dec)
        return s
    def gate(s,t,ms=12):
        i=int(t*SR);k=int(ms/1000*SR);s.x[i-k:i]*=np.linspace(1,0,k);s.x[i:]=0;return s
    def verb(s,sec=.5,wet=.2,lp=5000,hp=250):
        n=int(sec*SR);ir=RNG.normal(size=n)*np.exp(-np.arange(n)/SR/(sec/5));ir=filt(ir,hp,lp);ir[:int(.012*SR)]=0;ir/=np.sqrt((ir**2).sum())
        N=len(s.x)+n;y=np.fft.irfft(np.fft.rfft(s.x,N)*np.fft.rfft(ir,N),N)[:len(s.x)];s.x+=y*wet;return s
    def out(s,peak=-1.5,drive=1.4):
        # 小さいスピーカー向け: 200Hz より下を控えめに、芯の1〜3kHz を前へ
        X=np.fft.rfft(s.x);f=np.fft.rfftfreq(len(s.x),1/SR)+1e-6;lo=.42+.58/(1+(210/f)**3);mid=1+1.1*np.exp(-(np.log2(f/1700)/1.1)**2)
        x=filt(np.fft.irfft(X*lo*mid,len(s.x)),70);x/=np.abs(x).max();x=np.tanh(x*drive)/np.tanh(drive);x=fade(x,0,.06)*10**(peak/20)
        p=f'{OUT}/{s.name}';raw=(np.clip(x,-1,1)*32767).astype('<i2').tobytes()
        subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','96k',p+'.mp3'],input=raw,check=True)
B='75-cc0-breaking-falling-hit-sfx/bfh1_';R='80-cc0-rpg-sfx/';F='25-cc0-bang-firework-sfx/';W='40-cc0-water-splash-slime-sfx/';K='80-cc0-creature-sfx/';S='100-cc0-sfx/';S2='100-cc0-sfx-2/sfx100v2_';E_='electricity-game-sound-pack/'
RNG=np.random.default_rng(7)
def save_sources():
    json.dump({k:[{'file':f,'pack':IDX[f]['pack'],'author':IDX[f]['author'],'license':IDX[f]['license'],'page':IDX[f]['pageUrl']} for f in sorted(v)] for k,v in USED.items()},open(OUT+'/sources.json','w'),ensure_ascii=False,indent=1)
