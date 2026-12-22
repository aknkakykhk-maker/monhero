# 光の筋を、描き出した絵に足す(左上から)。beam.py <c.png> <out.png>
import sys,cv2,numpy as np
c=cv2.imread(sys.argv[1],-1)[...,:3].astype(np.float32)/65535; H,W=c.shape[:2]; yy,xx=np.mgrid[0:H,0:W].astype(np.float32)/W; rg=np.random.default_rng(4); a=np.deg2rad(62); u=(xx)*np.sin(a)-(yy)*np.cos(a); v=xx*np.cos(a)+yy*np.sin(a); b=np.zeros((H,W),np.float32)
for c0,w,k in ((.10,.035,.8),(.23,.055,1),(.37,.028,.7),(.50,.06,.85),(.68,.035,.5)): d=np.abs(u-c0)/(w*(.7+.7*v)); b+=k*np.clip(1-d,0,1)**1.2
b*=np.clip(1.15-v*.95,0,1)*np.clip(v*4+.3,0,1); b=cv2.GaussianBlur(b,(0,0),W*.004)[...,None]; dk=1-.13*np.clip(1-b*1.5,0,1)*np.clip(yy*1.4-.2,0,1)[...,None]; col=np.array([.62,.90,1.0],np.float32); o=1-(1-np.clip(c*dk,0,1))*(1-b*col*.30); cv2.imwrite(sys.argv[2],(np.clip(o,0,1)*65535).astype(np.uint16))
