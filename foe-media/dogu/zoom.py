# zoom.py <dir> <out> <コマ:x:y,...(縮小前の画素)> [切る幅] : 5倍で並べる
import sys
from PIL import Image,ImageDraw
d,out,L=sys.argv[1:4];w=int(sys.argv[4]) if len(sys.argv)>4 else 160
I=[]
for v in L.split(','):
    n,x,y=map(int,v.split(':'));im=Image.open(f'{d}/{n:05d}.jpg');c=im.crop((x-w//2,y-w//2,x+w//2,y+w//2)).resize((w*5//2,w*5//2),3);ImageDraw.Draw(c).text((5,5),str(n),fill='yellow');I.append(c)
W=I[0].width;o=Image.new('RGB',(W*4,W*-(-len(I)//4)))
for k,c in enumerate(I):o.paste(c,(k%4*W,k//4*W))
o.save(out,quality=90);print(o.size)
