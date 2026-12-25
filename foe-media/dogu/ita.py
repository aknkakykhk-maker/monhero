# ita.py <out> <1枚の幅> <列> <題|dir|ms,ms,...>...  : 題の下に、時刻のコマを並べる
import sys,json
from PIL import Image,ImageDraw,ImageFont
out,w,c=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);F=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',22);R=[]
for a in sys.argv[4:]:
    t,d,ms=a.split('|');j=json.load(open(d+'/info.json'));I=[]
    for m in ms.split(','):
        i=max(0,min(j['frames']-1,round((j['hit']+int(m))/33.33)));im=Image.open(f'{d}/{i:05d}.jpg').convert('RGB');I.append(im.resize((w,round(im.height*w/im.width)),1))
    h=I[0].height;o=Image.new('RGB',(w*c,34+h*-(-len(I)//c)),(24,24,30));ImageDraw.Draw(o).text((8,6),t,font=F,fill='white')
    for k,im in enumerate(I):o.paste(im,(k%c*w,34+k//c*h))
    R.append(o)
o=Image.new('RGB',(w*c,sum(r.height for r in R)));y=0
for r in R:o.paste(r,(0,y));y+=r.height
o.save(out,quality=88);print(o.size)
