import numpy as np,subprocess
SR=44100
def rd(p):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
# bt/… = OK済みの音(頭0.02秒が当たりなので、その分早く置く) / se/… = 今回重ねる音
h=.02
B=[(.07,'bt2/x-raid-gong',0),(2.456,'bt2/p-sing',0),(2.622-h,'bt2/enemy-big',0),
(4.956-h,'bt2/p-beam',0),(5.456-h,'bt2/h-holy',0),
(8.056-.66,'bt2/c-strike',-1),(8.056-h,'bt2/p-bite',0),(8.056-h,'bt2/crit',-1),
(10.456-.66,'bt2/c-water',-1),(10.256-h,'bt2/p-shoot',-3),(10.456-h,'bt2/b-water',0),(10.456-h,'bt2/crit',-2),(10.876,'bt2/x-bt-ko',0),(11.416,'bt2/x-raid-boom-big',-3),
(13.122-.66,'bt2/c-holy',-1),(13.122-h,'bt2/p-beam',0),(13.656-h,'bt2/b-holy',0)]
C=[(.07,'se/boss-rise',-7),(.356,'se/boss-slam',0),
(2.456,'bt2/p-sing',-3),(2.456,'se/foe-horn',-8),(2.622-h,'bt2/enemy-big',-3),(2.622,'se/foe-hit-1',-4),(2.667,'se/foe-hit-2',-5),(2.712,'se/foe-hit-3',-5),
(4.79,'se/beam-charge-1',-8),(4.956-h,'bt2/p-beam',-2),(4.956,'se/beam-fire-1',-9),(5.456-h,'bt2/h-holy',0),(5.456,'se/beam-burst-1',-2),
(7.29,'se/bite-growl',-9),(7.66,'se/bite-dash',-7),(8.056-h,'bt2/p-bite',0),(8.056-h,'bt2/crit',-3),(8.056,'se/bite-hit-1',-2),(8.056,'se/crit-ring',-9),(8.42,'se/bite-release',-7),
(9.79,'se/spit-gather',-9),(10.256-h,'bt2/p-shoot',-6),(10.256,'se/spit-shoot',-7),(10.456-h,'bt2/b-water',-2),(10.456-h,'bt2/crit',-5),(10.456,'se/water-hit-1',-3),(10.85,'se/ko-rise',-9),(11.489,'bt2/cb-finish',-7),(11.489,'se/ko-burst',-1),
(12.735,'se/beam-charge-big-1',-8),(13.122-h,'bt2/p-beam',-2),(13.122,'se/beam-fire-big-1',-8),(13.656-h,'bt2/b-holy',0),(13.656,'se/beam-burst-big-1',-1)]
CUT=[(.03,1.45),(2.42,3.66),(4.72,6.1),(7.24,9.1),(9.77,12.36),(12.72,14.26)]
H=[.356,2.622,5.456,8.056,10.456,11.489,13.656]
def lvl(x,t):
    s=x[int((t-.03)*SR):int((t+.17)*SR)];return 20*np.log10(np.sqrt((s[:len(s)//2205*2205].reshape(-1,2205)**2).mean(1)).max()+1e-9)
cache={}
def mix(T,out,target):
    x=np.zeros(int(16*SR))
    for t,n,g in T:
        a=cache.setdefault(n,rd(n+'.mp3'));i=int(t*SR);a=a[:len(x)-i];x[i:i+len(a)]+=a*10**(g/20)
    x*=10**((target-np.mean([lvl(x,t) for t in H]))/20)
    c=10**(-2.5/20);k=.72*c;over=np.mean(np.abs(x)>k)*100;y=np.where(np.abs(x)>k,np.sign(x)*(k+(c-k)*np.tanh((np.abs(x)-k)/(c-k))),x)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','pcm_s16le',out],input=y.astype(np.float32).tobytes(),check=True)
    f=lambda s:(np.abs(np.fft.rfft(s))**2,np.fft.rfftfreq(len(s),1/SR))
    print(out,'抑えた割合%.2f%%'%over,'当たり',[round(lvl(y,t)) for t in H])
    for n,(a,b) in zip(('ボス','敵','レイ','会心','とどめ','レイ96'),CUT):
        s=y[int(a*SR):int(b*SR)];P,F=f(s);T_=P.sum();g=1/(1+(400/np.maximum(F,1))**4)
        print('  ',n,'小さいスピーカー%.1fdB'%(10*np.log10((P*g).sum()/T_)),'芯2-5k %.0f%%'%(100*P[(F>2000)&(F<5000)].sum()/T_),'低150-400 %.0f%%'%(100*P[(F>150)&(F<400)].sum()/T_))
mix(B,'okay.wav',-11.5);mix(C,'new.wav',-11.5)
