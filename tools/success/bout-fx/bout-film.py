# 技の動画を1技1回ずつつなぐ(40秒までの見せる用)。 python3 bout-film.py <--video のコマ> <出す.mp4> <一言の.json> [当たりの前の秒 後の秒]
import sys,json,os,glob,subprocess,shutil
from PIL import Image,ImageDraw,ImageFont
D,OUT,CAP=sys.argv[1:4];C=json.load(open(CAP));T=D+'/_t';shutil.rmtree(T,ignore_errors=True);os.makedirs(T);B='/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf';F=lambda s:ImageFont.truetype(B,s);I={x['name']:x for f in glob.glob(D+'/info-*.json') for x in json.load(open(f))};n=0;W=540;pre=float(sys.argv[4]) if len(sys.argv)>4 else .9;post=float(sys.argv[5]) if len(sys.argv)>5 else 1.3;ct=[]
for name,t in C.items():
    d=[p for p in glob.glob(D+'/*') if os.path.isdir(p) and '-' in os.path.basename(p) and os.path.basename(p).split('-',1)[1]==''.join(c if c.isalnum() or c in 'ー・' else '_' for c in name)][0];P=sorted(glob.glob(d+'/*.jpg'));h0=(I[name]['hit']-I[name]['cut'])*30/1000;P=P[max(0,round(h0-pre*30)):round(h0+post*30)]
    im=Image.open(P[0]);h=im.height*W//im.width;bar=Image.new('RGB',(W,112),(26,18,36));g=ImageDraw.Draw(bar);g.text((18,10),name,font=F(36),fill=(255,226,120),stroke_width=1,stroke_fill=(255,226,120));L=['']
    for ch in t:
        if F(18).getlength(L[-1]+ch)>W-36:L.append('')
        L[-1]+=ch
    for k,l in enumerate(L[:2]):g.text((18,58+k*25),l,font=F(18),fill=(255,255,255))
    for p in P:
        o=Image.new('RGB',(W,h+112));o.paste(bar,(0,0));o.paste(Image.open(p).resize((W,h),Image.LANCZOS),(0,112));o.save(f'{T}/{n:05d}.jpg',quality=91);n+=1
subprocess.run(['ffmpeg','-v','error','-y','-framerate','30','-i',T+'/%05d.jpg','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-crf','29','-pix_fmt','yuv420p','-movflags','+faststart',OUT],check=True);shutil.rmtree(T);print(round(n/30,1),'秒',os.path.getsize(OUT)//1024,'KB')
