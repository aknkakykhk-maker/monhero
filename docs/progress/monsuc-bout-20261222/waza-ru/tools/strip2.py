import sys,json,glob,base64,io,os
from PIL import Image,ImageDraw,ImageFont
d,out,w=sys.argv[1],sys.argv[2],int(sys.argv[3]);F=[f for f in sorted(glob.glob(d+'/*.json')) if 'info' not in f];f=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',15);rows=[]
for p in F:
    I=[Image.open(io.BytesIO(base64.b64decode(x))).convert('RGB') for x in json.load(open(p))];n=7
    for a in range(0,len(I),n):
        h=I[0].height*w//I[0].width;R=Image.new('RGB',(n*(w+2),h+2))
        for k,i in enumerate(I[a:a+n]):R.paste(i.resize((w,h),Image.LANCZOS),(k*(w+2),0))
        if a==0:ImageDraw.Draw(R).text((4,3),os.path.basename(p)[:-5],font=f,fill=(255,255,90),stroke_width=2,stroke_fill=(0,0,0))
        rows.append(R)
H=sum(r.height for r in rows);O=Image.new('RGB',(rows[0].width,H));y=0
for r in rows:O.paste(r,(0,y));y+=r.height
O.save(out,quality=88);print(O.size)
