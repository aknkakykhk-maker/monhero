"""全身画の「囲まれた透明の穴」を数えて、位置を枠で囲んだ絵を書く(見るだけ・絵は変えない)。
  python3 tools/assistant/kiki-twintail-hair/hole_list.py <全身画の名前 例 kyuko> <出力フォルダ>
  穴には、髪の輪のように正しい物も入る。直すかは絵を見て決める
"""
import os,sys
from PIL import Image,ImageDraw
import numpy as np
from scipy import ndimage as nd
from concurrent.futures import ProcessPoolExecutor as P
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','monster-hero/images/assistant/fullbody','')
NAME,OUT=sys.argv[1:3]
E='normal happy wink surprise troubled angry crying excited'.split()
def f(e):
    im=Image.open(A+f'{NAME}__{e}.webp').convert('RGBA');a=np.array(im);l,n=nd.label(a[...,3]<=128,np.ones((3,3)));s=np.bincount(l.ravel());s[0]=0;bg=s.argmax();out=[];tiny=0
    for i,b in enumerate(nd.find_objects(l),1):
        if i==bg:continue
        if s[i]<40:tiny+=1;continue
        out.append((int(s[i]),b[1].start,b[1].stop,b[0].start,b[0].stop))
    out.sort(reverse=True)
    z=Image.new('RGBA',im.size,(30,34,52,255));z.alpha_composite(im);bb=im.getchannel('A').point(lambda v:255*(v>20)).getbbox()
    d=ImageDraw.Draw(z)
    for ar,x0,x1,y0,y1 in out:
        if ar<4000:d.rectangle((x0-6,y0-6,x1+6,y1+6),outline=(90,255,140,255),width=2)
    z=z.convert('RGB').crop((bb[0],bb[1],bb[2],bb[1]+int((bb[3]-bb[1])*.47)));z=z.resize((900,int(z.height*900/z.width)),1);z.save(os.path.join(OUT,f'holes_{NAME}_{e}.png'))
    return e,im.size,out,tiny
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    with P(4) as p:
        for e,sz,o,t in p.map(f,E):print(e,sz,'40画素未満の穴',t,'個 /',' '.join(f'{a}px(x{x0}-{x1},y{y0}-{y1})' for a,x0,x1,y0,y1 in o))
