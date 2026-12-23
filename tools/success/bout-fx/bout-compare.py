# 前と後の動画を左右に並べ、1技ずつ同時に始めて1本にする。 python3 bout-compare.py <前の親フォルダ> <後の親フォルダ> <出す.mp4> <一言.json {技: 文}>
# 親フォルダ/<技>/ に、bout-bench.js --video のコマが入っていること。短い方は最後のコマで止めて待つ
import sys,json,glob,os,subprocess,tempfile
from PIL import Image,ImageDraw,ImageFont
A,B,O,C=sys.argv[1:5];C=json.load(open(C));F=lambda s:ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',s);T=tempfile.mkdtemp();n=0;W,H,Y=432,582,92
def load(D,k):
    i=json.load(open(f'{D}/{k}/info-1.json'))[0];P=sorted(glob.glob(f'{D}/{k}/0*/*.jpg'));return P,(i['total']-i['cut'])/1000
for k,t in C.items():
    (a,la),(b,lb)=load(A,k),load(B,k)
    for j in range(max(len(a),len(b))+6):
        R=Image.new('RGB',(W*2+8,H+Y),(26,18,36));g=ImageDraw.Draw(R);g.text((14,8),k,font=F(28),fill=(255,226,120));g.text((14,44),t,font=F(16),fill=(255,255,255))
        for x,P,l,s in((0,a,la,'前'),(W+8,b,lb,'後')):
            R.paste(Image.open(P[min(j,len(P)-1)]).resize((W,H)),(x,Y));g.text((x+14,68),f'{s} 約{l:.1f}秒',font=F(17),fill=(150,235,255))
        R.save(f'{T}/{n:05d}.jpg',quality=90);n+=1
subprocess.run(['ffmpeg','-v','error','-y','-framerate','30','-i',f'{T}/%05d.jpg','-c:v','libx264','-crf','25','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart',O],check=True);print(round(n/30,1),'秒',os.path.getsize(O)//1024,'KB')
