import sys
from PIL import Image, ImageChops
import numpy as np
import os
S=os.environ.get('HEAT_OUT','/tmp/heat/out')+'/'
for t in sys.argv[3:]:
    a=Image.open(S+f'{sys.argv[1]}-{t}.png').convert('RGB');b=Image.open(S+f'{sys.argv[2]}-{t}.png').convert('RGB')
    if a.size!=b.size: print(t,a.size,b.size);continue
    D=ImageChops.difference(a,b);d=np.asarray(D).max(2);ys,xs=np.where(d>32);print(t,a.size,'最大',d.max(),'8超%.5f'%(d>8).mean(),'32超%.5f'%(d>32).mean(),(xs.min(),ys.min(),xs.max(),ys.max()) if len(xs) else '')
    D.point(lambda v:min(255,v*4)).save(S+f'diff-{t}.png')
