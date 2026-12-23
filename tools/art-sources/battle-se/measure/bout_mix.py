import os
import json,numpy as np,subprocess,sys
SR=44100;S=os.environ['WORK']+'/';T=json.load(open(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/monsuc-table.json'));J=json.load(open(S+'ms/sound-times.json'));DUR=31.23
def rd(p):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
EV=[];cnt={}
def put(t,n,g):
    if '{n}' in n:cnt[n]=cnt.get(n,0)+1;n=n.replace('{n}',str((cnt[n]-1)%2+1))
    EV.append((t,n,g))
def row(q,L):
    for a,n,o,g in L:
        if a=='multi':
            for i,x in enumerate(q['multi']):put((q['at']+q['hit']+x+o)/1000,n.replace('{m}',str(i%3+1)),g)
        elif a in('mid','last'):
            M=q['multi'] or [0]
            for x in(M[:-1] if a=='mid' else M[-1:]):put((q['at']+q['hit']+x+o)/1000,n,g)
        elif a=='stick':
            for i,x in enumerate((q.get('stick') or [])[0:3:2]):put((q['at']+x+o)/1000,n,g-5*i)
        elif q.get(a) is not None:put((q['at']+q[a]+o)/1000,n,g)
for q in J['times']:
    t=T['tech'][q['name']];row(q,t['go']);r=q['res']
    if q['big']:row(q,T['big'])
    if r in('evade','guard'):row(q,T[r])
    else:row(q,t['land'])
    if q['crit']:row(q,T['crit'])
    if q['fin']:
        row(q,T['fin']['mochi' if q['name'] in('モッチ砲','大モッチ砲','超モッチ砲') else 'any']);row(q,T['fin']['down']['rock' if q['d']==1 else 'soft'])
for t,n in((.25,'step-mochi'),(.40,'step-mochi'),(.55,'step-mochi'),(.66,'step-rock'),(1.01,'step-rock'),(1.78,'fight'),(1.78,'fight2'),(1.85,'fightCrowd'),(3.38,'hop'),(3.62,'stepHop'),(3.85,'land'),(9.10,'guardSet'),(11.81,'blow'),(12.10,'blowHit'),(12.12,'blowSpin'),(12.53,'fall'),(12.93,'charge'),(13.48,'hop'),(13.95,'land'),(18.08,'hop'),(18.55,'land'),(26.97,'ko'),(27.0,'koCrowd'),(29.30,'win')):put(t,*T['etc'][n])
c={};x=np.zeros(int(DUR*SR))
def path(n):
    a,_,b=n.partition(':');return S+(f'kit/bt2/{b}.mp3' if a=='bt2' else f'kit/bt2/{a}-{b}.mp3') if b else S+f'ms/se/{n}.mp3'
for t,n,g in EV:
    a=c.setdefault(n,rd(path(n)));i=int(t*SR)
    if i<0:a=a[-i:];i=0
    a=a[:len(x)-i];x[i:i+len(a)]+=a*10**(g/20)
# 観客のざわめき: つなげて敷き、会心と大技の放つ直前だけ引く
b=rd(S+'ms/se/crowd-bed.mp3')[:int(10*SR)];b=np.tile(b,4)[:len(x)];e=np.ones(len(x));f=int(.05*SR)
for q in J['times']:
    if q['crit'] or q['fin']:
        a=int((q['at']+q['release']-90)/1000*SR);z=int((q['at']+q['hit'])/1000*SR);e[a:z]=.1;e[a-f:a]=np.linspace(1,.1,f);e[z:z+4*f]=np.linspace(.1,1,4*f)
e[:SR//2]*=np.linspace(0,1,SR//2)
bed=b/np.sqrt((b**2).mean())*10**(float(sys.argv[2])/20)*e
song=rd(os.environ['REPO']+'/monster-hero/audio/bgm-battle-ichika.mp3')[:len(x)]*10**(-10.4/20)
g=10**(float(sys.argv[1])/20);x=x*g
def lim(y):c_=10**(-2.2/20);k=.7*c_;o=np.abs(y)>k;return np.where(o,np.sign(y)*(k+(c_-k)*np.tanh((np.abs(y)-k)/(c_-k))),y),o.mean()*100
old=rd(S+'ms/old.wav')[:len(x)];old=np.pad(old,(0,len(x)-len(old)))
for n,y in(('old_m',old+song),('new_m',x+bed+song),('new_se',x),('bed',bed),('song',song)):
    z,o=lim(y);subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','pcm_s16le',S+f'ms/{n}.wav'],input=z.astype(np.float32).tobytes(),check=True);
    if n[4:]!='' or n in('old_m',):print(n,'抑えた割合%.2f%%'%o)
def lv(y,t):s=y[int((t-.02)*SR):int((t+.2)*SR)];return round(20*np.log10(np.sqrt((s[:len(s)//2205*2205].reshape(-1,2205)**2).mean(1)).max()+1e-9))
H=dict(もちき=4.38,でこぴん=6.33,ガード=10.32,落ちる=12.53,さくら=14.94,のびーる=16.66,会心=19.25,爆ぜる=19.68,大爆発=25.14,落下=26.05,KO=26.97)
print('今',{k:lv(old,t) for k,t in H.items()});print('新',{k:lv(lim(x)[0],t) for k,t in H.items()})
json.dump(sorted(EV),open(S+'ms/events.json','w'))
