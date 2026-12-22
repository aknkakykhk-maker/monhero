# apoc-shoot.js のコマを、いま → 新しい(音つき) → 2回目からの短い形と動きを減らす設定 の順にまとめる。 python3 apoc-video.py <作業> <出す先.mp4>
import sys,json,os,subprocess,shutil
from PIL import Image,ImageDraw,ImageFont
W,OUT=sys.argv[1:3];R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../..'));w,h,T,G,F=520,1126,64,20,30
ft='/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf';f1=ImageFont.truetype(ft,30)
J={m:json.load(open(f'{W}/{m}.json')) for m in('now','new','short','calm')};fr=lambda m,k:Image.open(f'{W}/{m}/{max(0,min(J[m]["n"]-1,k)):05d}.jpg').resize((w,h),Image.LANCZOS)
D=f'{W}/v';shutil.rmtree(D,ignore_errors=True);os.makedirs(D);n=0;se=[]
def put(a,b,la,lb,da=1,db=1):
    global n;o=Image.new('RGB',(w*2+G*3-(G*3)%2,h+T+G),(16,18,30));d=ImageDraw.Draw(o)
    for i,(im,l,k) in enumerate([(a,la,da),(b,lb,db)]):
        x=G+i*(w+G)
        if im is not None:o.paste(im if k==1 else Image.eval(im,lambda v:int(v*k)),(x,T))
        d.text((x+w/2,T/2),l,font=f1,fill=(255,226,120) if k==1 else (120,124,150),anchor='mm',stroke_width=1,stroke_fill=(255,226,120) if k==1 else (120,124,150))
    o.save(f'{D}/{n:05d}.jpg',quality=93);n+=1
def snd(m): se.extend([(n/F+a/1000,s,g,o/1000) for a,s,g,o in J[m]['se']])
A,B='いま','新しい';z=fr('new',12)
snd('now');[put(fr('now',k),z,A,B,1,.18) for k in range(J['now']['n'])];e=fr('now',99999)
snd('new');[put(e,fr('new',k),A,B,.3,1) for k in range(J['new']['n'])];[put(e,fr('new',99999),A,B,.3,1) for _ in range(12)]
C,E='2回目からの短い形','動きを減らす設定';z=fr('calm',30)
snd('short');[put(fr('short',k),z,C,E,1,.18) for k in range(J['short']['n'])];e=fr('short',99999);snd('calm');[put(e,fr('calm',k),C,E,.3,1) for k in range(J['calm']['n'])]
c=['ffmpeg','-v','error','-y','-framerate',str(F),'-i',f'{D}/%05d.jpg'];q=[]
for i,(t,s,g,o) in enumerate(se):
    p=s if os.path.exists(f'{R}/{s}') else f'monster-hero/{s}';c+=['-f','lavfi','-i','aevalsrc=sin(2*PI*(48*t+4*(1-exp(-22*t))))*exp(-11*t)*0.8:d=0.34:s=44100'] if s=='thump' else ['-ss',str(o),'-i',f'{R}/{p}'];q.append(f'[{i+1}:a]volume={g},adelay={int(t*1000)}:all=1[a{i}]')
q.append(''.join(f'[a{i}]' for i in range(len(se)))+f'amix=inputs={len(se)}:normalize=0,alimiter=limit=.8:level=disabled,apad[o]')
subprocess.run(c+['-filter_complex',';'.join(q),'-map','0:v','-map','[o]','-t',str(n/F),'-c:v','libx264','-crf','24','-preset','slow','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart',OUT],check=True);print(n/F,'秒',os.path.getsize(OUT)//1024,'KB',[(round(a,2),b.split('/')[-1]) for a,b,_,_ in se])
