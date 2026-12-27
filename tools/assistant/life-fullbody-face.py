#!/usr/bin/env python3
"""場面(助手ライフの「見る」)に立つ全身画の、顔の位置と大きさの表を出す(2026-12-23・H組)。

しくみ: 胸から上の立ち絵(stand-*・顔の点は 56-assistant-life-house.jsx の ASSISTANT_LIFE_STAND_FACE_OUTFIT)は全身画から切り出した物なので、
  立ち絵の「笑顔」を全身画の「笑顔」に重ね合わせて倍率と位置を求め、目・顎・頭のてっぺんの点を全身画の側へ移す。手で点を打たない。
出る数字: h … 全身画の高さが、場面の顔の長さ F(目から顎・m=1 の人)の何倍か / top・eye・chin … 絵の高さに対する割合 / x … 顔の真ん中(幅に対する割合)/ ok … 重なりの良さ
使い方: python3 tools/assistant/life-fullbody-face.py [確かめ絵.png]   (opencv-python-headless・pillow・numpy が要る。リポジトリの外の環境に入れる)
  全身画か立ち絵を作り直したら回し、出た行を 42-refresh-h.jsx の RFL_FULL_FACE へ写す
  --all を付けると、8つの表情を全部測り、56-assistant-life-now-talk.jsx の RFL_FULL_FACE_EX の行を出す(8分ほど。--part 0/2 と --part 1/2 で半分ずつ同時に回せる)
"""
import json, os, re, subprocess, sys
import cv2, numpy as np
from PIL import Image, ImageDraw
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); A = os.path.join(ROOT, 'monster-hero/images/assistant')
src = open(os.path.join(ROOT, 'monster-hero/src/parts/56-assistant-life-house.jsx'), encoding='utf8').read()
i = src.index('const ASSISTANT_LIFE_STAND_FACE_OUTFIT'); body = src[src.index('Object.freeze(', i):src.index('\n});', i) + 4]
FACE = json.loads(subprocess.run(['node', '-e', 'console.log(JSON.stringify(' + body.rstrip(';') + '))'], capture_output=True, text=True, check=True).stdout)
EC = float(re.search(r'ASSISTANT_LIFE_STAND_EC = ([\d.]+)', src)[1])
PRE = {'mua': 'myua'}
def flat(im, h):
    im = im.convert('RGBA'); im = im.resize((max(1, round(im.width * h / im.height)), h), Image.LANCZOS)
    bg = Image.new('RGBA', im.size, (120, 130, 150, 255)); bg.alpha_composite(im); return np.asarray(bg.convert('RGB'))
ARG = [a for a in sys.argv[1:]]; ALL = '--all' in ARG; PART = [int(v) for v in ARG[ARG.index('--part') + 1].split('/')] if '--part' in ARG else [0, 1]
PNG = next((a for a in ARG if a.endswith('.png')), None); EXPR = ['happy', 'normal', 'excited', 'wink', 'angry', 'crying', 'surprise', 'troubled'] if ALL else ['happy']; TABLE, COUNT = {}, 0
rows, tiles = [], []
for folder, who in FACE.items():
    if not folder.startswith('stand-'): continue
    outfit = folder[6:]
    for pid, f in who.items():
        name = pid if outfit == 'normal' else f'{pid}_{outfit}'
        for ex in EXPR:
            COUNT += 1
            if COUNT % PART[1] != PART[0]: continue
            sp = f'{A}/{folder}/{PRE.get(pid, pid)}_{ex}.webp'; nsp = sp.replace(f'_{ex}.', '_normal.')
            fp = next((p for p in (f'{A}/fullbody-view/{name}__{ex}.webp', f'{A}/fullbody/{name}__{ex}.webp') if os.path.exists(p)), None)
            if not fp or not os.path.exists(sp): print('絵が無い', folder, pid, file=sys.stderr); continue
            st, full = Image.open(sp), Image.open(fp)
            bb = Image.open(nsp).convert('RGBA').getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()  # 顔の点は normal の見えている範囲で測ってある
            cut = (0.08, 0.72)  # 立ち絵のこの範囲(顔と胸)で重ねる
            best = None
            def look(H, rs):
                global best
                F = flat(full, H)
                pad = H // 5; F = cv2.copyMakeBorder(F, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=(120, 130, 150))
                for r in rs:
                    sh = max(8, round(H * r)); T = flat(st, sh); y0, y1 = round(sh * cut[0]), round(sh * cut[1]); al = np.asarray(st.convert('RGBA').getchannel('A').resize((T.shape[1], T.shape[0])))[y0:y1]
                    xs = np.nonzero(al.max(0) > 40)[0]; T = T[y0:y1, xs[0]:xs[-1] + 1]
                    if T.shape[0] > F.shape[0] or T.shape[1] > F.shape[1]: continue
                    m = cv2.matchTemplate(F, T, cv2.TM_CCOEFF_NORMED); _, v, _, p = cv2.minMaxLoc(m)
                    if best is None or v > best[0]: best = (v, r, (p[1] - y0 - pad) / H, (p[0] - xs[0] - pad) / H)
            look(300, np.arange(0.15, 0.95, 0.01)); c = best[1]; best = None; look(900, np.arange(c - 0.012, c + 0.012, 0.001))
            ok, r, oy, ox = best
            Y = lambda t: oy + r * (bb[1] + t * (bb[3] - bb[1])) / st.height
            X = ox + r * (bb[0] + f.get('cx', .5) * (bb[2] - bb[0])) / st.height
            e = (f['chin'] - f['eye']) / (EC * f['m'])
            row = dict(h=round(e / (Y(f['chin']) - Y(f['eye'])), 2), top=round(Y(f['top']), 4), eye=round(Y(f['eye']), 4), chin=round(Y(f['chin']), 4), x=round(X * full.height / full.width, 4))
            rows.append((name, row, ok)); TABLE.setdefault(name, []).append(f"happy: {round(full.width / full.height, 4)}" if ex == 'happy' else f"{ex}: [{row['h']}, {row['chin']}, {row['x']}, {round(full.width / full.height, 4)}]")
            if ok < 0.9: print('重なりが悪い(目で確かめる)', name, ex, f'{ok:.3f}', file=sys.stderr)
            if not ALL: print(f"  {json.dumps(name) if '-' in name else name}: {{ h: {row['h']}, top: {row['top']}, eye: {row['eye']}, chin: {row['chin']}, x: {row['x']} }}, // {ok:.3f}")
            t = Image.fromarray(flat(full, 700)); d = ImageDraw.Draw(t)
            for k, col in (('top', 'yellow'), ('eye', 'cyan'), ('chin', 'red')): d.line([(0, row[k] * 700), (t.width, row[k] * 700)], fill=col, width=2)
            d.line([(row['x'] * t.width, 0), (row['x'] * t.width, 250)], fill='lime', width=2); d.text((4, 300), f'{name} {ex}', fill='white'); tiles.append(t.crop((0, 0, t.width, 330)))
if ALL:
    for name, cells in TABLE.items(): print(f"  {json.dumps(name) if '-' in name else name}: {{ {', '.join(cells)} }},")
if PNG:
    o = Image.new('RGB', (8 * 260, 340 * ((len(tiles) + 7) // 8)), '#333')
    for k, t in enumerate(tiles): o.paste(t.crop((max(0, t.width // 2 - 128), 0, max(0, t.width // 2 - 128) + 256, 330)), (k % 8 * 260, k // 8 * 340))
    o.save(PNG)
