# 同じ技を、コマ数を変えて横に並べた動画。 python3 bout-fps.py <出す.mp4> <コマ数,コマ数,…> <bout-bench.js --video --fps 60 で出したコマの置き場…>
import sys,glob,os,subprocess
from PIL import Image,ImageDraw,ImageFont
OUT,R,DS=sys.argv[1],[int(x) for x in sys.argv[2].split(',')],sys.argv[3:];W=400;F=lambda s:ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',s);p=None
for d in DS:
    P=[Image.open(x).convert('RGB').resize((W,W*420//390),Image.LANCZOS) for x in sorted(glob.glob(d+'/*.jpg'))];H=P[0].height;name=os.path.basename(d.rstrip('/')).split('-',1)[1]
    bar=Image.new('RGB',(W*len(R),84),(26,18,36));g=ImageDraw.Draw(bar);g.text((12,4),name,font=F(26),fill=(255,226,120))
    for i,r in enumerate(R):g.text((i*W+12,42),f'毎秒 {r} コマ',font=F(30),fill=(255,255,255))
    if p is None:p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W*len(R)}x{H+84}','-r','60','-i','-','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-crf','24','-pix_fmt','yuv420p','-movflags','+faststart',OUT],stdin=subprocess.PIPE)
    for _ in range(2):
        for k in range(len(P)):
            o=Image.new('RGB',(W*len(R),H+84));o.paste(bar,(0,0))
            for i,r in enumerate(R):o.paste(P[int((k*r//60)*60/r)],(i*W,84))
            p.stdin.write(o.tobytes())
p.stdin.close();p.wait();print(os.path.getsize(OUT)//1024,'KB')
