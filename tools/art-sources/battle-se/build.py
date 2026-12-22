# 戦いの音を重ねて作る(材料 = リポジトリの CC0 の録音 + 合成)。python3 -I kit.py <opengameart のフォルダ> <出す先>
import numpy as np,subprocess,sys,json,os
SR=44100;LIB,OUT=sys.argv[1:3];os.makedirs(OUT,exist_ok=True)
IDX={v['file'].split('opengameart/',1)[1]:v for v in json.load(open(LIB+'/index.json')).values()}
USED={};C={}
def src(f):
    if f not in C:
        assert IDX[f]['license']=='CC0',f
        x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',LIB+'/'+f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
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
# --- ボスの登場: せり上がり(山は 0.285)→ 一瞬の静けさ → 落ちる
m=M('boss-rise',.34);m.rec(S+'gong_01.ogg',.27,-4,.6,rev=True,align='pk',hp=150).whoosh(.27,.26,.03,-3,300,1800).rec(R+'creature_roar_02.ogg',.02,-8,1.3,drive=3);m.gate(.283).out(-6)
m=M('boss-slam',1.5);m.click(0,-4).sub(0,0,200,55,.6).rec(F+'cannon_01.ogg',0,-1,.8).rec(B+'metal_hit_04.ogg',0,-4,.6).rec(S+'gong_02.ogg',.004,-3,.62).rec(S+'gong_01.ogg',.01,-7,.5).rec(B+'rock_falling_03.ogg',.12,-11,.8).rec(K+'roar_03.ogg',.16,-7,.62,drive=2.5,hp=120);m.verb(1.1,.3).out(-1.5,1.8)
# --- 敵の全体攻撃(巻貝ホルン・水): 笛のうなり → 波 → 3体へ順に
m=M('foe-horn',1.0)
for f,d in((147,0),(220,-3),(294,-6)):m.tone(0,[f,f*1.006],.8,d-3,.035,.42,.006,saw=7)
m.x=filt(m.x,120,2600);m.whoosh(.15,.15,.3,-5,350,1500).rec(W+'loop_water_01.ogg',.0,-12,.9,dur=.5,r=.3);m.verb(.8,.25).out(-3)
for i,(sp,h) in enumerate((('splash_14.ogg','hit_08.ogg'),('splash_12.ogg','hit_06.ogg'),('splash_08.ogg','hit_08.ogg'))):
    p=1-.07*i;m=M(f'foe-hit-{i+1}',.75);m.click(0,-8).sub(0,-1,210*p,66*p,.34).rec(B+h,0,-2,.85*p).rec(W+sp,0,-2,.85*p,r=.15).rec(B+'metal_hit_02.ogg',.003,-5,.9*p).rec(W+'splash_02.ogg',.0,-3,1.1*p,r=.2).rec(W+'splash_13.ogg',.09,-13,p);m.verb(.5,.18).out(-1.5,1.6)
# --- 光線(レイ): 溜め → 放つ → 当たり続ける → はじける
def beam(v,big):
    p=1+.045*v
    m=M(f'beam-charge{"-big" if big else ""}-{v+1}',.42 if big else .2);L=.385 if big else .165
    m.tone(0,[520*p,783*p,1046*p],L,-5,L*.8,9,g=.9,saw=3).whoosh(L-.02,L-.03,.02,-4,700,3800);m.sparks(0,L,14 if big else 6,-10,2400,6000,.03,.7)
    if big:m.rec(E_+'chargestart.ogg',0,-12,1.5,hp=300,dur=L)
    m.gate(L-(.03 if big else .004),8).out(-6 if big else -8)
    D=.52 if big else .47;m=M(f'beam-fire{"-big" if big else ""}-{v+1}',D+.12)
    m.click(0,-3,1800,14).rec(F+'cannon_05.ogg',0,-4,1.25*p).sub(.0,-3,320,90,.25)                       # 放つ
    n=int(D*SR);u=np.arange(n)/SR;car=np.zeros(n)
    for f in (174*p,175.4*p,348*p,523*p,699*p):car+=((u*f*(1+.05*np.exp(-u/.03)))%1-.5)
    car=filt(car,220,4200);nz=filt(RNG.normal(size=n),1800,7500);trem=.72+.28*np.sin(2*np.pi*31*u)
    x=(car/np.abs(car).max()+.5*nz/np.abs(nz).max())*trem*np.minimum(1,u/.006)*np.exp(-u/.9);m.add(fade(x,.001,.03),0,-5)
    for k,t in enumerate(np.arange(.035,D-.05,.1)):m.sub(t,-7,260,110,.1).rec(B+('hit_10.ogg','hit_03.ogg')[k%2],t,-7,1+.05*k,dur=.09)  # 当たり続ける
    m.verb(.3,.12).out(-3,1.5)
    m=M(f'beam-burst{"-big" if big else ""}-{v+1}',1.15 if big else .85)
    m.click(0,-2).sub(0,0,230*p,60,.5 if big else .34).rec('explosion-0/explosion.wav',0,-3,(.85 if big else 1.15)*p,r=.3).rec(R+'spell_01.ogg',0,-3,p).rec(B+'glass_breaking_04.ogg',.012,-9,.8*p)
    if big:m.rec(F+'cannon_01.ogg',0,-2,.9).rec(E_+'hit.ogg',.0,-7,1.1,dur=.9,r=.4)
    m.sparks(.03,.55 if big else .32,22 if big else 11,-13);m.verb(.9 if big else .5,.28 if big else .2).out(-1.5,1.9 if big else 1.5)
