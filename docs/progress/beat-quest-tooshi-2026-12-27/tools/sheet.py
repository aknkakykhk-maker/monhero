# 流れの1枚: python3 sheet.py <名前> <から秒> <まで秒> <枚数> <出力> [回す角度]
import sys,glob,os
from PIL import Image,ImageDraw
n,a,b,k,out=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]),int(sys.argv[4]),sys.argv[5]
rot=int(sys.argv[6]) if len(sys.argv)>6 else 0
d=os.path.join(os.path.dirname(os.path.abspath(__file__)),'run',n,'frames')
fs=sorted((int(os.path.basename(f)[:-4])/100,f) for f in glob.glob(d+'/*.jpg')); fs=[x for x in fs if a<=x[0]<=b]
if not fs: sys.exit('コマなし')
if len(fs)>k: fs=[fs[round(i*(len(fs)-1)/(k-1))] for i in range(k)]
ims=[]
for t,f in fs:
    try: im=Image.open(f).convert('RGB')
    except Exception: continue
    if rot: im=im.rotate(rot,expand=True)
    h=440 if im.height>im.width else 230; im=im.resize((round(im.width*h/im.height),h)); ImageDraw.Draw(im).text((4,4),f'{t:.1f}',fill=(255,60,60)); ims.append(im)
w,h=ims[0].size; c=max(1,min(len(ims),1640//w)); r=-(-len(ims)//c); S=Image.new('RGB',(c*(w+4),r*(h+4)))
for i,im in enumerate(ims): S.paste(im,((i%c)*(w+4),(i//c)*(h+4)))
S.save(out,quality=80); print(S.size,len(ims))
