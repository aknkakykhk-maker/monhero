#!/usr/bin/env python3
"""助手の顔アイコン(images/assistant/**/face/*.webp)を、大きい絵から切り出す(2026-12-24 r1223-416・432)。

絵は描き直さない。切る・縮めるだけで、背景は透明のまま。地の色と枠は画面側(tools/site-source.html の「助手の顔アイコンの地」と AssistantFace)で付ける。
切る場所は face-icons-crops.json に1枚ずつ書いてある: x・y … 元の絵での左上 / side … 一辺 / source … 測った絵の大きさ。
目の高さは枠の上から52〜60%、耳・王冠・帽子はなるべく入れる、で全員をそろえた。

  python3 tools/assistant/face-icons-cut.py            今の顔アイコンが表のとおりか確かめる
  python3 tools/assistant/face-icons-cut.py --write    切り直して書き出す(元の絵を差し替えたら、表を直してから)。
        書き出しは png。続けて node tools/image/png-to-webp.js images/assistant --write で劣化なしの webp に替える
"""
import json, os, sys
from multiprocessing import Pool
from PIL import Image, ImageChops

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'monster-hero', 'images', 'assistant')
TABLE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'face-icons-crops.json')
SIZE = 256


def cut(item):
    name, c = item
    outfit, base = name.split('face/')
    src = os.path.join(ROOT, outfit, base)
    im = Image.open(src).convert('RGBA')
    if list(im.size) != c['source']:
        return name, None, f'元の絵の大きさが変わった {im.size} ← {c["source"]}'
    if c['side'] < SIZE:
        return name, None, f'一辺が {SIZE} より小さい(引き伸ばしになる)'
    box = (c['x'], c['y'], c['x'] + c['side'], c['y'] + c['side'])
    # 透けた縁の色がにじまないよう、透け方を掛けてから縮める
    return name, im.crop(box).convert('RGBa').resize((SIZE, SIZE), Image.LANCZOS).convert('RGBA'), ''


def same(path, im):
    # 絵の道具の版の違いで1〜2段ずれることがあるので、色の差は3段まで同じとみなす(切る場所が違えば大きくずれる)
    if not os.path.exists(path):
        return False
    a = Image.open(path).convert('RGBA')
    return a.size == im.size and max(hi for _, hi in ImageChops.difference(a.convert('RGBa'), im.convert('RGBa')).getextrema()) <= 3


def main():
    write = '--write' in sys.argv
    with open(TABLE) as f:
        table = json.load(f)
    bad = 0
    with Pool() as pool:
        for name, im, err in pool.imap(cut, sorted(table.items()), chunksize=4):
            path = os.path.join(ROOT, name)
            if im is None:
                bad += 1
                print('NG', name, err)
            elif write:
                im.save(os.path.splitext(path)[0] + '.PNG', optimize=True)
                if name.startswith('face/atsu_') and 'sleep' not in name:  # マーケットのあつのアイコンは、助手の顔と同じ絵(atsu-check.js)
                    im.save(os.path.join(ROOT, '..', 'breeder-icons', os.path.splitext(os.path.basename(name))[0] + '.png'), optimize=True)
            elif not same(path, im):
                bad += 1
                print('NG', name, '表のとおりの絵ではない')
    print(f'{"書き出した" if write else "確かめた"}: {len(table) - bad}/{len(table)}枚')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
