#!/usr/bin/env python3
"""社長が決めた正方形のポスターを、縦 1080×1920 の締めの画面にする。ポスターは描き変えない。
上下は、ゲームの風車の丘の絵(images/story-bg/bq_op_02_windmill.jpg)の空と草原を、ポスターの端の色に合わせて続ける。
  python3 poster-tate.py <poster-square.jpg> <風車の丘の絵> <出す png>"""
import sys, numpy as np; from PIL import Image, ImageFilter
Y = 330; s = Image.open(sys.argv[1]).convert('RGB').resize((1080, 1080), Image.LANCZOS); w = Image.open(sys.argv[2]).convert('RGB').resize((1080, 1920), Image.LANCZOS); S = np.asarray(s).astype(float); W = np.asarray(w).astype(float)
def match(part, edge, near):   # 続きの絵の色を、ポスターの端の色へ寄せる。端に近いほど強く
    lo = lambda a: np.asarray(Image.fromarray(a.clip(0, 255).astype('uint8')).resize((6, 1), Image.BOX).resize((1080, 1), Image.BICUBIC)).astype(float)
    d = lo(edge) - lo(part[near]); k = np.linspace(0, 1, len(part))[:, None, None]; k = k if near.start != 0 else k[::-1]; return part + d * (0.25 + 0.75 * k ** 2)
rs = lambda a, h: np.asarray(Image.fromarray(a.astype('uint8')).resize((1080, h), Image.LANCZOS)).astype(float)
top = match(rs(W[0:310], Y + 60), S[:26], slice(-40, None)); bot = match(rs(W[1010:1500], 1920 - Y - 1080 + 60), S[-26:], slice(0, 40)); dk = np.linspace(1, 0.62, len(bot))[:, None, None]; bot = bot * dk   # 下は字が読めるように、少しずつ暗く
c = np.zeros((1920, 1080, 3)); c[:Y + 60] = top; c[Y + 1080 - 60:] = bot; m = np.ones((1080, 1, 1)); G = 24; m[:G, 0, 0] = np.linspace(0, 1, G); m[-G:, 0, 0] = np.linspace(1, 0, G)
c[Y:Y + 1080] = c[Y:Y + 1080] * (1 - m) + S * m; Image.fromarray(c.clip(0, 255).astype('uint8')).save(sys.argv[3])
