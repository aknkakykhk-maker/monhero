#!/usr/bin/env python3
# ゲームの本物のロゴを、スタート画面の絵から輪郭に沿って切り抜き、円盤石の上に置いた題字の下地を作る。 logo.py <monster-hero のフォルダ> <素材のフォルダ>
import sys
from PIL import Image, ImageDraw, ImageFilter
G, R = sys.argv[1:3]; X0, Y0, K = 160, 1105, 3
P = [(941,82),(962,128),(990,168),(1060,182),(1132,206),(1156,182),(1158,216),(1236,268),(1290,240),(1352,244),(1366,206),(1440,184),(1500,170),(1572,172),(1640,205),(1700,226),(1748,220),(1690,276),(1640,322),(1664,366),(1720,362),(1672,412),(1650,436),(1702,440),(1650,478),(1700,545),(1832,648),(1668,622),(1640,656),(1672,676),(1600,686),(1612,722),(1590,730),(1608,762),(1580,770),(1594,826),(1500,800),(1482,772),(1440,784),(1200,824),(1004,866),(936,938),(872,868),(640,826),(480,798),(376,818),(372,794),(272,832),(280,790),(260,762),(288,712),(272,702),(206,684),(262,664),(206,602),(100,624),(32,652),(110,585),(186,492),(152,434),(196,430),(140,358),(214,364),(222,322),(110,216),(150,196),(215,178),(285,166),(360,176),(430,182),(478,230),(560,232),(624,228),(606,250),(660,240),(682,266),(765,216),(748,188),(790,200),(900,168),(918,128)]
src = Image.open(f'{G}/data/images/title-screen-xmas.jpg').convert('RGB').crop((X0, Y0, X0 + 640, Y0 + 330)).resize((1920, 990), Image.LANCZOS).filter(ImageFilter.UnsharpMask(3, 60, 2))
m = Image.new('L', (3840, 1980), 0); ImageDraw.Draw(m).polygon([(x * 2, y * 2) for x, y in P], fill=255); m = m.resize((1920, 990), Image.LANCZOS).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
logo = src.convert('RGBA'); logo.putalpha(m); logo = logo.crop((20, 70, 1850, 950)); w = 1010; logo = logo.resize((w, round(logo.height * w / logo.width)), Image.LANCZOS)
pad = 35; c = Image.new('RGBA', (1080, logo.height + 80)); sh = Image.new('RGBA', c.size); sh.paste((0, 0, 0, 215), (pad, 46), logo.getchannel('A')); c = Image.alpha_composite(c, sh.filter(ImageFilter.GaussianBlur(14))); c.alpha_composite(logo, (pad, 30)); c.save(f'{R}/text/logo.png')
# 円盤石: 全体が画面に収まる大きさ(直径 1000)。石の下地に置く
d = Image.open(f'{G}/images/home-refresh/ui/disc.webp').convert('RGBA').resize((1000, 1000), Image.LANCZOS).filter(ImageFilter.UnsharpMask(4, 80, 2)); b = Image.open(f'{R}/stone.jpg').convert('RGBA'); cy = 900
s = Image.new('RGBA', b.size); s.paste((0, 0, 0, 200), (40, cy - 500 + 26), d.getchannel('A')); b = Image.alpha_composite(b, s.filter(ImageFilter.GaussianBlur(24))); b.alpha_composite(d, (40, cy - 500))
import os; os.makedirs(f'{R}/coin', exist_ok=True); b.convert('RGB').save(f'{R}/coin/f00000.jpg', quality=95)
