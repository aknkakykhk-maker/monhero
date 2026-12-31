# 描き出したハロウィンの小物を、余白を切り・大きさをそろえて WebP にする。 python hw_props_pack.py <描いた所> <出力フォルダ>
import cv2, sys, os, glob, numpy as np
from PIL import Image
SRC, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True); tot = 0
SIZE = {'pump': (800, 750), 'cookie': (320, 320), 'gh': (360, 420), 'lantern': (330, 440), 'pail': (384, 416), 'chest': (800, 720), 'sweet': (160, 160), 'charm1': (416, 520), 'charm2': (416, 520), 'charm3': (416, 520), 'charm': (416, 520), 'sack': (480, 570), 'claw': (270, 330), 'arm': (225, 330), 'pack': (264, 264), 'stall': (1100, 483), 'hana': (640, 640), 'rail': (1500, 84), 'wrap': (420, 420), 'stack': (640, 612), 'feast': (1100, 808), 'tray': (704, 544), 'lan': (260, 360), 'hold': (420, 420), 'big': (700, 700), 'pool': (1080, 0), 'owan': (720, 645), 'crown': (560, 502), 'rokuro': (640, 640), 'dai': (600, 600), 'rig': (540, 0), 'taru': (280, 310), 'kane': (120, 0), 'tsuchi': (400, 400), 'big-body': (720, 675), 'big-open': (720, 675), 'futa': (260, 0)}; HALF = ('f', 'mat', 'rack'); HIGH = {'title': 460, 'w': 190, 'knife': 420}
# HALF … 1ますの大きさがそろうように、縦横とも同じ割合で縮める
for f in sorted(glob.glob(SRC+'/*.png')):
    n = os.path.basename(f)[:-4]; k = n if n in SIZE else n.split('-')[0]
    if k not in SIZE and k not in HIGH and k not in HALF: continue
    a = cv2.imread(f, -1).astype(np.float32)/65535
    if n.endswith('-lit') or n == 'charm1': m = np.clip((a[..., 1]-.58)/.12, 0, 1)*np.clip((.45-a[..., 0])/.2, 0, 1); a[..., 0] += m*.22; a[..., 1] += m*.17; a[..., 2] += m*.1 # 灯りのともった所を明るく
    im = Image.fromarray((np.clip(a[..., [2, 1, 0, 3]], 0, 1)*255+.5).astype(np.uint8))
    if k in HIGH: im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox()); im = im.resize((round(im.width*HIGH[k]/im.height), HIGH[k]), Image.LANCZOS)
    else: im = im.resize((SIZE[k][0], SIZE[k][1] or round(im.height*SIZE[k][0]/im.width)) if k in SIZE else (im.width//2, im.height//2) if k == 'f' else (im.width*3//4, im.height*3//4), Image.LANCZOS)
    p = f'{OUT}/{n}.webp'; im.save(p, quality=88, alpha_quality=92, method=6); tot += os.path.getsize(p); print(n, im.size, round(im.height/im.width, 3), os.path.getsize(p)//1024, 'KB')
print('合計', tot//1024, 'KB')
