import json,subprocess,numpy as np
from PIL import Image,ImageDraw,ImageFont
B='/tmp/claude-0/s/714829606722/scratchpad/voice/';SR=48000;FN=lambda n:ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',n);FACE='/home/user/monhero/monster-hero/images/assistant/face/%s_excited.PNG'
def ld(f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).reshape(-1,2).copy()
def lufs(y):
    r=subprocess.run(['ffmpeg','-hide_banner','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','apad=pad_dur=1,ebur128','-f','null','-'],input=y.astype(np.float32).tobytes(),capture_output=True).stderr.decode();return float([l for l in r.split('\n') if ' I:' in l][-1].split()[1])
AT={'fc':.3,'ae':.4,'am':.5}
def frames(n,sec):   # お祝いの画面が出た所から
    j=json.load(open(B+'rec/%s.json'%n));p=subprocess.run(['ffmpeg','-v','error','-i',B+'rec/%s.webm'%n,'-vf','fps=30,scale=78:169,format=gray','-f','rawvideo','-'],capture_output=True).stdout
    v=np.frombuffer(p,np.uint8).reshape(-1,169,78).astype(float);g=(j['cel']-j['T0'])/1000;m=v.mean((1,2));lo=int((g-1.6)*30);d=np.abs(np.diff(v[lo:lo+90],axis=0)).mean((1,2));c=(lo+1+int(np.argmax(d>7)))/30
    print(n,'記録',round(g,2),'絵の切り替わり',round(c,2));q=subprocess.run(['ffmpeg','-v','error','-ss','%.3f'%c,'-t','%.2f'%(sec+.3),'-i',B+'rec/%s.webm'%n,'-vf','fps=30,scale=390:844','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    a=np.frombuffer(q,np.uint8).reshape(-1,844,390,3);return a[np.minimum(np.arange(int(sec*30)),len(a)-1)]
def fan(t):
    f=ld(B+'fan-%s-0.webm'%t);return f[np.argmax(np.abs(f).max(1)>.02):]
def mix(t,who,k,d,sec):
    y=np.zeros((int(sec*SR),2))
    def put(x,s):i=int(s*SR);x=x[:len(y)-i];y[i:i+len(x)]+=x
    put(fan(t),0);put(ld(B+d+'/voice-result2-%s_%s_%d.mp3'%(who,t,k)),AT[t])
    if t!='fc':put(ld(B+d+'/voice-fx-%s.mp3'%t),AT[t])
    F=int(.15*SR);y[-F:]*=np.linspace(1,0,F)[:,None];return y
P=[('mua','myua','みゅあ','BRAND NEW SKY・「またね」のあとで'),('kiki','kiki','きき','全部必殺技でつ・綺季一閃'),('momosuke','momosuke','ももすけ','きみ待ち♡ループ・だって、すきだもん…'),('atsu','atsu','あつ','Beyond the Same Sky'),('erubin','erubin','えるびん','Desert Crown'),('dra','dra','ドラ',''),('kyuko','kyuko','きゅうこ',''),('sorashido','sorashido','ソラシド','')]
def head(face,name,tag,sub,col):
    h=Image.new('RGB',(390,96),(16,18,30));d=ImageDraw.Draw(h)
    f=Image.open(FACE%face).convert('RGBA').resize((80,80));h.paste(f,(8,8),f);d.text((100,30),name,font=FN(25),fill=(255,255,255),anchor='lm');d.rounded_rectangle((262,12,380,48),10,fill=col);d.text((321,30),tag,font=FN(20),fill=(10,12,20),anchor='mm')
    n=15
    while FN(n).getlength(sub)>280:n-=1
    d.text((100,70),sub,font=FN(n),fill=(190,200,220),anchor='lm');return h.tobytes()
if __name__=='__main__':
    seg=[];au=[];S=3.0;am=frames('mua-am',S);V=(('arr1','前','前のアレンジ',(150,190,230)),('lv1','高い','ア 高い',(255,214,90)),('lv2','もっと高い','イ もっと高い',(255,140,110)))
    for w,fc,nm,song in P:
        for d,tg,sub,col in V:seg.append((head(fc,nm,tg,sub+' / ALL MARVELOUS',col),am));au.append(mix('am',w,1,d,S))
    for d,tg,sub,col in V[1:]:
        for t,l in(('fc','FULL COMBO'),('ae','ALL EXCELLENT'),('am','ALL MARVELOUS')):
            q=3.0 if t=='am' else 2.4;seg.append((head('myua','みゅあ',tg,l+'(2本目の声)',col),frames('mua-'+t,q)));au.append(mix(t,'mua',2,d,q))
    y=np.concatenate(au);print('秒',len(y)/SR,'山',[round(float(np.abs(a).max()),2) for a in au]);y=np.tanh(np.clip(y,-1.5,1.5)*1.0) if np.abs(y).max()>1 else y;open(B+'v.f32','wb').write(y.astype(np.float32).tobytes())
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','390x940','-r','30','-i','-','-f','f32le','-ar',str(SR),'-ac','2','-i',B+'v.f32','-c:v','libx264','-preset','veryfast','-crf','26','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',B+'voices2.mp4'],stdin=subprocess.PIPE)
    for h,F in seg:
        for fr in F:p.stdin.write(h+fr.tobytes())
    p.stdin.close();p.wait()
