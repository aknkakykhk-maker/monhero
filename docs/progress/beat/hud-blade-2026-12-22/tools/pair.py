# 2案の止め絵を並べる: pair.py 出力 縦|横 '題' '左の名前' 左の絵 '右の名前' 右の絵
import sys
from PIL import Image, ImageDraw, ImageFont
out,kind,title,n1,p1,n2,p2=sys.argv[1:8]; F=lambda n: ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',n)
a,b=[Image.open(p).convert('RGB') for p in (p1,p2)]; tall=kind=='縦'
w=760 if tall else 1500; a,b=[im.resize((w,int(im.height*w/im.width)),Image.LANCZOS) for im in (a,b)]; g=20; head=86; lab=66
W=w*2+g*3 if tall else w+g*2; H=head+lab+a.height+g if tall else head+(lab+a.height)*2+g
o=Image.new('RGB',(W,H),(12,11,26)); d=ImageDraw.Draw(o); d.text((W//2,head//2+4),title,font=F(44),fill=(255,255,255),anchor='mm')
for i,(im,n) in enumerate(((a,n1),(b,n2))):
    x=g+i*(w+g) if tall else g; y=head if tall else head+i*(lab+a.height)
    d.text((x+w//2,y+lab//2),n,font=F(38),fill=(140,235,255) if i==0 else (255,214,130),anchor='mm'); o.paste(im,(x,y+lab))
o.save(out,quality=88); print(out,o.size)
