import json,numpy as np,subprocess,os,sys
S=os.environ['WORK']+'/';R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';TP=R+'beatquest-table.json';T=json.load(open(TP));SR=44100;C={}
def rd(n,v=1):
    n=n.replace('{n}',str(v))
    if n not in C:
        c=[S+f'kit/bt2/{n[4:]}.mp3'] if n.startswith('bt2:') else [S+f'bq/se/{n}.mp3',R+f'layers/{n}.mp3'];p=[q for q in c if os.path.exists(q)][0]
        x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float);C[n]=x
    return C[n]
def mk(k,lv,v=1,extra=()):
    L=T['lv'][lv];d=L['kind']+T['kindDb'].get(k,0);E=T['kindElem'];x=np.zeros(SR*3)
    A=[(a[1],a[2],a[3]+d) for a in T['kind'].get(k,[])] or [(E['big' if lv==3 else 'small'][k],-20,d)]+[(a[1],a[2],a[3]+d) for a in E['under']]
    A+=[(a[1],a[2],a[3]) for a in L['add']]+list(extra)
    for n,o,g in A:
        a=rd(n,v);i=int(o*SR/1000);a=a[-i:] if i<0 else a;i=max(0,i);a=a[:len(x)-i];x[i:i+len(a)]+=a*10**((g+T['master'])/20)
    return x
lv=lambda x:20*np.log10(np.sqrt((x[:6615]**2).mean()))
ks=list(T['kind'])+list(T['kindElem']['small'])
if '--fit' in sys.argv:
    T['kindDb']={};b={k:np.mean([lv(mk(k,1,v)) for v in(1,2)]) for k in ks};m=np.median(list(b.values()));T['kindDb']={k:round(float(np.clip(m-v+(2 if k in('quake','bomb','blast') else -2 if k in('gas','heart') else 0),-6,4)),1) for k,v in b.items()};json.dump(T,open(TP,'w'),ensure_ascii=False,indent=1);print('種類ごとの調整',T['kindDb'])
f=np.fft.rfftfreq(SR*3,1/SR);g=1/(1+(400/np.maximum(f,1))**4);pk=0;low=(0,'');bad=[]
for k in ks:
    last=-99
    for l in range(4):
        x=mk(k,l);P=np.abs(np.fft.rfft(x))**2;q=10*np.log10((P*g).sum()/P.sum());low=min(low,(q,k));pk=max(pk,np.abs(x).max());r=lv(x)
        if r<last+.8:bad.append((k,l,round(r-last,1)))
        last=r
big=[(a[1],a[2],a[3]) for a in T['crit']];pc=max((np.abs(mk(k,3,1,big)).max(),k) for k in ks)
print('種類',len(ks),'山 %.2f / 会心を足した山 %.2f(%s)'%(pk,*pc),'小さいスピーカー最大 %.1fdB(%s)'%low,'段が上がらない',bad)
# 似すぎていないか: 種類どうしの音色の近さ
V={k:np.log10(np.array([(np.abs(np.fft.rfft(rd(T['kind'][k][0][1])[:13230],SR))[int(a):int(a*1.5)]**2).sum() for a in 100*1.5**np.arange(12)])+1e-9) for k in T['kind']};V={k:(v-v.mean())/v.std() for k,v in V.items()}
c=sorted([(round(float((V[a]*V[b]).mean()),2),a,b) for a in V for b in V if a<b],reverse=True);print('音色が近い組',c[:6])
