import cv2,numpy as np
from cut import *
v=load('bq_village_festival.webp');hsv=cv2.cvtColor(v,cv2.COLOR_BGR2HSV)
for n,box in (('flw-l',(0,1050,200,1254)),('flw-r',(1054,1050,1254,1254))):
    x0,y0,x1,y1=box;im=v[y0:y1,x0:x1];h=hsv[y0:y1,x0:x1].astype(int);old=cv2.imread(O+n+'.png',-1)[:,:,3]
    H,Sx,V=h[...,0],h[...,1],h[...,2]
    green=(H>28)&(H<95)&(Sx>85);petal=((Sx>120)&(V>150)&((H<30)|(H>150)))|((V>205)&(Sx<75));dark=(V<75)
    fg=((green|petal|dark)&(old>30)).astype(np.uint8)*255
    fg=cv2.morphologyEx(fg,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8));nn,l,st,_=cv2.connectedComponentsWithStats(fg);k=1+st[1:,4].argmax();fg=(l==k).astype(np.uint8)*255
    # 中の穴は埋める
    inv=255-fg;nn,l,st,_=cv2.connectedComponentsWithStats(inv)
    for i in range(1,nn):
        if st[i,4]<160:fg[l==i]=255
    fg=cv2.GaussianBlur(cv2.morphologyEx(fg,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)),(3,3),0);cv2.imwrite(O+n+'.png',np.dstack([im,fg]))
w=load('bq_windmill_hill.webp');m=lambda p:[(280+(x-1250)/1.25,320+y/1.25) for x,y in p]
P=[m(p) for p in ([(1270,92),(1333,28),(1499,234),(1457,268)],[(1697,23),(1759,82),(1578,265),(1537,231)],[(1275,462),(1337,523),(1499,338),(1455,302)],[(1577,302),(1759,464),(1700,524),(1534,337)],[(1462,244),(1474,233),(1572,322),(1560,333)],[(1558,233),(1570,245),(1474,332),(1462,320)])]
SS=4;big=np.zeros((1254*SS//1,1254*SS),np.uint8)
for p in P: cv2.fillPoly(big,[np.array([(x*SS,y*SS) for x,y in p],np.int32)],255)
a=cv2.resize(big,(1254,1254),interpolation=cv2.INTER_AREA);save('sails',w,a,(286,336,694,746))
hole=cv2.dilate((a>0).astype(np.uint8)*255,np.ones((9,9),np.uint8));b=w.copy()
r=np.s_[280:800,240:740];b[r]=cv2.inpaint(w[r],hole[r],7,cv2.INPAINT_TELEA);cv2.imwrite(O+'hill-back.png',b)
# 鐘の奥: 左右の空の色でつなぐ
t=load('bq0_bell_tower.jpg');al=np.zeros(t.shape[:2],np.uint8);al[380:566,470:640]=cv2.imread(O+'bell.png',-1)[:,:,3];h=cv2.dilate((al>8).astype(np.uint8),np.ones((9,9),np.uint8));o=t.copy().astype(float)
for y in range(395,575):
    xs=np.where(h[y]>0)[0]
    if len(xs)==0: continue
    x0,x1=xs[0],xs[-1];L=np.median(t[y-1:y+2,x0-6:x0-1].reshape(-1,3),0);Rr=np.median(t[y-1:y+2,x1+2:x1+7].reshape(-1,3),0)
    for x in range(x0,x1+1):
        if h[y,x]: f=(x-x0)/max(1,x1-x0);o[y,x]=L*(1-f)+Rr*f
o=o.astype(np.uint8);q=np.s_[395:575,470:640];sm=cv2.GaussianBlur(o[q],(9,9),0);mm=cv2.GaussianBlur(h[q].astype(np.float32),(5,5),0)[...,None]*h[q][...,None];o[q]=(sm*mm+o[q]*(1-mm)).astype(np.uint8);cv2.imwrite(O+'bell-back.png',o)
