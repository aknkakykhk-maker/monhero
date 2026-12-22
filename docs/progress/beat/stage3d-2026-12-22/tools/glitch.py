# glitch.py 名前… おかしな色(真っピンク/真水色の広い面)のコマを数える
import sys,json
import numpy as np
from PIL import Image
from multiprocessing import Pool
S='/tmp/claude-0/s/044287892989/scratchpad/'
def one(a):
    k,f=a;x=np.asarray(Image.open(S+k+'/'+f['file']).convert('RGB').resize((400,400),0)).astype(int)
    m=((x[...,0]>235)&(x[...,1]<25)&(x[...,2]>235))|((x[...,0]<25)&(x[...,1]>225)&(x[...,2]>225));return round(f['songMs']),int(m.sum())
if __name__=='__main__':
    with Pool(4) as p:
        for k in sys.argv[1:]:
            fr=json.load(open(S+k+'/frames.json'))['frames'];r=p.map(one,[(k,f) for f in fr],16);b=[q for q in r if q[1]>60];print(k,len(fr),'おかしい',len(b),b[:2],b[-2:])
