# 撮った素材の「1〜2コマだけ別の画」になるちらつきを探す(前後は似ているのに、その間だけ大きく違うコマ)。 glitch.py <素材のフォルダ> [--fix]  … --fix は前のコマで埋める(当たりの光・揺れも拾うので、絵を見て決める。--only <名前,…> で絞る)
import sys, os, glob, shutil; sys.path.insert(0, os.path.dirname(__file__)); import numpy as np, ekonte
from PIL import Image; from concurrent.futures import ProcessPoolExecutor
def scan(a):
    d, fix = a; f = sorted(glob.glob(d + '/*.jpg')); g = [np.asarray(Image.open(x).convert('L').reduce(8).resize((54, 96)), float) for x in f]; out = []
    D = lambda i, j: abs(g[i] - g[j]).mean()
    for i in range(1, len(g) - 2):
        for n in (1, 2):
            if i + n < len(g) and D(i - 1, i) > 9 and D(i + n - 1, i + n) > 9 and D(i - 1, i + n) < .45 * min(D(i - 1, i), D(i + n - 1, i + n)):
                out.append((i, n, round(D(i - 1, i)), round(D(i - 1, i + n), 1)))
                if fix: [shutil.copy(f[i - 1], f[i + k]) for k in range(n)]
                break
    return d, len(f), out
if __name__ == '__main__':
    R = sys.argv[1]; S = sorted({s[2] for b in (1, 0) for s in ekonte.build(b)['shots'] if '/' in s[2]})
    if "--only" in sys.argv: S = sys.argv[sys.argv.index("--only") + 1].split(",")
    with ProcessPoolExecutor(4) as p:
        for d, n, o in p.map(scan, [(os.path.join(R, s), '--fix' in sys.argv) for s in S]):
            if o: print(os.path.relpath(d, R), n, o)
