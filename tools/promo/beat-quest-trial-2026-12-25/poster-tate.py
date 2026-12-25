#!/usr/bin/env python3
"""社長が決めた正方形のポスターを、縦 1080×1920 の締めの画面にする。ポスターは描き変えず、上は空・下は草原の色で、端の色をぼかして続ける。
  python3 poster-tate.py <poster-square.jpg> <出す png>"""
import sys; from PIL import Image
s = Image.open(sys.argv[1]).convert('RGB').resize((1080, 1080), Image.LANCZOS); Y = 300; c = Image.new('RGB', (1080, 1920))
top = s.crop((0, 0, 1080, 40)).resize((4, 1), Image.BOX).resize((1080, Y + 60), Image.BICUBIC); bot = s.crop((0, 1056, 1080, 1080)).resize((4, 1), Image.BOX).resize((1080, 1920 - Y - 1080 + 60), Image.BICUBIC)
c.paste(top, (0, 0)); c.paste(bot, (0, Y + 1080 - 60)); m = Image.new('L', (1080, 1080), 255); G = 60
for y in range(G): m.paste(int(255 * y / G), (0, y, 1080, y + 1)); m.paste(int(255 * y / G), (0, 1079 - y, 1080, 1080 - y))
c.paste(s, (0, Y), m)
d = Image.new('L', (1, 1920), 0); [d.putpixel((0, y), int(110 * max(0, (y - Y - 1080) / (1920 - Y - 1080)))) for y in range(1920)]; c.paste(Image.new('RGB', c.size, (12, 26, 16)), (0, 0), d.resize(c.size))   # 下は字が読めるように、少しずつ暗く
c.save(sys.argv[2])
