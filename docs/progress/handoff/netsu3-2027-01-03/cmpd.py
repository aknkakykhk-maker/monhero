import sys,os,glob
from PIL import Image,ImageChops
import numpy as np
a,b=sys.argv[1:3]
for f in sorted(glob.glob(a+'/*.png')):
    n=os.path.basename(f);A=Image.open(f).convert('RGB');B=Image.open(b+'/'+n).convert('RGB')
    if A.size!=B.size: print(n,A.size,B.size);continue
    d=np.asarray(ImageChops.difference(A,B)).max(2);ys,xs=np.where(d>16)
    print(n,A.size,'最大',d.max(),'8超 %.4f%%'%((d>8).mean()*100),'16超 %.4f%%'%((d>16).mean()*100),(xs.min(),ys.min(),xs.max(),ys.max()) if len(xs) else '')
