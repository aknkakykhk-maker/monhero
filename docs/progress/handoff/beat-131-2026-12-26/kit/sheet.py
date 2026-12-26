from PIL import Image,ImageDraw,ImageFont
R='./res/';D='/home/user/monhero/docs/progress/beat-quest-train-hint-131-2026-12-26/'
F=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',26)
for s,c in(('844x390',2),('390x844',4),('320x568',4),('568x320',2)):
    ims=[(f'{a} {l}',Image.open(f'{R}{v}-{n}-{s}.png').convert('RGB')) for n,l in(('train-min','いちばん低いLvで時間切れ'),('ticket','チケットの時')) for v,a in(('mae','前'),('ato','後'))]
    w=max(i.width for _,i in ims);h=ims[0][1].height+44;S=Image.new('RGB',(c*(w+16),(4//c)*(h+12)),'#fff');d=ImageDraw.Draw(S)
    for k,(t,i) in enumerate(ims):
        x,y=(k%c)*(w+16)+8,(k//c)*(h+12);d.text((x,y+6),t,fill='#111',font=F);S.paste(i,(x,y+44))
    S.save(D+f'hikaku-{s}.jpg',quality=85)
