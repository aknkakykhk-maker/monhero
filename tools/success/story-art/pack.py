# 描いた絵をゲームの絵にまとめる。 python3 pack.py <描いた絵のフォルダ> <夕方・夜の絵のフォルダ> <出す先 monster-hero/images/success/story>
import sys, glob, os
from PIL import Image, ImageEnhance
B, G, O = sys.argv[1:4]
for n in ('rock', 'beach', 'hall', 'stand'):
    a = Image.open(f'{B}/p-{n}.png').convert('RGB'); a = ImageEnhance.Contrast(a).enhance(1.12 if n == 'rock' else 1.05); a = ImageEnhance.Color(a).enhance(1.3 if n == 'rock' else 1.12); a.save(f'{O}/{n}.webp', quality=84, method=6)
for n, o, h in (('rock', 'oiwa', 460), ('rock2', 'oiwa-ware', 480), ('omamori', 'omamori', 400), ('kit', 'kit', 340), ('soup', 'soup', 330), ('plate', 'plate', 230), ('feast', 'feast', 380), ('bundle', 'bundle', 340)):
    a = Image.open(f'{B}/s-{n}.png').convert('RGBA'); a = Image.merge('RGBA', (*ImageEnhance.Color(ImageEnhance.Contrast(ImageEnhance.Brightness(a.convert('RGB')).enhance(0.9 if n[:4] == 'rock' else 1)).enhance(1.12 if n[:4] == 'rock' else 1)).enhance(1.15 if n[:4] == 'rock' else 1).split(), a.getchannel('A'))); a = a.crop(a.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()); w = round(a.width * h / a.height); a.resize((w, h), Image.LANCZOS).save(f'{O}/{o}.webp', quality=86, method=6); print(o, round(w / h, 2))
for f in glob.glob(f'{G}/*-tate.webp'): n = os.path.basename(f)[:-10]; open(f'{O}/{n}.webp', 'wb').write(open(f, 'rb').read())
