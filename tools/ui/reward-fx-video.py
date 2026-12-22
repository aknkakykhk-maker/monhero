import os,subprocess,sys,bisect
from PIL import Image,ImageDraw,ImageFont
# 見本の動画をまとめる: python3 tools/ui/reward-fx-video.py <コマと音のフォルダ> <出す mp4> <日本語の字の ttf>
# フォルダの中身: now-gift/ new-gift/ …(reward-fx-sample.js shoot)と snd/(reward-fx-sound.js)。音は新しい側だけに付く
O,out,font=sys.argv[1:4]
F=lambda n:ImageFont.truetype(font,n)
W,H=1080,1330;PW,PH=510,1104
seg=[('gift','ふつう','ギフトの一括受け取り(毎日)','「閉じる」を押すまで進めない','0.5秒でそろい、ひとりでに消える',2700),('level','うれしい','ブリーダーLvが上がった(ときどき)','閉じるまでに2回押す','円盤石が1目盛り灯る・1回押せば閉じる',3400),('special','特別','難易度をはじめてクリア(大きな節目)','ふだんの勝ちと同じ画面','円盤石に主役が立ち、開いた難易度を見せる',4200)]
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-c:v','libx264','-crf','20','-preset','fast','-pix_fmt','yuv420p',O+'/v.mp4'],stdin=subprocess.PIPE)
starts=[];n=0
for id,tier,what,cn,cw,L in seg:
    base=Image.new('RGB',(W,H),'#f4f1e8');d=ImageDraw.Draw(base)
    d.text((24,16),tier,font=F(44),fill='#8a3b12');x=24+d.textlength(tier,font=F(44))+22;d.text((x,30),what,font=F(30),fill='#222')
    for k,(t,c) in enumerate((('いま',cn),('新しい',cw))):
        X=20+k*(PW+20);d.text((X,84),t,font=F(32),fill='#222');d.text((X,130),c,font=F(23),fill='#555')
    src=[]
    for s in ('now','new'):
        dd=f'{O}/{s}-{id}';ts=sorted(int(f[:5]) for f in os.listdir(dd) if f.endswith('.jpg'));src.append((dd,ts))
    starts.append(n/30);frames=round((L+900)/1000*30);last=[None,None];cache=[None,None]
    for i in range(frames):
        t=min(i*1000/30,L)
        for k,(dd,ts) in enumerate(src):
            j=max(0,bisect.bisect_right(ts,t)-1)
            if last[k]!=j:
                last[k]=j;base.paste(Image.open(f'{dd}/{ts[j]:05d}.jpg').convert('RGB').resize((PW,PH),Image.LANCZOS),(20+k*(PW+20),172))
        p.stdin.write(base.tobytes());n+=1
p.stdin.close();p.wait()
dur=n/30;inp=[];fl=[]
for i,s in enumerate(seg):
    inp+=['-i',f'{O}/snd/{s[0]}.webm'];fl.append(f'[{i+1}:a]aresample=48000,volume=33dB,afade=t=in:d=0.05,adelay={round(starts[i]*1000)}:all=1[a{i}]')
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',O+'/v.mp4',*inp,'-filter_complex',';'.join(fl)+';[a0][a1][a2]amix=3:normalize=0,alimiter=limit=0.8,apad[a]','-map','0:v','-map','[a]','-t',str(dur),'-c:v','copy','-c:a','aac','-b:a','128k','-movflags','+faststart',out],check=True)
print(dur,starts,os.path.getsize(out))
