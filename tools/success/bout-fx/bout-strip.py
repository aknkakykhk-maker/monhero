# bout-bench.js のコマを、1技1行に並べる。 python3 bout-strip.py <コマの場所> <出す.jpg> <1コマの幅> [技の名前の一部,…]
import sys,json,glob,base64,io,os
from PIL import Image,ImageDraw,ImageFont
d,out,w=sys.argv[1],sys.argv[2],int(sys.argv[3]);F=sorted(glob.glob(d+'/*.json'));F=[f for f in F if 'info' not in f]
if len(sys.argv)>4:F=[f for f in F if any(k in os.path.basename(f) for k in sys.argv[4].split(','))]
f=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',15);R=None
for r,p in enumerate(F):
    I=[Image.open(io.BytesIO(base64.b64decode(x))).convert('RGB') for x in json.load(open(p))];h=I[0].height*w//I[0].width
    if R is None:R=Image.new('RGB',(len(I)*(w+2),len(F)*(h+2)))
    for k,i in enumerate(I):R.paste(i.resize((w,h),Image.LANCZOS),(k*(w+2),r*(h+2)))
    ImageDraw.Draw(R).text((4,r*(h+2)+3),os.path.basename(p)[:-5],font=f,fill=(255,255,90),stroke_width=2,stroke_fill=(0,0,0))
R.save(out,quality=87);print(R.size)
