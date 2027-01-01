# 前1枚 + 後のコマを、技ごとに並べた大きい写真(本物の試合の画面のコマから)。コマは bout-film-pair.sh で撮る
#   python3 bout-pair-atari.py <出す.webp> <前のフォルダの頭> <後のフォルダの頭> <組 0-4,5-9> <当たりからのms 60,290,460,660>
import sys,os,re
from PIL import Image,ImageDraw,ImageFont
out,oldp,newp,gs,T=sys.argv[1],sys.argv[2],sys.argv[3],sys.argv[4].split(','),[int(x) for x in sys.argv[5].split(',')]
B=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',26);rows=[]
def fr(d,n,t):
    P=sorted([f for f in os.listdir(d) if f.endswith('.jpg') and f.split('-')[1]==n],key=lambda f:int(re.findall(r'-(\d+)\.jpg',f)[0])); im=Image.open(d+'/'+P[min(len(P)-1,round((t+950)*30/1000))]).convert('RGB'); return im.crop((0,0,im.width,round(im.width*1.46))).resize((330,482),Image.LANCZOS)
for g in gs:
    d=newp+g; names=sorted({f.split('-')[1] for f in os.listdir(d) if f.endswith('.jpg')},key=lambda n:min(f for f in os.listdir(d) if f'-{n}-' in f))
    for n in names: rows.append((n,fr(oldp+g,n,T[1]),[fr(d,n,t) for t in T]))
W=330*(len(T)+1)+24+6*len(T);H=(482+38)*len(rows);o=Image.new('RGB',(W,H),(22,16,32));q=ImageDraw.Draw(o)
for j,(n,a,L) in enumerate(rows):
    y=j*520;q.text((4,y+4),n+' 前',font=B,fill=(190,190,200));o.paste(a,(0,y+36));x=354;q.text((x,y+4),n+' 後',font=B,fill=(255,226,110))
    for im in L:o.paste(im,(x,y+36));x+=336
o.save(out,quality=82,method=6);print(o.size,os.path.getsize(out)//1024,'KB')
