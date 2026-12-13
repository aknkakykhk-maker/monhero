# 止め絵の案を並べた1枚(縦6枚の列・横6枚の升)を作る: python3 sheet.py
from PIL import Image, ImageDraw, ImageFont
import os
D=os.path.dirname(os.path.abspath(__file__))
N=['0-pick','1-start','2-tapping','3-finish','4-total','5-guard']
L=['0 技を選ぶ','1 ターンの始まり','2 叩いている途中','3 フィニッシュ','4 合計ダメージ','5 敵のターン(防ぐ)']
f=ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',22)
for o,(w,h),cols in [('390x844',(390,844),6),('844x390',(844,390),3)]:
    rows=(6+cols-1)//cols; W=cols*(w+10)+10; H=rows*(h+40)+10
    im=Image.new('RGB',(W,H),(17,17,17)); d=ImageDraw.Draw(im)
    for k,n in enumerate(N):
        x=10+(k%cols)*(w+10); y=10+(k//cols)*(h+40)
        d.text((x,y),L[k],font=f,fill=(255,255,255)); im.paste(Image.open(f'{D}/mock-{o}-{n}.png').convert('RGB'),(x,y+30))
    im.save(f'{D}/mock-sheet-{o}.jpg',quality=82)
