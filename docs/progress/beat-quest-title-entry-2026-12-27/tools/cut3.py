import cv2,numpy as np
from cut import *
w=load('bq_windmill_hill.webp');m=lambda p:[(280+(x-1250)/1.25,320+y/1.25) for x,y in p]
sa=np.zeros((1254,1254),np.uint8);sa[336:746,286:694]=cv2.imread(O+'sails.png',-1)[:,:,3];hole=cv2.dilate((sa>0).astype(np.uint8)*255,np.ones((9,9),np.uint8))
def poly(p,s=4):
    b=np.zeros((1254*s,1254*s),np.uint8);cv2.fillPoly(b,[np.array([(x*s,y*s) for x,y in m(p)],np.int32)],255);return cv2.resize(b,(1254,1254),interpolation=cv2.INTER_AREA)
arc=[(1711,436),(1690,446),(1627,455),(1570,458),(1516,459),(1460,458),(1407,455),(1342,446),(1321,436)]
roof=poly([(1516,160),(1553,200),(1602,257),(1673,372)]+arc+[(1359,372),(1430,257),(1479,200)]);wall=poly([(1407,452),(1627,452),(1642,460),(1655,549),(1374,549),(1392,460)])
r=np.s_[280:820,220:760]
bgm=cv2.bitwise_or(hole,cv2.dilate(cv2.bitwise_or(roof,wall),np.ones((13,13),np.uint8)))
# 奥(空と山): 塔ごと消してから埋める。横1行ずつ左右の色でつなぎ、山のなめらかさを出す
bg=w.copy();bg[r]=cv2.inpaint(w[r],bgm[r],5,cv2.INPAINT_TELEA);b2=w.copy().astype(float)
for y in range(280,820):
    xs=np.where(bgm[y]>0)[0]; i=0
    while i<len(xs):
        j=i
        while j+1<len(xs) and xs[j+1]==xs[j]+1:j+=1
        x0,x1=xs[i],xs[j];L=np.median(w[max(0,y-1):y+2,x0-9:x0-1].reshape(-1,3),0);R2=np.median(w[max(0,y-1):y+2,x1+2:x1+10].reshape(-1,3),0);f=np.linspace(0,1,x1-x0+1)[:,None];b2[y,x0:x1+1]=L*(1-f)+R2*f;i=j+1
mix=cv2.addWeighted(bg,.35,cv2.GaussianBlur(b2.astype(np.uint8),(1,13),0),.65,0);out=np.where(bgm[...,None]>0,mix,w).astype(float)
# 屋根と壁: 同じ段の瓦を、横にずらして写す
def rowcopy(mask):
    src=w.copy();ok=(hole==0)&(cv2.erode(mask,np.ones((1,13),np.uint8))>250);todo=(mask>0)&(hole>0)
    for y in range(280,820):
        good=np.where(ok[y])[0]
        if len(good)<8: continue
        xs=np.where(todo[y])[0];i=0
        while i<len(xs):
            j=i
            while j+1<len(xs) and xs[j+1]==xs[j]+1:j+=1
            n=xs[j]-xs[i]+1;best=None
            k=0
            while k<len(good):
                q=k
                while q+1<len(good) and good[q+1]==good[q]+1:q+=1
                run=(good[k],good[q]);d=0 if best is None else best[1]-best[0]
                if run[1]-run[0]>d:best=run
                k=q+1
            a,b=best;L=b-a+1;c=(xs[i]+xs[j])//2
            for x in range(xs[i],xs[j]+1):
                t=(x-xs[i])%(2*L-2) if L>1 else 0;src[y,x]=w[y,a+(t if t<L else 2*L-2-t)]
            i=j+1
    return src
# 段が欠ける所は上下から
R_=rowcopy(roof);miss=((roof>0)&(hole>0)&(np.abs(R_.astype(int)-w).sum(2)==0)).astype(np.uint8)*255;R_=cv2.inpaint(R_,miss,3,cv2.INPAINT_TELEA);W_=rowcopy(wall)
for a,src in ((wall,W_),(roof,R_)):
    al=(a/255.)[...,None];out=out*(1-al)+src*al
keep=(hole==0)&(bgm==0);solid=(hole==0)
final=np.where(solid[...,None],w,out).astype(np.uint8);cv2.imwrite(O+'hill-back.png',final)
