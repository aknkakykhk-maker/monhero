# solo.py <動画のコマ> <出す.mp4> <技> <一言> [回数]: 長い大技を1つ、大きく最後まで流す
import sys,os,glob,subprocess,tempfile,json
from PIL import Image,ImageDraw,ImageFont
D,O,K,C=sys.argv[1:5];REP=int(sys.argv[5]) if len(sys.argv)>5 else 2;F=lambda s:ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',s);T=tempfile.mkdtemp();n=0
s=''.join(c if c.isalnum() or c in 'ー・' else '_' for c in K);P=sorted(glob.glob([p for p in glob.glob(D+'/*') if os.path.isdir(p) and os.path.basename(p).split('-',1)[1]==s][0]+'/*.jpg'));H=952
for r in range(REP):
    for i in ([0]*18 if r==0 else [])+list(range(len(P)))+[len(P)-1]*8:
        o=Image.new('RGB',(720,H),(26,18,36));m=Image.open(P[i]).convert('RGB');h=H-84;w=m.width*h//m.height;m=m.resize((w,h),Image.LANCZOS);o.paste(m,((720-w)//2,84));d=ImageDraw.Draw(o);d.text((14,6),K,font=F(34),fill=(255,226,120),stroke_width=1,stroke_fill=(255,226,120));d.text((14,52),C,font=F(20),fill=(255,255,255))
        o.save(f'{T}/{n:05d}.jpg',quality=91);n+=1
subprocess.run(['ffmpeg','-v','error','-y','-framerate','30','-i',T+'/%05d.jpg','-c:v','libx264','-crf','26','-pix_fmt','yuv420p','-movflags','+faststart',O],check=True);print(O,round(n/30,1),'秒')
