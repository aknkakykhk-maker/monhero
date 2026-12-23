# star-film.py <出す.mp4> : star-a・star-i・star-u のコマを続けて1本に。上に、いま何の版か・全体の秒数・いまの秒数
import sys,os,glob,json,subprocess
from PIL import Image,ImageDraw,ImageFont
S=os.environ['WAZA_TMP'];F=lambda s:ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',s);n=0;T=S+'/star-out';os.makedirs(T,exist_ok=True);[os.remove(x) for x in glob.glob(T+'/*.jpg')]
for k,t,c in [('a','ア','今のまま'),('i','イ','構え・止め・納める間を足す'),('u','ウ','間をもっと取り、最後の一気を長く')]:
    P=sorted(glob.glob(f'{S}/st-{k}/*/*.jpg'));I=json.load(open(f'{S}/st-{k}/info-1.json'))[0];L=(I['total']-I['cut'])/1000
    for i in [-1-j for j in range(24)]+list(range(len(P)))+[len(P)-1]*12:
        m=Image.open(P[max(0,i)]).convert('RGB').resize((640,862),Image.LANCZOS);o=Image.new('RGB',(640,980),(26,18,36));o.paste(m,(0,118));d=ImageDraw.Draw(o);G=(255,226,120)
        d.text((16,8),f'{t}  約{L:.1f}秒',font=F(54),fill=G,stroke_width=1,stroke_fill=G);d.text((16,76),c,font=F(28),fill=(255,255,255));d.text((624,30),f'{min(L,max(0,i)/30):.1f}',font=F(44),fill=(190,215,255),anchor='ra')
        if i<0:d.text((320,560),f'{t}  約{L:.1f}秒',font=F(84),fill=(255,240,170),anchor='mm',stroke_width=8,stroke_fill=(26,18,36))
        o.save(f'{T}/{n:05d}.jpg',quality=92);n+=1
subprocess.run(['ffmpeg','-v','error','-y','-framerate','30','-i',T+'/%05d.jpg','-c:v','libx264','-crf','24','-pix_fmt','yuv420p','-movflags','+faststart',sys.argv[1]],check=True);print(n/30,'秒',os.path.getsize(sys.argv[1])//1024,'KB')
