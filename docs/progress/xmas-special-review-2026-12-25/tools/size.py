import json,sys,os,collections
from PIL import Image
import numpy as np
R='/home/user/monhero/monster-hero/'
cache={}
def bbox(src):
    if src in cache:return cache[src]
    im=Image.open(R+src).convert('RGBA');a=np.array(im)[:,:,3]>40
    ys=np.where(a.any(1))[0];xs=np.where(a.any(0))[0]
    cache[src]=(im.width,im.height,xs[0]/im.width,ys[0]/im.height,(xs[-1]+1)/im.width,(ys[-1]+1)/im.height)
    return cache[src]
def scr(f):
    w,h,l,t,r,b=bbox(f['src']);x,y,W,H=f['r'];k=min(W/w,H/h);dw,dh=w*k,h*k;ox=x+(W-dw)/2;oy=y+H-dh
    return [round(v,1) for v in (ox+l*dw,oy+t*dh,ox+r*dw,oy+b*dh)]
def who(f):
    if f['guest']:return f['guest']
    s=os.path.basename(f['src']);
    return s.split('_')[0].split('.')[0] if 'xmas-special' not in f['src'] else 'rabbit:'+s.split('.')[0]
if __name__=='__main__':
    D=sys.argv[1]
    for n in map(int,sys.argv[2].split(',')):
        rec=json.load(open(f'{D}/e{n}.json'));H=collections.defaultdict(list)
        for r in rec:
            if r['cg'] or r['insert']:continue
            for f in r['figs']:
                b=scr(f);H[who(f)].append((round(b[3]-b[1]),r['i'],len(r['figs']),b,r['paper'][1]))
        print('第%d話'%n)
        for k,v in sorted(H.items()):
            hs=[x[0] for x in v];c=collections.Counter((x[2],x[0]) for x in v)
            print('  %-16s 高さ %d〜%d px 出番%d'%(k,min(hs),max(hs),len(v)),' '.join(f'{a}人:{h}px×{m}' for (a,h),m in sorted(c.items())))
