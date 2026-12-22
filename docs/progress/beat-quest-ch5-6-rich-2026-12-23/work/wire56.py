import re,os,hashlib
from PIL import Image, ImageEnhance
K='/tmp/claude-0/s/734829422156/scratchpad/kit/'; D='monster-hero/images/story-bg/'
P={5:'edge stump spring inn square red ridge brook shelf hollow counter garden gate exit'.split(),6:'entrance market inn watch ridge well road2 cart square deep gate slope'.split()}; NM={'road2':'cargoway'}
p='monster-hero/data/breeder.js'; s=open(p,encoding='utf8').read()
for ch,names in P.items():
    im=Image.open(f'{K}F{ch}/road.webp').convert('RGB').crop((0,600,1080,940)); im=ImageEnhance.Contrast(im).enhance(.60 if ch==5 else .85); im=ImageEnhance.Brightness(im).enhance(1.12); rd=f'{D}bq{ch}_bg_road.webp'; im.save(rd,quality=78,method=6); tot=os.path.getsize(rd); mx=0
    for n in names:
        m=NM.get(n,n); dst=f'{D}bq{ch}_bg_{m}.webp'; assert os.path.exists(dst),dst; im=Image.open(f'{K}F{ch}/{n}.webp').convert('RGB'); assert im.size==(1080,1080); q=82; im.save(dst,quality=q,method=6)
        while os.path.getsize(dst)>198000: q-=2; im.save(dst,quality=q,method=6)
        z=os.path.getsize(dst); tot+=z; mx=max(mx,z); h=hashlib.sha256(open(dst,'rb').read()).hexdigest()[:12]
        s,c=re.subn(rf'(images/story-bg/bq{ch}_bg_{m}\.webp\?v=)[0-9a-f]+',r'\g<1>'+h,s); assert c==1,(m,c)
    print(ch,len(names)+1,'枚',round(tot/1e6,2),'MB 最大',mx)
open(p,'w',encoding='utf8').write(s)
