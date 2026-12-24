# 止め絵を1枚に並べる: python3 sheet.py <撮った場所> <出力.jpg> <名前,名前>
from PIL import Image
import sys
src,out,names=sys.argv[1],sys.argv[2],sys.argv[3].split(',')
def im(n,s):
    i=Image.open(f'{src}/m-{n}-{s}.jpg'); return i.resize((i.width//2,i.height//2),Image.LANCZOS)
top=[im(n,390) for n in names]+[im(n,320) for n in names]; low=[im(n,844) for n in names]
W=max(sum(i.width+12 for i in top)-12,856*min(2,len(low))-12); rows=(len(low)+1)//2
c=Image.new('RGB',(W,856+rows*402-12),'white'); x=0
for i in top: c.paste(i,(x,0)); x+=i.width+12
for j,i in enumerate(low): c.paste(i,((j%2)*856,856+(j//2)*402))
c.save(out,quality=88)
