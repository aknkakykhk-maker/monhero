# 4つの版の撮影の時刻のずれを、同じノーツの高さから見積もる(空中の線のすぐ上のいちばん低い赤い板の中心)
import json,bisect
import numpy as np
from PIL import Image
S='/tmp/claude-0/s/044287892989/scratchpad/'
def load(k):
    f=sorted(json.load(open(S+k+'/frames.json'))['frames'],key=lambda f:f['songMs']);return f,[x['songMs'] for x in f]
def y(k,ms,D):
    f,t=D[k];i=min(max(bisect.bisect_left(t,ms),0),len(t)-1)
    a=np.asarray(Image.open(S+k+'/'+f[i]['file']).convert('RGB')).astype(int)[120:300,300:1300]
    m=(a[...,0]>120)&(a[...,1]<75)&(a[...,2]<95);r=m.sum(1);ys=np.where(r>60)[0]
    if not len(ys):return None
    e=ys[-1];s=e
    while s-1 in set(ys):s-=1
    return (s+e)/2+120,t[i]
D={k:load(k) for k in('w2_off','x2_p80','x2_p65','x2_p50')}
ref={}
for k in D:
    out=[]
    for ms in range(66000,75000,45):
        p=y(k,ms,D);out.append(p)
    ref[k]=out
def lag(k):
    # off の (高さ→時刻) に対して、同じ高さになる時刻の差
    d=[]
    for a,b,c in zip(ref['w2_off'],ref['w2_off'][1:],ref[k]):
        if a and b and c and 15<b[0]-a[0]<90 and abs(c[0]-a[0])<40:d.append((c[0]-a[0])/((b[0]-a[0])/(b[1]-a[1]))-(c[1]-a[1]))
    return len(d),round(float(np.median(d)),1) if d else None
for k in D:print(k,lag(k))
