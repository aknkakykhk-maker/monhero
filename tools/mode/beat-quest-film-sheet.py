# python3 tools/mode/beat-quest-film-sheet.py 出力.jpg 段あたりの数 '見出し|フォルダ' …  動画のコマから、等間隔で並べた写真
import sys,glob
from PIL import Image,ImageDraw,ImageFont
o,n,*A=sys.argv[1:];n=int(n);F=ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',26);w=170;h=368;O=Image.new('RGB',(w*n,(h+40)*len(A)),'#20160f');d=ImageDraw.Draw(O)
for r,a in enumerate(A):
    t,p=a.split('|');f=sorted(x for x in glob.glob(p+'/*.jpg'));L=len(f);d.text((10,r*(h+40)+5),t,font=F,fill='#ffe9a8')
    for i in range(n):
        O.paste(Image.open(f[round(6+(L-10-6)*i/(n-1))]).resize((w,h),Image.LANCZOS),(i*w,r*(h+40)+40))
O.save(o,quality=88);print(o,O.size,L)
