import numpy as np, cv2, sys
D='./'
R=lambda n:cv2.imread(D+n,cv2.IMREAD_UNCHANGED).astype(np.float32)/65535
b=R('beauty.png'); n=R('nrm.png')[...,:3]; i=R('ids.png')[...,:3]; H=b.shape[0]; k=H/1024
a=b[...,3]; c=b[...,:3]
def grad(x):
    x=cv2.GaussianBlur(x,(0,0),.8*k); return sum(np.hypot(cv2.Sobel(x[...,j],cv2.CV_32F,1,0),cv2.Sobel(x[...,j],cv2.CV_32F,0,1)) for j in range(3))
ln=np.clip(grad(i)*1.1-.25,0,1); ln2=np.clip(grad(n)*.9-.35,0,1)*.55
ink=np.clip(cv2.GaussianBlur(np.maximum(ln,ln2),(0,0),.7*k),0,1)*np.clip(a,0,1)
# 絵らしく: 面をならし、明暗と彩度を上げる
s=(np.clip(c,0,1)*255).astype(np.uint8); s=cv2.bilateralFilter(s,0,16,4*k).astype(np.float32)/255
hsv=cv2.cvtColor(s,cv2.COLOR_BGR2HSV); hsv[...,1]=np.clip(hsv[...,1]*1.06,0,1); s=cv2.cvtColor(hsv,cv2.COLOR_HSV2BGR)
s=np.clip(s,0,1)**.86; s=s*s*(3-2*s)*.45+s*.55
det=s-cv2.GaussianBlur(s,(0,0),2*k); s=np.clip(s+det*.7,0,1)
col=np.array([.13,.04,.09],np.float32); s=s*(1-ink[...,None]*.62)+col*ink[...,None]*.62
glow=np.clip(c-.92,0,1)*a[...,None]; g=sum(cv2.GaussianBlur(glow,(0,0),r*k)*w for r,w in((4,.9),(12,.9),(30,.7)))
# 外の線
o=np.clip(cv2.GaussianBlur(cv2.dilate(a,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(5*k)|1,int(5*k)|1))),(0,0),.8*k),0,1)
rgb=s*a[...,None]+col*(o*(1-a))[...,None]; al=a+o*(1-a)
rgb=1-(1-np.clip(rgb,0,1))*(1-np.clip(g*.55,0,1)); al=np.maximum(al,np.clip(g.max(-1)*.55,0,1))
out=np.dstack([np.clip(rgb/np.maximum(al,1e-3)[...,None],0,1),al]); out=(out*255+.5).astype(np.uint8); cv2.imwrite(D+'sword.png',out)
bg=np.full((H,H,3),(52,32,28),np.float32); p=out.astype(np.float32); m=p[...,3:]/255; cv2.imwrite(D+'prev.png',p[...,:3]*m+bg*(1-m))
