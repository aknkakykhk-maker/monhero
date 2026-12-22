# 一覧を作る: python3 sheet.py <出力> <列> <ファイル名=題> ...
import sys, subprocess
from PIL import Image, ImageDraw, ImageFont
B = 'monster-hero/images/story-bg/'; F = subprocess.run("fc-list :lang=ja file | head -1 | cut -d: -f1", shell=True, capture_output=True, text=True).stdout.strip()
out, cols, L, w = sys.argv[1], int(sys.argv[2]), [a.split('=') for a in sys.argv[3:]], 420
ft = ImageFont.truetype(F, 22); h = w + 36; im = Image.new('RGB', (cols * w, -(-len(L) // cols) * h), '#1b1420'); d = ImageDraw.Draw(im)
for i, (f, t) in enumerate(L):
    x, y = i % cols * w, i // cols * h; im.paste(Image.open(B + f).convert('RGB').resize((w - 8, w - 8), Image.LANCZOS), (x + 4, y + 4)); d.text((x + 10, y + w + 2), t, font=ft, fill='#fff2d8')
im.save(out, quality=86)
