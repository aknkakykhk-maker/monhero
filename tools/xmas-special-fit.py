#!/usr/bin/env python3
"""クリスマス特別編の立ち絵の表 xmasStandFit(monster-hero/src/parts/79-xmas-special.jsx)を測って書き出す。
使い方: python3 tools/xmas-special-fit.py   (全身画を作り直したら回し、出た行を表に貼る)
表情ごとに全身画の描き方の大きさが違うので、普通の顔に頭を重ねて(life-stand-from-fullbody.py と同じやり方)、
目の線・顔の真ん中・目から顎の長さを測り、どの表情でも顔が同じ大きさになる絵の高さを出す。"""
import importlib.util, json, os
from multiprocessing import Pool
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
_sp = importlib.util.spec_from_file_location('stand', os.path.join(HERE, 'assistant', 'life-stand-from-fullbody.py'))
import sys
sys.path.insert(0, os.path.join(HERE, 'assistant'))
L = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(L)
MARKS = json.load(open(os.path.join(HERE, 'assistant', 'life-stand-marks.json')))
WHO = ['mua', 'momosuke', 'atsu', 'kiki', 'kyuko', 'sorashido', 'erubin']
MOODS = ['normal', 'happy', 'excited', 'wink', 'surprise', 'troubled', 'crying', 'angry']
# 普通の顔の全身の高さ(縦390の画面の px)。人どうしの背と顔の大きさの釣り合いはここで決める
HEIGHT = dict(mua=520, momosuke=433, atsu=578, kiki=440, kyuko=520, sorashido=480, erubin=495, mua_santa=490, kyuko_santa=440)
# 重ね合わせが外れた絵(目で確かめて直した顔の長さ)
FACE_FIX = {('kyuko_santa', 'excited'): .0665, ('momosuke', 'troubled'): .0615}


def measure(arg):
    who, santa = arg
    name, mark = who + ('_santa' if santa else ''), MARKS[who + (':santa' if santa else '')]
    r = min(1, 700 / mark['fp'][1])
    mk = {k: mark[k] * r for k in ('top', 'eye', 'chin')}
    art = {}
    for m in MOODS:
        im = Image.open(f'{L.FB}/{name}__{m}.webp').convert('RGBA')
        art[m] = np.asarray(im.resize((round(im.width * r), round(im.height * r)), Image.BOX))
    base = art['normal']; top = L.bbox(base)[1]
    cx = L.head_cx(base, top, int(max(8, (mk['chin'] - top) * .8)))
    face = (mk['chin'] - mk['eye']) / base.shape[0]
    cells = []
    for m in MOODS:
        a = art[m]
        (dx, dy), k = ((0, 0), 1.) if m == 'normal' else L.align(base, a, mk, cx)
        f = FACE_FIX.get((name, m), (mk['chin'] - mk['eye']) * k / a.shape[0])
        h = round(HEIGHT.get(name, HEIGHT[who]) * face / f)
        cells.append(f"{m}:[{h},{(cx + dx) / a.shape[1]:.3f},{(mk['eye'] + dy) / a.shape[0]:.3f}]".replace('0.', '.'))
    return f"  {name}:{{{','.join(cells)}}},"


if __name__ == '__main__':
    with Pool() as p:
        print('\n'.join(p.map(measure, [(w, c) for w in WHO for c in (0, 1)], chunksize=1)))
