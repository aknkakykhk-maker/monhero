#!/usr/bin/env python3
"""いまのモッチーの粗い所と、目指す質を1枚に。使い方: python3 compare.py → quality.png"""
import os
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); I = os.path.join(H, '../../../monster-hero/images/')
F = lambda s: ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf', s)
o = lambda p: Image.open(I + p).convert('RGBA')
m, k, f = o('monsters/mocchi.png'), o('monsters/mocchi-dye-mask.PNG'), o('monsters/floriel.png')
W = Image.new('RGB', (1600, 2190), 'white'); d = ImageDraw.Draw(W); ink = (40, 50, 70)
def put(im, x, y, s, box=None, bg=(238, 241, 246)):
    c = im.crop(box) if box else im; g = Image.new('RGBA', c.size, bg + (255,)); g.alpha_composite(c); W.paste(g.resize((s, s), Image.LANCZOS).convert('RGB'), (x, y))
def row(y, title, items):
    d.text((24, y), title, font=F(34), fill=ink)
    for i, (im, box, t) in enumerate(items):
        put(im, 24 + i*392, y + 52, 376, box); d.multiline_text((24 + i*392, y + 438), t, font=F(22), fill=ink, spacing=6)
row(20, '1. いまの絵と、目指す質の手本', [(m, None, 'いまのモッチー'), (k, None, 'いまの染色マスク\n赤=体 緑=葉 青=くちばし'), (f, None, 'フロリエル(手本)'), (o('monsters/floriel-base.png'), None, 'フロリエル 変身前(手本)')])
row(560, '2. いまの絵の粗い所(拡大)', [(m, (170, 360, 430, 620), '影の縁がギザギザ\n白い塊がお腹に残る'), (m, (270, 760, 530, 1020), '足の影がにじんだ染み\n線の内側に白い縁'), (m, (300, 180, 560, 440), '頬の影が切れ切れ\n目とくちばしは良い'), (m, (640, 480, 900, 740), '腕に四角い影の跡\n外の線が細くて弱い')])
row(1110, '3. いまの染色マスクの粗い所(同じ場所)', [(k, (170, 360, 430, 620), '縁から点がはみ出す\nお腹の白い塊は染まらない'), (k, (270, 760, 530, 1020), '足と葉の境に\nくちばしの色(青)が混じる'), (k, (300, 180, 560, 440), '部位の境が階段状'), (k, (640, 480, 900, 740), '右手の端が切れて\n染まらない所がある')])
row(1660, '4. 手本の細かさ(フロリエルの拡大)', [(f, (380, 330, 640, 590), '線の太さがそろう'), (f, (380, 700, 640, 960), '影は面で2〜3段'), (f, (560, 250, 820, 510), '色の境がはっきり'), (f, (380, 30, 640, 290), '小さい物まで形が立つ')])
W.save(H + '/quality.png', optimize=True)
