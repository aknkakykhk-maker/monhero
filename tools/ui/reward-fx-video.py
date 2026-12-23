import os,subprocess,sys,bisect
from PIL import Image,ImageDraw,ImageFont
# 見本の動画をまとめる: python3 tools/ui/reward-fx-video.py <コマと音のフォルダ> <出す mp4> <日本語の字の ttf> <場面,場面,…>
# フォルダの中身: now-gift/ new-gift/ …(reward-fx-sample.js shoot)と snd/(reward-fx-sound.js)。音は新しい側だけに付く
O,out,font=sys.argv[1:4]
F=lambda n:ImageFont.truetype(font,n)
W,H=1080,1330;PW,PH=510,1104
ALL={'gift':('ふつう','ギフトの一括受け取り(毎日)','「閉じる」を押すまで進めない','読んだころに消える・押せばすぐ消える',5200),'buy':('ふつう','マーケットで買った','窓が閉じるだけ','買った物と数が出る',3200),'level':('うれしい','ブリーダーLvが上がった','閉じるまでに2回押す','1回押せば閉じる・3秒で消える',3400),'bond':('うれしい','助手の仲良し度が上がった','閉じるまでに2回押す','もらった物を石の札で見せる',3200),'first':('特別','難易度をはじめてクリア','ふだんの勝ちと同じ画面','足元に円盤石の台とかけらを残す',5200),'disc':('特別','円盤石を買って生まれる','いまの演出','仮の形(神殿の再生に合わせる予定)',5000),'phase-train':('バトルの合間','WAVEのあとの強化','約2.8秒','約2.2秒(読める時間は同じ)',3300),'phase-ally':('バトルの合間','供モンの加入','約2.6秒','約2.1秒(読める時間は同じ)',3100),'phase-skill':('バトルの合間','固有技の強化','約2.2秒','約1.9秒(読める時間は同じ)',2700)}
seg=[(k,)+ALL[k] for k in sys.argv[4].split(',')]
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
    inp+=['-i',f'{O}/snd/{s[0]}.webm'];fl.append(f'[{i+1}:a]aresample=48000,volume=22dB,afade=t=in:d=0.05,adelay={round(starts[i]*1000)}:all=1[a{i}]')
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',O+'/v.mp4',*inp,'-filter_complex',';'.join(fl)+';'+''.join(f'[a{i}]' for i in range(len(seg)))+f'amix={len(seg)}:normalize=0,alimiter=limit=0.8,apad[a]','-map','0:v','-map','[a]','-t',str(dur),'-c:v','copy','-c:a','aac','-b:a','128k','-movflags','+faststart',out],check=True)
print(dur,starts,os.path.getsize(out))
