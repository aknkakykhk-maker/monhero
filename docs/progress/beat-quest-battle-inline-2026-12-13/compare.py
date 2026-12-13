# モンヒロバトル・今のビートクエスト・案(技を選ぶ)を同じ大きさで並べる: python3 compare.py
from PIL import Image, ImageDraw, ImageFont
import os
D=os.path.dirname(os.path.abspath(__file__)); P=os.path.join(D,'..')
f=ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',22)
def sheet(items,w,h,out):
    W=len(items)*(w+10)+10; im=Image.new('RGB',(W,h+50),(17,17,17)); d=ImageDraw.Draw(im)
    for k,(lab,src,crop) in enumerate(items):
        x=10+k*(w+10); d.text((x,10),lab,font=f,fill=(255,255,255))
        s=Image.open(src).convert('RGB')
        if crop: s=s.crop(crop)
        s=s.resize((w,int(s.height*w/s.width))) if s.width!=w else s
        im.paste(s.crop((0,0,w,min(h,s.height))),(x,40))
    im.save(out,quality=82)
sheet([('モンヒロバトル(手本)',f'{P}/battle-readable-2026-12-06/tactics-play-390-after.png',None),
       ('今のビートクエスト',f'{P}/beat-quest-face-dye-2026-12-13/shots/after-battle-390x844.webp',None),
       ('案: 技を選ぶ',f'{D}/mock-390x844-0-pick.png',None),
       ('案: 叩いている途中',f'{D}/mock-390x844-2-tapping.png',None)],390,844,f'{D}/compare-390x844.jpg')
sheet([('モンヒロバトル(手本)',f'{P}/battle-readable-2026-12-06/numbers-844-after.png',(6,6,654,305)),
       ('今のビートクエスト',f'{P}/beat-quest-face-dye-2026-12-13/shots/after-battle-844x390.webp',None),
       ('案: 技を選ぶ',f'{D}/mock-844x390-0-pick.png',None)],844,390,f'{D}/compare-844x390.jpg')
