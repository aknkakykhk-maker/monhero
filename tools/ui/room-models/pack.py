# 焼いた部屋の絵(PNG)を webp にして monster-hero/images/life-room へ置く:  python3 pack.py <PNGの置き場>
import sys, os, glob
from PIL import Image
dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'monster-hero', 'images', 'life-room'); os.makedirs(dst, exist_ok=True); t = 0
for f in sorted(glob.glob(os.path.join(sys.argv[1], '*.png'))):
    o = os.path.join(dst, os.path.basename(f)[:-4]+'.webp'); Image.open(f).save(o, 'WEBP', quality=90, alpha_quality=95, method=6); k = os.path.getsize(o); t += k; print(os.path.basename(o), Image.open(o).size, k//1024, 'KB')
print('合わせて', t//1024, 'KB')
