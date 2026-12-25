import json,sys,colorsys
from PIL import Image,ImageDraw,ImageFont
S='__S__/';f=ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',20);g=ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',17)
k=Image.open(S+'kijun.jpg').convert('RGB')
def fr(d,m):
    j=json.load(open(d+'/info.json'));return Image.open(f"{d}/{round((j['hit']+m)/33.33):05d}.jpg").convert('RGB')
A=S+'st/p1/7-どんどこ連打';B=S+'st/p2/8-仮面のカノン'
L=[('合体技 d05 途中の当たり',k.crop((301,0,597,642))),('合体技 d05 とどめ',k.crop((1201,0,1496,642))),('炎撃 当たり',Image.open(S+'en1.png').convert('RGB')),('仮面のカノン 1発目',fr(B,70)),('仮面のカノン 3発目(締め)',fr(B,690)),('どんどこ連打 4打目',fr(A,560)),('どんどこ連打 最後の1打',fr(A,950))]
w,h=290,628;o=Image.new('RGB',(w*7+6*4,h+84),'#111');D=ImageDraw.Draw(o)
for i,(n,im) in enumerate(L):
    im=im.resize((w,h),1);p=im.load();N=w*h;wh=lt=0
    for y in range(int(h*.12),int(h*.92)):
        for x in range(w):
            r,gg,b=p[x,y];m=max(r,gg,b)
            if min(r,gg,b)>=225: wh+=1
            if m>=235: lt+=1
    X=i*(w+4);o.paste(im,(X,80));D.text((X+6,6),n,font=f,fill='white');D.text((X+6,32),f'白い芯 {100*wh/N:.1f}%',font=g,fill='#ffe9a8');D.text((X+6,54),f'明るい所 {100*lt/N:.1f}%',font=g,fill='#ffe9a8');print(n,f'{100*wh/N:.1f} {100*lt/N:.1f}')
o.save(sys.argv[1],quality=88)
