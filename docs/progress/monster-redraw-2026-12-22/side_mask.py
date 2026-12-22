#!/usr/bin/env python3
"""横の仮の絵と、その仮の染色マスク(赤=体 緑=葉 青=くちばし・目は抜く)。使い方: python3 side_mask.py <フォルダ>"""
import sys, os
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from side_prototype import *
out = sys.argv[1]; full = np.clip(np.maximum.reduce([leaf, body, beak, leg, arm]), 0, 1); cut(full).save(f'{out}/side-full.png')
m = np.zeros((N, N, 4), np.uint8); eye = mask([(490,140),(503,140),(517,190),(514,206),(504,204),(490,160)], .5) > .3
m[full > .5] = (255, 0, 0, 255); m[(leaf > .5) & (body < .9)] = (0, 255, 0, 255); m[beak > .5] = (0, 0, 255, 255); m[eye] = 0
Image.fromarray(m, 'RGBA').save(f'{out}/side-mask.png')
