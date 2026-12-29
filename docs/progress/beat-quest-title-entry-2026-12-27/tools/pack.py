# 配る絵を作る(どれも今ある絵の切り分け・夕日の色のせ)
from PIL import Image,ImageChops
import numpy as np,cv2,os
S='/tmp/claude-0/s/997896748307/scratchpad/';D='/home/user/monhero/monster-hero/images/ui/beat-quest-title/';os.makedirs(D,exist_ok=True)
def out(im,n,q=84): im.save(D+n+'.webp',quality=q,method=6);print(n,im.size,os.path.getsize(D+n+'.webp')//1024)
def tint(a):
    w,h=a.size;Y,X=np.mgrid[0:h,0:w];g=np.clip((Y/h)*.94+(1-X/w)*.12,0,1)[...,None]
    c0,c1=np.array([255,179,107.]),np.array([90,44,106.]);al=np.where(g<.45,1-(g/.45)*.67,.33+(g-.45)/.55*.67);col=np.where(g<.45,c0,c0+(c1-c0)*(g-.45)/.55)
    rgb=np.asarray(a.convert('RGB')).astype(float)/255;b=col/255
    sl=np.where(b<=.5,rgb-(1-2*b)*rgb*(1-rgb),rgb+(2*b-1)*(np.where(rgb<=.25,((16*rgb-12)*rgb+4)*rgb,np.sqrt(rgb))-rgb));o=rgb*(1-al)+sl*al
    return Image.fromarray(np.dstack([np.clip(o*255,0,255).astype(np.uint8),np.asarray(a)[...,3]]),'RGBA')
for sp,arm in (('Mocchi','hammer-L'),('Tiger','sword-L'),('Suezo','staff-L')):
    a=Image.open(S+f'arm/{sp}-{arm}.png').convert('RGBA');b=Image.new('RGBA',a.size);b.paste(Image.open(S+f'arm/{sp}-none-x.png').convert('RGBA'),(138,276))
    for im,n in ((a,'on'),(b,'off')): out(tint(im).resize((820,820),Image.LANCZOS),f'{sp.lower()}-{n}')
R='/home/user/monhero/monster-hero/images/story-bg/'
for n in ('drum','bell','sails','flw-l','flw-r'): out(Image.open(S+f'cut/{n}.png'),n,88)
out(Image.open(S+'cut/hill-back.png').convert('RGB'),'hill',80);out(Image.open(S+'cut/bell-back.png').convert('RGB'),'tower',80)
