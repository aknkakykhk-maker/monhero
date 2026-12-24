# 武器の絵を体の塗りに寄せる: 細かい模様をならし、黒い線を体の線の色(濃い赤紫)へ、暗い所を持ち上げ、内側に白いふち。 python3 soften.py 入力.webp 出力.webp [線の色 r,g,b] [強さ 0〜1]
import sys
from PIL import Image,ImageFilter,ImageChops,ImageEnhance
line=tuple(map(int,sys.argv[3].split(','))) if len(sys.argv)>3 else (112,44,66);K=float(sys.argv[4]) if len(sys.argv)>4 else 1
im=Image.open(sys.argv[1]).convert('RGBA').resize((768,768),Image.LANCZOS);a=im.getchannel('A')
bg=Image.new('RGB',im.size,tuple(int(v*.82) for v in line));bg.paste(im,(0,0),a);c=bg
for s in(9,9,7):c=c.filter(ImageFilter.MedianFilter(s))
c=Image.blend(c,bg.filter(ImageFilter.GaussianBlur(1.2)),.28).filter(ImageFilter.UnsharpMask(3,70,2))
def lut(k):return [int(line[k]+(255-line[k])*min(1,(v/255)**.86*1.06)) for v in range(256)]
soft=Image.merge('RGB',[ch.point(lut(k)) for k,ch in enumerate(c.split())])
c=Image.blend(ImageEnhance.Color(c).enhance(1.12),ImageEnhance.Color(soft).enhance(1.25),.72*K)
def ero(x,n):
  for _ in range(n):x=x.filter(ImageFilter.MinFilter(3))
  return x
e1,e2=ero(a,4),ero(a,8);rim=ImageChops.subtract(e1,e2).filter(ImageFilter.GaussianBlur(1)).point(lambda v:int(v*.62*K))
edge=ImageChops.subtract(a,ero(a,3)).filter(ImageFilter.GaussianBlur(.6))
c.paste((255,244,248),(0,0),rim);c.paste(tuple(min(255,int(v*1.25)) for v in line),(0,0),edge.point(lambda v:int(v*.85)))
c.putalpha(a);c.resize((512,512),Image.LANCZOS).save(sys.argv[2],quality=90)
