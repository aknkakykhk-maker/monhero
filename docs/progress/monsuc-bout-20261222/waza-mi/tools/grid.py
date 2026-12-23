# grid.py <動画のコマ> <出す.mp4> <一言.json> : 2x2ずつ、当たる瞬間をそろえて2回
import sys,json,os,glob,subprocess,math
from PIL import Image,ImageDraw,ImageFont
D,OUT,CAP=sys.argv[1:4];REP=int(sys.argv[4]) if len(sys.argv)>4 else 2;C=json.load(open(CAP));T='/tmp/grid-%d'%os.getpid();os.makedirs(T);B='/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf';F=lambda s:ImageFont.truetype(B,s)
I={x['name']:x for f in glob.glob(D+'/info-*.json') for x in json.load(open(f))};safe=lambda n:''.join(c if c.isalnum() or c in 'ー・' else '_' for c in n)
def fr(n):return sorted(glob.glob([p for p in glob.glob(D+'/*') if os.path.isdir(p) and os.path.basename(p).split('-',1)[1]==safe(n)][0]+'/*.jpg'))
def wrap(t,f,w):
    o=['']
    for ch in t:
        if f.getlength(o[-1]+ch)>w:o.append('')
        o[-1]+=ch
    return o
W=720;cw=360;ih=cw*420//390;ch=ih+84;H=ch*2;n=0;N=list(C)
for g in range(0,len(N),4):
    G=N[g:g+4];Q={k:fr(k) for k in G};hit={k:round((I[k]['hit']-I[k]['cut'])*30/1000) for k in G};m=min(36,max(hit.values()));L=max(len(Q[k])-hit[k] for k in G);L=min(L,44)+m
    bg=Image.new('RGB',(W,H),(26,18,36));d=ImageDraw.Draw(bg)
    for i,k in enumerate(G):
        x,y=i%2*cw,i//2*ch;d.text((x+10,y+5),k,font=F(24),fill=(255,226,120),stroke_width=1,stroke_fill=(255,226,120))
        for j,l in enumerate(wrap(C[k],F(15),cw-18)[:2]):d.text((x+10,y+38+j*20),l,font=F(15),fill=(255,255,255))
    for rep in range(REP):
        for f in ([0]*0+list(range(L)) if rep else [-1-j for j in range(15)]+list(range(L))):
            o=bg.copy()
            for i,k in enumerate(G):o.paste(Image.open(Q[k][max(0,min(len(Q[k])-1,max(0,f)-m+hit[k]))]).resize((cw-4,ih-4),Image.LANCZOS),(i%2*cw+2,i//2*ch+82))
            if f<0: # BIG: はじめの0.5秒は技名を大きく
                q=ImageDraw.Draw(o)
                for i,k in enumerate(G):
                    x,y=i%2*cw+cw//2,i//2*ch+82+ih//2;z=44
                    while F(z).getlength(k)>cw-30:z-=2
                    q.text((x,y),k,font=F(z),fill=(255,240,170),anchor='mm',stroke_width=6,stroke_fill=(26,18,36))
            o.save(f'{T}/{n:05d}.jpg',quality=90);n+=1
subprocess.run(['ffmpeg','-v','error','-y','-framerate','30','-i',T+'/%05d.jpg','-c:v','libx264','-crf','28','-pix_fmt','yuv420p','-movflags','+faststart',OUT],check=True);subprocess.run(['rm','-r',T]);print(OUT,n/30,'秒',os.path.getsize(OUT)//1024,'KB')
