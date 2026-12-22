# 前→後の動画を作る共通の道具。clips = [(題, 動画, 始まり秒, 長さ秒, 切り抜き, [(時刻秒, 前, 後, dB)])] / 前・後 = (フォルダ, 名前)か None
from secmp import *
from PIL import Image,ImageDraw,ImageFont
import os,glob
B='/tmp/claude-0/s/714829606722/scratchpad/se/';P='../../..'+B;FN=lambda n:ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',n)
def snd(r):
    if r is None:return None
    d,n=r;return np.frombuffer(open(B+'syn/%s.f32'%n,'rb').read(),np.float32).reshape(-1,2).copy() if d=='syn' else L.load(P+'%s/se-%s.mp3'%(d,n),0,None)
def frames(mv,st,sec,crop):
    p=subprocess.run(['ffmpeg','-v','error','-ss',str(st),'-t',str(sec+.2),'-i',B+mv,'-vf','fps=30,'+(('crop=%s,'%crop) if crop else '')+'scale=390:844:force_original_aspect_ratio=decrease,pad=390:844:(ow-iw)/2:(oh-ih)/2','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE).stdout
    a=np.frombuffer(p,np.uint8).reshape(-1,844,390,3);n=int(sec*30);return a[np.minimum(np.arange(n),len(a)-1)]
def make(clips,out,bgm,labs=('前','後')):
    y=[];vid=[];ld={0:[],1:[]};pk=[]
    for t,mv,st,sec,crop,ev in clips:
        n=int(sec*30);F=frames(mv,st,sec,crop)
        for new in(0,1):
            z=np.zeros((int(n/30*SR),2),np.float32)
            for q,a,b,db in ev:
                x=snd(b if new else a)
                if x is None:continue
                i=int(max(0,q)*SR);w=x[:max(0,len(z)-i)];z[i:i+len(w)]+=w*10**(db/20)
            f=int(.18*SR);z[-f:]*=np.linspace(1,0,f)[:,None];y.append((new,z));ld[new].append(z);pk.append(round(float(np.abs(z).max()),2));vid.append((t,new,F))
    l=[L.measure(np.concatenate(ld[k]))[0] for k in(0,1)];g=10**((l[1]-l[0])/20);y=np.concatenate([X.soft(a*g,.9,.7) if not n else a for n,a in y])
    b=L.load('monster-hero/audio/'+bgm,20,len(y)/SR+1)[:len(y)];y[:len(b)]+=b*10**(-10.5/20);y=X.soft(y,.9,.75);print(out,'前',round(l[0],1),'後',round(l[1],1),'山',pk,'秒',round(len(y)/SR,1))
    raw=B+out+'.f32';open(raw,'wb').write(y.astype(np.float32).tobytes());W,H=390,900
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','%dx%d'%(W,H),'-r','30','-i','-','-f','f32le','-ar','44100','-ac','2','-i',raw,'-c:v','libx264','-preset','veryfast','-crf','25','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',B+out+'.mp4'],stdin=subprocess.PIPE)
    for t,new,F in vid:
        h=Image.new('RGB',(W,56),(16,18,30));d=ImageDraw.Draw(h);d.rounded_rectangle((8,8,96,48),10,fill=(255,214,90) if new else (150,190,230));d.text((52,28),labs[new],font=FN(24),fill=(10,12,20),anchor='mm');d.text((110,28),t,font=FN(22 if len(t)<13 else 18),fill=(255,246,220),anchor='lm');h=np.asarray(h).tobytes()
        for fr in F:p.stdin.write(h+fr.tobytes())
    p.stdin.close();p.wait();os.remove(raw)
