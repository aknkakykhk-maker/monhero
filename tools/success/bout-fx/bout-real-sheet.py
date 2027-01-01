# 本物の試合の画面のコマを、1技1行に並べる。 python3 bout-real-sheet.py <出す.jpg> <幅 190> <当たりからのms,…> <コマのフォルダ>…
import sys,os,re
from PIL import Image
out,w,T=sys.argv[1],int(sys.argv[2]),[int(x) for x in sys.argv[3].split(',')]
rows=[]
for d in sys.argv[4:]:
    F={}
    for f in os.listdir(d):
        m=re.match(r'(\d+)-(.+?)-(.+)\.jpg',f)
        if f.endswith('.jpg') and f!='info.json': F.setdefault((f.split('-')[0],f.split('-')[1]),[]).append(f)
    names=sorted({f.split('-')[1] for f in os.listdir(d) if f.endswith('.jpg')},key=lambda n:min(f for f in os.listdir(d) if f'-{n}-' in f))
    for n in names:
        P=sorted([f for f in os.listdir(d) if f.endswith('.jpg') and f.split('-')[1]==n],key=lambda f:int(re.findall(r'-(\d+)\.jpg',f)[0]))
        rows.append([Image.open(d+'/'+P[min(len(P)-1,max(0,round((t+950)*30/1000)))]).convert('RGB') for t in T])
h=round(w*rows[0][0].height/rows[0][0].width)
o=Image.new('RGB',((w+4)*len(T),(h+4)*len(rows)))
for j,r in enumerate(rows):
    for i,im in enumerate(r): o.paste(im.resize((w,h)),(i*(w+4),j*(h+4)))
o.save(out,quality=84);print(o.size,len(rows))
