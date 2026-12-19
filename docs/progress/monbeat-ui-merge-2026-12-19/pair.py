# 前(左)と後(右)を1枚に並べる: python3 pair.py <前のフォルダ> <後のフォルダ> <名前> <出力フォルダ>
import sys
from PIL import Image
a,b,name,out=sys.argv[1:5]
for sz,w in (('390x844',300),('320x568',260),('844x390',520)):
    ims=[Image.open(f"{d}/{name}-{sz}.png").convert('RGB') for d in (a,b)]
    ims=[i.resize((w,round(i.height*w/i.width))) for i in ims]
    o=Image.new('RGB',(w*2+10,max(i.height for i in ims)),(24,24,24)); o.paste(ims[0],(0,0)); o.paste(ims[1],(w+10,0))
    o.save(f"{out}/{name}-{sz}.jpg",quality=74,optimize=True)
