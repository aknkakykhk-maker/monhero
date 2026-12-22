# ボスの寄りに使う大きい絵を、元の絵から作る(描き直さない・まわりの空きを切って縮めるだけ)。 python3 boss-art.py  → boss-art/<敵の絵の名前>.webp
#   タクティクスの9体は元絵(tools/art-sources/enemies-tactics・長辺 1200〜1400)から。ムー・ジャック・サンタは、いまゲームにある絵がそのまま一番大きい(1024〜1536)ので作らない
import os,glob
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__));R=os.path.join(H,'../../..');O=f'{H}/boss-art';os.makedirs(O,exist_ok=True)
for f in sorted(glob.glob(f'{R}/tools/art-sources/enemies-tactics/*.png')):
    n=os.path.basename(f)[:-4].split('-',1)[1]
    if n=='awakened-moo':continue
    im=Image.open(f).convert('RGBA');b=im.getchannel('A').point(lambda v:255 if v>8 else 0).getbbox();c=im.crop(b);k=min(1,1440/max(c.size));c=c.resize((round(c.width*k),round(c.height*k)),Image.LANCZOS) if k<1 else c;p=f'{O}/{n}.webp';c.save(p,quality=88,method=6,alpha_quality=95);print(n,im.size,'→',c.size,os.path.getsize(p)//1024,'KB')
