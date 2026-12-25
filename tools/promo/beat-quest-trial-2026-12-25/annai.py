#!/usr/bin/env python3
"""演奏の見せ方の案の止め絵: 今 / 案1(4対3で大きく)/ 案2(上に演奏・下に技)。 annai.py <今の横長コマ> <4対3の演奏コマ> <4対3の技コマ> <出す jpg>"""
import sys; from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
F = '/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf'; W, H = 1080, 1920
def bg(im): b = im.resize((int(im.width * H / im.height), H)); x = (b.width - W) // 2; return ImageEnhance.Brightness(b.crop((x, 0, x + W, H)).filter(ImageFilter.GaussianBlur(46))).enhance(0.75)
def txt(c, s, y, size): d = ImageDraw.Draw(c); d.text((W / 2, y), s, font=ImageFont.truetype(F, size), fill='white', anchor='mm', stroke_width=max(2, size // 22), stroke_fill='white'); return c
def shade(c, s, y, size): l = Image.new('L', c.size, 0); d = ImageDraw.Draw(l); d.text((W / 2, y), s, font=ImageFont.truetype(F, size), fill=255, anchor='mm', stroke_width=size // 6); c.paste((10, 12, 40), (0, 0), l.filter(ImageFilter.GaussianBlur(7))); return txt(c, s, y, size)
fit = lambda im: im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
now, play, hit = [Image.open(x).convert('RGB') for x in sys.argv[1:4]]
a = bg(now); f = fit(now); a.paste(f, (0, 600)); shade(a, '叩くと、技になる', 430, 104); shade(a, 'Monster Hero', 1180, 40)
b = bg(play); f = fit(play); b.paste(f, (0, 520)); shade(b, '叩くと、', 210, 128); shade(b, '技になる', 365, 128); shade(b, 'Monster Hero', 1410, 46)
c = bg(play); c.paste(fit(play), (0, 170)); c.paste(fit(hit), (0, 990)); ImageDraw.Draw(c).rectangle((0, 980, W, 990), fill='white'); shade(c, '叩くと、技になる', 88, 108); shade(c, 'Monster Hero', 1862, 44)
o = Image.new('RGB', (W * 3 + 120, H + 90), 'white'); d = ImageDraw.Draw(o)
for i, (im, n) in enumerate(((a, '今'), (b, '案1: 横画面を4対3にして大きく'), (c, '案2: 上に演奏・下に技'))): o.paste(im, (i * (W + 60), 90)); d.text((i * (W + 60) + 10, 45), n, font=ImageFont.truetype(F, 56), fill='black', anchor='lm', stroke_width=1)
o.resize((o.width // 2, o.height // 2), Image.LANCZOS).save(sys.argv[4], quality=90)
