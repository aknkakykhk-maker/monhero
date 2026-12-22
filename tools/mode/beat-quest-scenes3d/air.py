# 章の中の空気の流れを付ける(空を合わせた絵 -> 仕上げの前)。描き直さずに、夜の色・霧の濃さ・地平の明るさだけを話の順に変える。暖かい灯りは残す
#   python air.py <入力 -k.png> <出力.png> <型 -m.png> 赤,緑,青 霧の量 霧の色 [霧の高さ .5] [全体の明るさ 1]
import sys, cv2, numpy as np
a = sys.argv; im = cv2.imread(a[1])[..., ::-1].astype(np.float32)/255; H, W = im.shape[:2]; m = cv2.imread(a[3], 0).astype(np.float32)/255; m = cv2.resize(m, (W, H))
g = np.array([float(x) for x in a[4].split(',')], np.float32); q = float(a[5]); c = np.array([int(a[6][i:i+2], 16)/255 for i in (1, 3, 5)], np.float32); hz = float(a[7]) if len(a) > 7 else .5; ex = float(a[8]) if len(a) > 8 else 1
lum = im.mean(2); w = np.clip((im[..., 0]-im[..., 2]-.10)*5, 0, 1)*np.clip((lum-.35)*4, 0, 1); w = np.clip(cv2.GaussianBlur(w, (0, 0), W*.010)*1.4+w, 0, 1)[..., None]
o = im*g*ex; o = o*(1-w)+np.clip(im*(1.06, 1.02, .96), 0, 1)*w
rg = np.random.default_rng(7); n = sum(cv2.resize(rg.normal(0, 1, (max(2, int(k*.5)), k)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)/k**.5 for k in (4, 8, 16, 32)); n = (n-n.min())/(n.max()-n.min())
y = np.linspace(0, 1, H)[:, None]; band = np.exp(-((y-hz)/.17)**2)+.30*np.exp(-((y-hz-.22)/.16)**2); f = np.clip(q*band*(.45+1.1*n), 0, .92)*(1-.55*w[..., 0]); f = f[..., None]
o = o*(1-f)+c*f; cv2.imwrite(a[2], (np.clip(o, 0, 1)*255+.5).astype(np.uint8)[..., ::-1])
