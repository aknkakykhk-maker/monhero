# 試合の見本の「前」と「後」を左右に並べて同時に流す。音は後の物。 python3 bout-video.py <作業> <出す先.mp4> <se-bt2 の音がある所> [solo]
import sys,json,os,subprocess,shutil
from PIL import Image,ImageDraw,ImageFont
W,OUT,SE=sys.argv[1:4];SOLO=len(sys.argv)>4;R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../..'));F=30;f=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',27)
B=json.load(open(f'{W}/new.json'));A=B if SOLO else json.load(open(f'{W}/now.json'));n=max(A['n'],B['n'])if not SOLO else B['n'];D=f'{W}/v';shutil.rmtree(D,ignore_errors=True);os.makedirs(D);z=Image.open(f'{W}/new/00000.jpg').size;w,h,T,G=(z[0]//2*2,z[1]//2*2,0,0) if SOLO else (560,1212,64,20)
for k in range(n+12):
    o=Image.new('RGB',(w,h) if SOLO else (w*2+G*3,h+T+G),(16,18,30));d=ImageDraw.Draw(o)
    for i,(m,J,l) in enumerate([('new',B,'')] if SOLO else [('now',A,'前(いまの試合・見るだけの画面)'),('new',B,'後(見本)')]):
        x=G+i*(w+G);o.paste(Image.open(f'{W}/{m}/{min(J["n"]-1,k):05d}.jpg').resize((w,h),Image.LANCZOS),(x,T));T and d.text((x+w/2,T/2),l,font=f,fill=(255,226,120),anchor='mm',stroke_width=1,stroke_fill=(255,226,120))
    o.save(f'{D}/{k:05d}.jpg',quality=91)
c=['ffmpeg','-v','error','-y','-framerate',str(F),'-i',f'{D}/%05d.jpg'];q=[];S=B['se']
for i,(t,s,g) in enumerate(S):
    if s=='thump':c+=['-f','lavfi','-i','aevalsrc=sin(2*PI*(48*t+4*(1-exp(-22*t))))*exp(-11*t)*0.8:d=0.34:s=44100']
    else:
        p=[p for p in(f'{SE}/{os.path.basename(s)}',f'{R}/monster-hero/{s}',f'{W}/../bt/monster-hero/{s}') if os.path.exists(p)];c+=['-i',p[0]] if p else ['-f','lavfi','-i','anullsrc=d=0.1'];p or print('音が無い',s)
    q.append(f'[{i+1}:a]atrim=0:4,volume={g},adelay={int(max(0,t))}:all=1[a{i}]')
q.append(''.join(f'[a{i}]' for i in range(len(S)))+f'amix=inputs={len(S)}:normalize=0,alimiter=limit=.8:level=disabled,apad[o]')
subprocess.run(c+['-filter_complex',';'.join(q),'-map','0:v','-map','[o]','-t',str((n+12)/F),'-c:v','libx264','-crf','24','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart',OUT],check=True);print((n+12)/F,'秒',os.path.getsize(OUT)//1024,'KB')
