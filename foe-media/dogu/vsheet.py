# vsheet.py <film札/種> <出力> <幅> <列> <当たりからのコマ,…>
import sys,json
from PIL import Image,ImageDraw
d,out,w,c,L=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),[int(x) for x in sys.argv[5].split(',')]
d='__S__/film-'+d;h=json.load(open(d+'/segs.json'))[0]['hit'];I=[]
for n in L:
    im=Image.open(f'{d}/{h+n:05d}.jpg');im=im.resize((w,im.height*w//im.width),1);ImageDraw.Draw(im).text((4,im.height-12),str(n),fill='yellow');I.append(im)
H=I[0].height;o=Image.new('RGB',(w*c,H*-(-len(I)//c)))
for k,im in enumerate(I):o.paste(im,(k%c*w,k//c*H))
o.save(out,quality=88)
