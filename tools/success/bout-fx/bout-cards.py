# 技の動画(bout-bench.js --video のコマ)を、技の名前と一言を付けて1本にする。 python3 bout-cards.py <コマの場所> <出す.mp4> <一言の.json {"技":"一言"}> [並べる技、技…]
#   最後に --before <前のコマの場所> を付けると、左 = 前・右 = 後を、当たる瞬間をそろえて並べる(1技2回)
#   前半 = 1技ずつ(2回くり返す)/ 後半 = 「並べる技」を、当たる瞬間をそろえて同時に
import sys,json,os,glob,subprocess,shutil,math
from PIL import Image,ImageDraw,ImageFont
BF=None
if '--before' in sys.argv:i=sys.argv.index('--before');BF=sys.argv[i+1];del sys.argv[i:i+2]
D,OUT,CAP=sys.argv[1:4];C=json.load(open(CAP));G=sys.argv[4].split('、') if len(sys.argv)>4 else [];T='/tmp/cards-%d'%os.getpid();os.makedirs(T)
B='/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf';F=lambda s:ImageFont.truetype(B,s);I={x['name']:x for f in glob.glob(D+'/info-*.json') for x in json.load(open(f))};n=0
def fr(name,D=D):
    d=[p for p in sorted(glob.glob(D+'/*')) if os.path.isdir(p) and os.path.basename(p).split('-',1)[1]==''.join(c if c.isalnum() or c in 'ー・' else '_' for c in name)][0];return sorted(glob.glob(d+'/*.jpg'))
def wrap(t,f,w):
    o=[''];
    for ch in t:
        if f.getlength(o[-1]+ch)>w:o.append('')
        o[-1]+=ch
    return o
W=720;H=0
if BF:W=1080
for name in C:
    P=fr(name);im0=Image.open(P[0]);h=im0.height*W//im0.width//(2 if BF else 1);H=h+150;bar=Image.new('RGB',(W,150),(26,18,36));d=ImageDraw.Draw(bar);d.text((24,14),name,font=F(42),fill=(255,226,120),stroke_width=1,stroke_fill=(255,226,120));d.text((W-24,30),I[name]['jp'],font=F(22),fill=(200,190,220),anchor='ra')
    for k,l in enumerate(wrap(C[name],F(25),W-48)[:2]):d.text((24,72+k*34),l,font=F(25),fill=(255,255,255))
    for rep in range(2):
        if BF:
            Q=fr(name,BF);w2=W//2
            for k in range(max(len(P),len(Q))):
                o=Image.new('RGB',(W,H));o.paste(bar,(0,0));d=ImageDraw.Draw(o)
                for i,(L,t) in enumerate([(Q,'前'),(P,'後')]):
                    o.paste(Image.open(L[min(k,len(L)-1)]).resize((w2-4,h),Image.LANCZOS),(i*w2+2*i,150));d.text((i*w2+16,H-52),t,font=F(38),fill=(255,226,120),stroke_width=4,stroke_fill=(26,18,36))
                o.save(f'{T}/{n:05d}.jpg',quality=90);n+=1
            continue
        for p in P:
            o=Image.new('RGB',(W,H));o.paste(bar,(0,0));o.paste(Image.open(p).resize((W,h),Image.LANCZOS),(0,150));o.save(f'{T}/{n:05d}.jpg',quality=90);n+=1
if G:
    c=2 if len(G)<=6 else 3;r=math.ceil(len(G)/c);cw=W//c;ch=(H-150)*cw//W+34;H=max(H,r*ch+20);H+=H%2;Q={g:fr(g) for g in G};hit={g:round((I[g]['hit']-I[g]['cut'])*30/1000) for g in G};m=max(hit.values());L=max(len(Q[g])+m-hit[g] for g in G)
    for rep in range(3):
        for k in range(L):
            o=Image.new('RGB',(W,H),(26,18,36));d=ImageDraw.Draw(o);y0=(H-r*ch)//2
            for i,g in enumerate(G):
                x,y=i%c*cw,y0+i//c*ch;j=max(0,min(len(Q[g])-1,k-m+hit[g]));o.paste(Image.open(Q[g][j]).resize((cw-4,ch-36),Image.LANCZOS),(x+2,y+32));d.text((x+cw//2,y+5),g,font=F(21),fill=(255,226,120),anchor='ma')
            o.save(f'{T}/{n:05d}.jpg',quality=90);n+=1
L9=sorted(glob.glob(T+'/*.jpg'))
for p in L9:
    o=Image.open(p)
    if o.height!=H:q=Image.new('RGB',(W,H),(26,18,36));q.paste(o,(0,0));q.save(p,quality=90)
subprocess.run(['ffmpeg','-v','error','-y','-framerate','30','-i',T+'/%05d.jpg','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-crf','23','-pix_fmt','yuv420p','-movflags','+faststart',OUT],check=True);shutil.rmtree(T);print(n/30,'秒',os.path.getsize(OUT)//1024,'KB')
