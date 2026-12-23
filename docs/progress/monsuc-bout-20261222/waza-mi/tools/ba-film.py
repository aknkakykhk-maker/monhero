# ba-film.py <前のコマ> <後のコマ> <出す.mp4> : 1技ずつ、左に前・右に後を並べて流す
import sys,os,glob,subprocess,tempfile
from PIL import Image,ImageDraw,ImageFont
A,B,O=sys.argv[1:4];F=lambda s:ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',s);T=tempfile.mkdtemp();n=0;D=lambda r:[x for x in sorted(glob.glob(r+'/*')) if os.path.isdir(x)]
for a,b in zip(D(A),D(B)):
    P=[sorted(glob.glob(x+'/*.jpg')) for x in (a,b)];N=os.path.basename(a).split('-',1)[1].replace('_','・')
    L=max(len(p) for p in P)
    for i in [0]*15+list(range(L))+[L-1]*8:
        o=Image.new('RGB',(724,580),(26,18,36));d=ImageDraw.Draw(o);d.text((362,6),N,font=F(30),fill=(255,226,120),anchor='ma')
        for j in(0,1):o.paste(Image.open(P[j][min(i,len(P[j])-1)]).convert('RGB').resize((360,484),Image.LANCZOS),(j*364,94));d.text((j*364+180,56),('前','後')[j],font=F(28),fill=(255,255,255),anchor='ma')
        o.save(f'{T}/{n:05d}.jpg',quality=92);n+=1
subprocess.run(['ffmpeg','-v','error','-y','-framerate','30','-i',T+'/%05d.jpg','-c:v','libx264','-crf','25','-pix_fmt','yuv420p','-movflags','+faststart',O],check=True);print(n/30,'秒')
