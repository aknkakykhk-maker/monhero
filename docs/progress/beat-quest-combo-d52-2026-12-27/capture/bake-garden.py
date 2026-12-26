#!/usr/bin/env python3
# 合体技 d52「朝つゆのしずく」の場所の絵(夜明けの庭・朝の庭)を焼く。
# 元の絵は、ゲームにある物語の背景 images/story-bg/bq3_bg_herb_hill.jpg(ハーブの丘)。光の色だけを替える
# 使い方: python3 docs/progress/beat-quest-combo-d52-2026-12-27/capture/bake-garden.py(Pillow と numpy)
import os
import numpy as np
from PIL import Image, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../monster-hero/images/')
W, H = 1400, 960
im = Image.open(R + 'story-bg/bq3_bg_herb_hill.jpg').convert('RGB').crop((0, 170, 1254, 1030)).resize((W, H), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4, 50, 2))
A = np.asarray(im).astype(np.float32) / 255
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); yy /= H; xx /= W
lum = (A @ np.array([.3, .59, .11], np.float32))[..., None]
def grad(stops):
    p = np.array([s[0] for s in stops]); c = np.array([s[1] for s in stops], np.float32) / 255
    return np.stack([np.interp(yy, p, c[:, i]) for i in range(3)], -1)
def soft(x, y, r, k=1.0): return np.exp(-(((xx - x) * k) ** 2 + ((yy - y) * H / W) ** 2) / r ** 2)[..., None]
SUN = (.79, .27)
def out(a, name):
    o = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); p = R + f'fx/battle/{name}.webp'; o.save(p, quality=92, method=6); print(p, os.path.getsize(p), o.size)
# 夜明け: 青い影の庭。海の向こうだけ、だいだい色
sky = np.clip((A[..., 2:3] - A[..., 0:1]) * 2.2, 0, 1) * np.clip((.46 - yy[..., None]) * 6, 0, 1)
a = A * .62 + lum * .38; a = a * grad([(0, (120, 124, 214)), (.3, (196, 156, 206)), (.45, (138, 136, 206)), (1, (84, 96, 176))])
a = a * (1 - sky * .7) + grad([(0, (92, 104, 196)), (.16, (168, 142, 210)), (.3, (255, 190, 164)), (1, (255, 200, 150))]) * sky * .7
a = 1 - (1 - a) * (1 - soft(*SUN, .2, .8) * np.array([.62, .36, .16], np.float32)); out(a, 'bq-scene-garden-dawn')
# 朝: 金色の光が、右の海のほうから差す
b = A * grad([(0, (246, 246, 255)), (.35, (255, 250, 232)), (1, (255, 244, 214))]); b = b + (b - .5) * .06
b = 1 - (1 - b) * (1 - soft(*SUN, .34, .7) * np.array([.52, .42, .2], np.float32)); out(b, 'bq-scene-garden-day')
