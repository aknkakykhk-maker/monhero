# 腕や脚の付け根・継ぎ目を大きく並べる(bout-bench.js を --dpr 4 で撮った json から)
#   python3 bout-zoom.py <出す.jpg> <倍率 5> <出す絵の高さ 1000> <コマの.json>:<何番目のコマ>:<x,y,w,h(390幅の座標)> …
import json,base64,io,sys
from PIL import Image

out,z,H=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]);t=[]
for a in sys.argv[4:]:
    f,k,r=a.split(':');im=Image.open(io.BytesIO(base64.b64decode(json.load(open(f))[int(k)]))).convert('RGB');q=im.width/390;x,y,w,h=[float(v)*q for v in r.split(',')]
    t.append(im.crop((int(x),int(y),int(x+w),int(y+h))).resize((int(w/q*z),int(h/q*z)),Image.LANCZOS))
o=Image.new('RGB',(sum(i.width+8 for i in t),H),(255,0,255));x=0
for i in t:o.paste(i,(x,0));x+=i.width+8
o.save(out,quality=88);print(o.size)
