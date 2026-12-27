# 並べる: python3 cs.py <名前> <頭文字(glob)> <出力> [高さ] [回す]
import sys,glob
from PIL import Image,ImageDraw
n,g,o=sys.argv[1:4]; h=int(sys.argv[4]) if len(sys.argv)>4 else 500; rot=int(sys.argv[5]) if len(sys.argv)>5 else 0
fs=sorted(glob.glob(f'run/{n}/{g}.png')); ims=[]
for f in fs:
    m=Image.open(f).convert('RGB'); m=m.rotate(rot,expand=True) if rot else m; m=m.resize((round(m.width*h/m.height),h)); ImageDraw.Draw(m).text((3,3),f.split('/')[-1][:-4],fill=(255,40,40)); ims.append(m)
w=max(i.width for i in ims); c=max(1,min(len(ims),1900//(w+4))); r=-(-len(ims)//c); S=Image.new('RGB',(c*(w+4),r*(h+4)))
for i,m in enumerate(ims): S.paste(m,((i%c)*(w+4),(i//c)*(h+4)))
S.save(o,quality=85); print(S.size,len(ims))
