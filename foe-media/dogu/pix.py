# pix.py 前 後 : 同じ番号のコマの画素の差(平均・最大の平均コマ)
import sys,glob,json
from PIL import Image,ImageChops,ImageStat
a,b=[sorted(glob.glob(f'__S__/st/{k}/*/'))[0] for k in sys.argv[1:3]];A,B=[json.load(open(x+'info.json')) for x in(a,b)]
sh=round((B['hit']-A['hit'])/33.33);R=[]
for i in range(A['frames']):
    try:x,y=Image.open(f'{a}{i:05d}.jpg').convert('RGB'),Image.open(f'{b}{i+sh:05d}.jpg').convert('RGB')
    except Exception:continue
    R.append((sum(ImageStat.Stat(ImageChops.difference(x,y)).mean)/3,i))
print(sys.argv[1:],A['frames'],B['frames'],'ずれ',sh,B['hit']-A['hit'],'平均差 %.2f'%(sum(r[0] for r in R)/len(R)),'大きい順',[(round(v,1),i) for v,i in sorted(R)[::-1][:6]])
