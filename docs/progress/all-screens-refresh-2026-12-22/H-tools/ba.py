# 前後の写真: ba.py <出力> <題> <場面:見出し>...
import sys
from PIL import Image,ImageDraw,ImageFont
import subprocess
S='/tmp/claude-0/s/813360376002/scratchpad/shots/'
fp=subprocess.run(['fc-match','-f','%{file}',':lang=ja:bold'],capture_output=True,text=True).stdout
F=lambda n:ImageFont.truetype(fp,n)
out,title=sys.argv[1:3]; rows=[]
def im(v,z,n,w): i=Image.open(f'{S}{v}/{z}-{n}.png').convert('RGB'); return i.resize((w,round(i.height*w/i.width)),Image.LANCZOS)
H=960; W=2330
o=Image.new('RGB',(W,70+H*len(sys.argv[3:])),'#f4f1e8'); d=ImageDraw.Draw(o); d.text((24,14),title,font=F(38),fill='#222')
for r,a in enumerate(sys.argv[3:]):
    n,h=a.split(':'); y=70+r*H; d.text((24,y),h,font=F(28),fill='#8a3a1a'); y+=40
    x=24
    for z,w,l in (('t390',400,'縦390'),('t320',300,'縦320')):
        for v,t in (('old','いま'),('new','新しい')):
            d.text((x,y),f'{t}({l})',font=F(22),fill='#444'); o.paste(im(v,z,n,w),(x,y+32)); x+=w+14
        x+=16
    for k,(v,t) in enumerate((('old','いま'),('new','新しい'))):
        yy=y+k*440; d.text((x,yy),f'{t}(横844)',font=F(22),fill='#444'); o.paste(im(v,'y844',n,820),(x,yy+32))
o.save(out,'WEBP',quality=86)
