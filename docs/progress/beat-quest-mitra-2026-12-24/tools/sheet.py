# sheet.py 出力 題:見出し1|見出し2…=絵 …
import sys
from PIL import Image,ImageDraw,ImageFont
F=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',24); R=[]
for a in sys.argv[2:]:
    t,p=a.rsplit('=',1); im=Image.open(p); im=im.resize((1800,im.height*1800//im.width)); R.append((t.split('|'),im))
I=Image.new('RGB',(1800,sum(i.height+40 for _,i in R)),'#1c1c24'); d=ImageDraw.Draw(I); y=0
for t,i in R:
    for k,s in enumerate(t): d.text((k*1800/len(t)+6,y+8),s,font=F,fill='#ffe08a')
    I.paste(i,(0,y+40)); y+=i.height+40
I.save(sys.argv[1],quality=87)
