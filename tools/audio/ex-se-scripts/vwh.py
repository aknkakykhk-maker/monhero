from cmpvid import *
st=[(19.506+.2182*i,'su-step',-4) for i in range(8)]+[(20.845,'su-appear',0)]
C=[('ビークエ 小ボスを倒した','bq-battle-end.mp4',4.0,4.4,None),('ビークエ クエストクリア','bq-quest-clear.mp4',7.7,5.0,None),
('ダンジョン 強化を選ぶ','dg.webm',14.9,2.0,[(15.37,'su-use',0)]),('ダンジョン 帰還','dg.webm',18.0,2.4,[(18.42,'su-success',0)]),('ダンジョン 踏破','dg.webm',22.9,3.2,[(23.216,'su-win',0)]),('ダンジョン 力尽きた','dg.webm',28.0,2.8,[(28.274,'su-lose',0)]),
('マルチ 曲の抽選','mu.webm',19.3,3.0,st),('マルチ 始まる前','mu.webm',23.1,3.3,[(23.43+i,'su-drum',-4) for i in range(3)]),
('プレイヤーランクが上がった','rk.webm',11.4,3.6,[(12.135,'su-impact',0),(12.385,'su-great',0)]),('タクティクス 倒れた → 起き上がった','tc.webm',66.7,4.0,[(67.34,'su-fail',0),(68.89,'su-levelup-s',0)])]
y=[];pk=[]
for t,mv,s,sec,ev in C:
    n=int(sec*30);z=np.zeros((int(n/30*SR),2),np.float32)
    if ev is None:
        p=subprocess.run(['ffmpeg','-v','error','-ss',str(s),'-t',str(sec),'-i',B+mv,'-vn','-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout;a=np.frombuffer(p,np.float32).reshape(-1,2)[:len(z)];z[:len(a)]+=a
    else:
        for q,nm,db in ev:
            x=snd(('kit',nm));i=int((q-s)*SR);w=x[:max(0,len(z)-i)];z[i:i+len(w)]+=w*10**(db/20)
    f=int(.2*SR);z[-f:]*=np.linspace(1,0,f)[:,None];pk.append((t,round(float(np.abs(z).max()),2),round(float(L.measure(z)[0]),1)));y.append(z)
print(pk);y=np.concatenate(y);b=L.load('monster-hero/audio/bgm-home-2.mp3',20,len(y)/SR+1)[:len(y)];y[:len(b)]+=b*10**(-13/20);y=X.soft(y,.9,.75)
raw=B+'wh.f32';open(raw,'wb').write(y.astype(np.float32).tobytes());W,H=390,900
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','390x900','-r','30','-i','-','-f','f32le','-ar',str(SR),'-ac','2','-i',raw,'-c:v','libx264','-preset','veryfast','-crf','25','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',B+'where.mp4'],stdin=subprocess.PIPE)
for k,(t,mv,s,sec,ev) in enumerate(C):
    h=Image.new('RGB',(W,56),(16,18,30));ImageDraw.Draw(h).text((195,28),'%d %s'%(k+1,t),font=FN(22 if len(t)<15 else 19),fill=(255,214,90),anchor='mm');h=h.tobytes()
    for fr in frames(mv,s,sec,None):p.stdin.write(h+fr.tobytes())
p.stdin.close();p.wait();os.remove(raw);print(len(y)/SR)
