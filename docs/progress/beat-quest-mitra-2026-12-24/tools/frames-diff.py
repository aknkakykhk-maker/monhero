import os,sys,numpy as np
from PIL import Image
S=sys.argv[1]+'/fr/'
for n in sys.argv[2:]:
    a,b=S+n+'-old/',S+n+'-new/';fs=sorted(os.listdir(a));bad=[]
    for f in fs:
        d=np.abs(np.asarray(Image.open(a+f).convert('RGB')).astype(int)-np.asarray(Image.open(b+f).convert('RGB')).astype(int))
        if d.max(): bad.append((f,int(d.max()),round(float(d.mean()),4)))
    print(n,len(fs),len(os.listdir(b)),'違うコマ',len(bad),bad[:8])
