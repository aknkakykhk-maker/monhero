#!/usr/bin/env python3
# 事件簿の助手の立ち絵(stand-santa)の、見せ方ごとに見える所の左右の端を測り、画面の部品の表 XMAS_NOVEL_STAND_SPANS に書く(総点検 AT-2611E-137)。
#   寄り=胸(chest)より上・ふだん=腰(waist)より上・引き=全部。chest・waist は 79-screen-xmas-novel.jsx の XMAS_NOVEL_MARKS から読む。
#   表情ごとにポーズ(立てた指・広げた腕)が違うので、表情ごとに測る。絵を差し替えたら回し直す
# 使い方: python3 tools/novel/xmas-novel-stand-spans.py          差があれば知らせる(書かない)
#         python3 tools/novel/xmas-novel-stand-spans.py --write  表を書き直す
import os, re, sys
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
JSX = os.path.join(ROOT, 'monster-hero/src/parts/79-screen-xmas-novel.jsx')
DIR = os.path.join(ROOT, 'monster-hero/images/assistant/stand-santa')
WHO = ['atsu', 'myua', 'sorashido', 'kiki', 'momosuke', 'kyuko', 'erubin']
FACES = ['normal', 'happy', 'wink', 'surprise', 'troubled', 'angry', 'crying', 'excited']
src = open(JSX, encoding='utf8').read()
rows = []
for who in WHO:
    m = re.search(r'\n  %s: \{ chest: ([0-9.]+), waist: ([0-9.]+)' % who, src)
    if not m: sys.exit(f'{who}: XMAS_NOVEL_MARKS に chest・waist が無い')
    chest, waist = float(m.group(1)), float(m.group(2))
    cells = []
    for face in FACES:
        p = os.path.join(DIR, f'{who}_{face}.webp')
        if not os.path.exists(p): continue
        a = Image.open(p).convert('RGBA').getchannel('A')
        W, H = a.size
        a = a.resize((W // 4, H // 4)) if W > 800 else a
        w, h = a.size
        px = a.load()
        out = []
        for cut in (chest, waist, 1.0):
            ys = int(h * cut)
            xs = [x for x in range(w) if any(px[x, y] > 40 for y in range(0, ys, 2))]
            out += [round(min(xs) / w, 3), round((max(xs) + 1) / w, 3)] if xs else [0, 1]
        cells.append(f"{face}: [{', '.join(str(v) for v in out)}]")
    rows.append(f"  {who}: {{ {', '.join(cells)} }},")
table = ('// <stand-spans> 作り直し: python3 tools/novel/xmas-novel-stand-spans.py --write(手で直さない)\n'
         '//   人 → 表情 → [寄りの左, 右, ふだんの左, 右, 引きの左, 右](絵の幅に対する割合。見せ方の切れ目より上に描かれている所)\n'
         'const XMAS_NOVEL_STAND_SPANS = Object.freeze({\n' + '\n'.join(rows) + '\n});\n// </stand-spans>')
pat = re.compile(r'// <stand-spans>.*?// </stand-spans>', re.S)
if not pat.search(src): sys.exit('79-screen-xmas-novel.jsx に // <stand-spans> の印が無い')
now = pat.search(src).group(0)
if now == table: print('OK: 立ち絵の見える所の表は絵と合っている'); sys.exit(0)
if '--write' in sys.argv:
    open(JSX, 'w', encoding='utf8').write(src.replace(now, table)); print('書いた: XMAS_NOVEL_STAND_SPANS')
else:
    print('NG: 立ち絵の見える所の表が絵と合っていない(--write で作り直す)'); sys.exit(1)