for v in(0,1):beam(v,False)
beam(0,True)
# --- 噛みつき(会心)
m=M('bite-growl',.6);m.rec(K+'monster_06.ogg',0,-2,.85,drive=3,dur=.52,r=.2).rec(K+'roar_03.ogg',.05,-4,.9,drive=2,r=.2);m.out(-6)
m=M('bite-dash',.36);m.whoosh(.2,.2,.14,0,350,2400).rec('swishes-sound-pack/swish-9.wav',.2,-3,.7,align='pk');m.gate(.33,30).out(-5)
m=M('bite-hit-1',1.0);m.click(0,-1).rec(B+'wood_hit_03.ogg',0,-2,1.2).rec(B+'wood_breaking_03.ogg',.004,-4,.9).rec(B+'hit_01.ogg',0,1,.75).rec(B+'breaking_02.ogg',.0,-2,.9).sub(0,0,220,58,.42).rec(K+'eat_02.ogg',.02,-5,.7).rec(K+'eat_04.ogg',.05,-8,.8).rec(B+'rock_breaking_01.ogg',.03,-9,.9);m.verb(.6,.2).out(-1.5,2)
m=M('bite-release',.4);m.rec(K+'eat_03.ogg',0,-3,.8).whoosh(.06,.06,.18,-4,500,1800);m.out(-9)
# --- 会心で当たりに重ねる1枚(どの技にも)
m=M('crit-ring',1.3);m.rec(F+'bang_01.ogg',0,-2,.85).rec(B+'metal_hit_04.ogg',0,-4,.9).tone(0,[1174,1760,2349],1.1,-10,.002,.3).tone(0,[587,881],.9,-9,.002,.22,saw=4);m.sub(0,-2,170,50,.6).sparks(.05,.7,18,-15,2600,7000);m.verb(1.1,.25).out(-3,1.6)
# --- ツバはき(水のとどめ)
m=M('spit-gather',.5);m.rec(W+'bubble_01.ogg',.0,-3,.9).rec(W+'slime_09.ogg',.12,-4,1).whoosh(.44,.3,.03,-7,350,1500);m.gate(.465,15).out(-7)
m=M('spit-shoot',.34);m.rec(K+'spit_01.ogg',0,0,1.05,dur=.25).rec(W+'splash_10.ogg',0,-3,1.1).sub(0,-5,380,140,.12).whoosh(.1,.1,.08,-6,600,2600);m.out(-4)
m=M('water-hit-1',1.1);m.click(0,-5).rec(W+'splash_02.ogg',0,0,.75,r=.2).rec(W+'splash_03.ogg',0,-2,.9).rec(W+'slime_04.ogg',0,-3,.8).rec(B+'hit_08.ogg',0,-1,.8).sub(0,0,240,56,.45).rec(W+'splash_13.ogg',.11,-10,.9).rec(W+'bubble_03.ogg',.25,-15,1.1);m.verb(.7,.2).out(-1.5,1.8)
# --- 撃破: 震えながら白くなる(0.6秒)→ 静けさ → はじける
m=M('ko-rise',.68);L=.6;m.rec(S+'gong_01.ogg',L,-3,.8,rev=True,align='pk',hp=300).tone(0,[392,587,784],L,-6,L*.9,9,.02,3,g=1.0).whoosh(L,L-.02,.03,-5,400,4200)
for i in range(9):m.sub(L*(1-(1-i/9)**1.5),-17+1.3*i,240+18*i,120,.07)
m.gate(.6,10).out(-5)
m=M('ko-burst',1.9);m.click(0,0).sub(0,0,210,46,.9).rec('mechanical-explosion/mechanical_explosion.ogg',0,-1,.9).rec(F+'fw_03.ogg',.0,-2,.85).rec(B+'glass_breaking_06.ogg',.02,-8,.8).tone(.02,[784,1174,1568,2349],1.7,-9,.004,.45);m.sparks(.08,1.2,40,-13,2000,7000,.07);m.verb(1.4,.25).out(-1,2)
json.dump({k:[{ 'file':f,'pack':IDX[f]['pack'],'author':IDX[f]['author'],'license':IDX[f]['license'],'page':IDX[f]['pageUrl']} for f in sorted(v)] for k,v in USED.items()},open(OUT+'/sources.json','w'),ensure_ascii=False,indent=1)
