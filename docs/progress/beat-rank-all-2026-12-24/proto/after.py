# 前後を並べた写真: python3 …/proto/after.py <前の止め絵のフォルダ> <後の止め絵のフォルダ>(後 = SHOT_DIR=… node tools/mode/rhythm-rank-all-check.js)
import sys, os
from PIL import Image, ImageDraw, ImageFont
B, A = sys.argv[1:3]; D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
import glob
F = next(iter(sorted(glob.glob('/usr/share/fonts/**/*CJK*Bold*', recursive=True)) + sorted(glob.glob('/usr/share/fonts/**/ipa*g*.ttf', recursive=True)) + sorted(glob.glob('/usr/share/fonts/**/*CJK*', recursive=True))))
for t, w, h, cols in (('yoko', 1000, 462, 2), ('tate', 440, 952, 6)):
    I = [('前: モード選びの「ランキング」を開いた所', f'{B}/{t}/beat-rank-hub-national.png'), ('後: 同じ所(みんな → 全曲)', f'{A}/{t}-1-all.png'), ('後: 最近の記録', f'{A}/{t}-2-recent.png'), ('後: 人', f'{A}/{t}-3-people.png'), ('後: 人から見る', f'{A}/{t}-4-person.png'), ('後: 行を押した先の曲選び', f'{A}/{t}-5-jump.png')]
    r = (len(I) + cols - 1) // cols; c = Image.new('RGB', (cols * (w + 20) + 20, r * (h + 56) + 16), '#f4f0e6'); d = ImageDraw.Draw(c); f = ImageFont.truetype(F, 26 if t == 'yoko' else 20)
    for i, (n, p) in enumerate(I):
        x, y = 20 + (i % cols) * (w + 20), 10 + (i // cols) * (h + 56); d.text((x, y), n, font=f, fill='#b3261e' if n[0] == '前' else '#1e6b3a'); c.paste(Image.open(p).convert('RGB').resize((w, h)), (x, y + 38))
    c.save(f'{D}/after-{t}.webp', quality=84); c.resize((1500, int(c.height * 1500 / c.width))).save(f'{A}/z-{t}.png')
