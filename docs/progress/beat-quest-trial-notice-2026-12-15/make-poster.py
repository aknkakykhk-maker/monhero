from PIL import Image, ImageDraw, ImageFont
import sys
R='tools/art-sources/beat-quest-trial/received/'
F='/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf'
TXT='12月15日 15時 公開'
GOLD=(246,222,160)
def put(src, out, size, cx, cy, fs, sw, scale=4):
    im=Image.open(R+src).convert('RGB')
    W,H=im.size
    big=im.resize((W*scale,H*scale), Image.LANCZOS)
    d=ImageDraw.Draw(big)
    f=ImageFont.truetype(F, fs*scale)
    d.text((cx*scale, cy*scale), TXT, font=f, fill=GOLD, anchor='mm', stroke_width=sw*scale//2, stroke_fill=GOLD)
    bb=d.textbbox((cx*scale, cy*scale), TXT, font=f, anchor='mm', stroke_width=sw*scale//2)
    print(out, 'text box (orig px)', [round(v/scale,1) for v in bb])
    big.resize(size, Image.LANCZOS).save(out, quality=90, optimize=True, progressive=True)
put('beat-quest-trial-notice-square.png','monster-hero/images/events/beat-quest-trial-notice.jpg',(880,880),512,954,36,1)
put('beat-quest-trial-notice-wide_v2.png','monster-hero/images/events/beat-quest-trial-notice-wide.jpg',(1000,500),258.5,734,17,1)
