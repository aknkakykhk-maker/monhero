# 窓の前と後の写真を1枚に並べる(見出しつき)。使い方: COLS=6 python3 tools/ui/window-look-pair.py <出力.webp> <1枚の高さ> <前のフォルダ> <後のフォルダ> <場面-大きさ>=<見出し> ...
#   写真は window-look-shoot.js の --out のフォルダ(前は --rev <コミット> を付けて撮る)
import sys
from PIL import Image,ImageDraw,ImageFont
out,H,b,a=sys.argv[1],int(sys.argv[2]),sys.argv[3],sys.argv[4]
f=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',26)
ims=[]
for x in sys.argv[5:]:
    k,t=x.split('=')
    for d,p,c in((b,'前','#555'),(a,'後','#0a6b3a')):
        i=Image.open(f'{d}/{k}.jpg').convert('RGB');i=i.resize((round(i.width*H/i.height),H));ims.append((i,f'{p}  {t}',c))
cols=int(__import__('os').environ.get('COLS',len(ims)));rows=-(-len(ims)//cols)
w=ims[0][0].width
C=Image.new('RGB',(16+cols*(w+16),rows*(H+62)+10),'#f4f0e6');d=ImageDraw.Draw(C)
for n,(i,t,c) in enumerate(ims):
    X,Y=16+(n%cols)*(w+16),(n//cols)*(H+62)+10
    d.text((X,Y+6),t,font=f,fill=c);C.paste(i,(X,Y+46))
C.save(out,quality=86)
