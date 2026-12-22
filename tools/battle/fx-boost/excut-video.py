# EXスキルのカットイン(excut-shoot.js all --new のコマ)を、4つずつ並べて1つずつ順に動かす。音つき。 python3 excut-video.py <作業> <出す先.mp4>
import sys,json,os,subprocess,shutil,glob
from PIL import Image,ImageDraw,ImageFont
W,OUT=sys.argv[1:3];R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../..'));w,h,T,G,F=300,650,44,10,30;f1=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',21)
IDS='Monol Mocchi Mitarashi Eiki Zan Floriel Ark Iblis Pixie Mia Snegurochka Undine Yaobikuni Pandora Tiger Plant Oboro Suezo Ham Golem KenshiMocchi Yggdrasil MelWhip Ghost Kyubi Orihime OrihimeSupport Spooky Melody Kuromy Illumine Dreamy'.split()
J={i:json.load(open(f'{W}/ex-{i}-new.json')) for i in IDS};fr=lambda i,k:Image.open(f'{W}/ex-{i}-new/{min(J[i]["n"]-1,k):05d}.jpg').resize((w,h),Image.LANCZOS)
D=f'{W}/v';shutil.rmtree(D,ignore_errors=True);os.makedirs(D);n=0;se=[]
for p in range(0,32,4):
    L=IDS[p:p+4];st=[fr(i,27) for i in L];dim=[Image.eval(x,lambda v:int(v*.32)) for x in st]
    for a,i in enumerate(L):
        se+=[(n/F+t/1000,s,g) for t,s,g in J[i]['se']]
        for k in range(50):
            o=Image.new('RGB',(w*4+G*5,h+T+G),(16,18,30));d=ImageDraw.Draw(o)
            for b,q in enumerate(L):
                x=G+b*(w+G);on=a==b;o.paste(fr(q,k) if on else dim[b],(x,T));c=(255,226,120) if on else (120,124,150);d.text((x+w/2,T/2),J[q]['mon'],font=f1,fill=c,anchor='mm',stroke_width=1,stroke_fill=c)
            o.save(f'{D}/{n:05d}.jpg',quality=92);n+=1
c=['ffmpeg','-v','error','-y','-framerate',str(F),'-i',f'{D}/%05d.jpg'];q=[]
for i,(t,s,g) in enumerate(se): c+=['-i',f'{R}/monster-hero/{s}'];q.append(f'[{i+1}:a]atrim=0:1.9,volume={g},adelay={int(t*1000)}:all=1[a{i}]')
q.append(''.join(f'[a{i}]' for i in range(len(se)))+f'amix=inputs={len(se)}:normalize=0,alimiter=limit=.8:level=disabled,apad[o]')
subprocess.run(c+['-filter_complex',';'.join(q),'-map','0:v','-map','[o]','-t',str(n/F),'-c:v','libx264','-crf','25','-preset','slow','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart',OUT],check=True);print(n/F,'秒',os.path.getsize(OUT)//1024,'KB')
