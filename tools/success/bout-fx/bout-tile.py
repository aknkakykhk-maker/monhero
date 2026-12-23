# 1技の始めから終わりまでを、同じ間隔の26コマで並べる(時刻つき)。 python3 bout-tile.py <bout-rec.sh の親フォルダ> <出す.jpg> <技> …
import sys,glob,json
from PIL import Image,ImageDraw
D,O,*N=sys.argv[1:];w,h=128,172;R=Image.new('RGB',(w*13,h*2*len(N)))
for r,n in enumerate(N):
    i=json.load(open(f'{D}/{n}/info-1.json'))[0];P=sorted(glob.glob(f'{D}/{n}/0*/*.jpg'));h0=i['hit']-i['cut']
    for k in range(26):
        j=min(len(P)-1,round(k*(len(P)-1)/25));m=Image.open(P[j]).resize((w-2,h-2));ImageDraw.Draw(m).text((3,2),str(round(j*1000/30-h0)),fill=(255,255,0));R.paste(m,(k%13*w,(r*2+k//13)*h))
R.save(O,quality=86)
