import json,sys
from PIL import Image,ImageDraw,ImageFont
F=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',17)
for n,l in json.load(open(sys.argv[1])).items():
    w,h=260,563;S=Image.new('RGB',(3*(2*w+14),2*(h+28)),'white');d=ImageDraw.Draw(S)
    for k,i in enumerate(l):
        x,y=k%3*(2*w+14),k//3*(h+28);d.text((x+4,y+5),f'第{n}話 {i}　左 前・右 後',font=F,fill='black')
        for j,o in enumerate('BA'):S.paste(Image.open(f'out/{o}/{n}-{i:03d}.jpg').resize((w,h),Image.LANCZOS),(x+j*(w+2),y+26))
    S.save(f'{sys.argv[2]}/ep{int(n):02d}-before-after.jpg',quality=86)
