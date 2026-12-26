"""きゅうこ(ふだんの服)「おこ」の、袖と袖口の穴・フリルの欠けをうめる(助手部ナカヨシ・2026-12-26・見本)。
  python3 tools/assistant/kiki-twintail-hair/kyuko_angry.py 出力.png
"""
import os, sys
from hair_brush import *
from PIL import Image
from scipy import ndimage as nd
SRC=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..')+'/monster-hero/images/assistant/fullbody/kyuko__angry.webp'
def lum(c):return c@np.array([.3,.59,.11])*255
def patch(s,poly,lo,hi,grow=2.2,cut=150,enc=True):
    """多角形の中の穴を、まわりの布の色(明るさ lo〜hi)だけでうめる。濃い線の画素は残す"""
    P=s.poly(poly)>.5;L=lum(s.c);hole=P&(s.a<.97)
    if enc:                                                # 線で囲まれた穴だけ(外の透明へは出ない)
        l,n=nd.label(s.a<.5,np.ones((3,3)));out=nd.binary_dilation(l==l[0,0],iterations=2);hole&=~out
    near=cv2.distanceTransform((~hole).astype(np.uint8),cv2.DIST_L2,5)<=grow
    odd=P&near&(L>cut)|hole                               # 穴のふちの、にじんだ画素もいっしょに
    ys,xs=np.where(odd);b=np.s_[ys.min()-40:ys.max()+41,xs.min()-40:xs.max()+41]
    c=s.c[b];o=odd[b];src=(~o)&(s.a[b]>.99)&(L[b]>lo)&(L[b]<hi)&(np.ptp(c,axis=-1)<.13)
    acc=np.zeros_like(c);w=np.zeros(o.shape)
    for g in(1.5,3,6,12):
        d=G(src*1.,g);q=10.**(-g*.45);w+=q*d
        for i in range(3):acc[...,i]+=q*G(c[...,i]*src,g)
    f=acc/np.maximum(w,1e-12)[...,None];f=np.dstack([G(f[...,i],1.) for i in range(3)])
    m=np.clip(G(o*1.,.6)*1.5,0,1)*(o|(L[b]>cut));m=np.where(o,np.maximum(m,.0+o),m)[...,None]
    s.c[b]=c*(1-m)+f*m;s.a[b]=np.maximum(s.a[b],o*1.);s.touch[b]=np.maximum(s.touch[b],(m[...,0]>0));s.manual=np.ones_like(s.a)
def pen(s,pts,w=1.5,col=(74,52,58),op=.9,ends=3):
    """線を引き直す"""
    u,xy,d,_=spline(pts);x0,y0,x1,y1=s.box(xy,4);g=grid(x0,y0,x1,y1);dist,i=cKDTree(xy).query(g.reshape(-1,2));dist=dist.reshape(g.shape[:2]);i=i.reshape(dist.shape)
    a=down(((dist<=w/2)*ss(u[i],0,ends)*ss(u[-1]-u[i],0,ends)*op).astype(float))[...,0];b=np.s_[y0:y1,x0:x1]
    A=s.a[b];na=a+A*(1-a);s.c[b]=np.where(na[...,None]>1e-4,(np.array(col)/255*a[...,None]+s.c[b]*(A*(1-a))[...,None])/np.maximum(na,1e-4)[...,None],s.c[b]);s.a[b]=na;s.touch[b]=np.maximum(s.touch[b],a>0)
def make():
    s=Art(Image.open(SRC))
    # 右の袖と袖口
    patch(s,[(640,921),(646,913),(660,905),(671,901),(677,899),(684,897.5),(694,901),(694,912),(668,920),(648,922)],222,256)
    patch(s,[(662,962),(671,962.5),(680,967.5),(690,976),(690,984),(680,990),(664,986)],222,256)
    pen(s,[(636,917.5),(645,911.5),(656,906.5),(666,902.5),(675,899.3)],1.7,(84,62,68),.9,5)
    pen(s,[(664,960.3),(670,961.3),(677,965),(684,970.3),(690,976),(696,982.5)],1.5,(92,72,78),.95,5)
    # 腰の左
    patch(s,[(245.5,886),(245.5,919),(241,925),(226,950),(222.5,947),(231,927),(239.5,909),(241.5,895)],215,256,grow=2.5,enc=False)
    pen(s,[(222,947),(226.5,934),(233,920),(238.5,908),(242,896),(244.6,884)],1.5,(84,62,68),.85,6)
    # 右肩のフリルのうら(左の肩と同じ影の色)
    patch(s,[(684,622),(697,620),(709.5,619),(709.8,634),(707,642),(703,649),(697,655.5),(691,659.5),(686,650),(684,636)],150,222,cut=120,enc=False)
    pen(s,[(710,618),(710.4,626),(709.8,634),(707.4,641.5),(703.6,648.5),(698,655),(691,661)],1.6,(74,50,58),.95,3)
    pen(s,[(697.5,624),(702,626.8),(708.5,628.5)],1.1,(120,98,108),.8,4)
    pen(s,[(689,631),(694,638),(697.5,647),(698.5,653)],1.0,(140,118,128),.6,9)
    # 縁のすぐ内側の小さい穴
    patch(s,[(700,676),(712,686),(724,699),(738,713),(752,728),(764,743),(758,747),(740,728),(722,708),(706,692),(699,682)],215,256,grow=1.6)
    patch(s,[(206,586),(208,579.5),(213,577.8),(220,579),(224,586)],215,256,grow=1.5)
    pen(s,[(200,585),(206,581.6),(213,579),(220,578.6),(226,577)],1.4,(84,62,68),.85,4)
    patch(s,[(107,722),(110,715),(117,710),(118,716),(111,724)],215,256,grow=1.5);patch(s,[(132,612),(138,612),(139,617),(133,617)],215,256,grow=1.2)
    patch(s,[(147,663),(156,661),(154,668),(149,672)],215,256,grow=1.2);patch(s,[(133,689),(139,689),(139,695),(134,695)],215,256,grow=1.2)
    return s
if __name__=='__main__':make().image().save(sys.argv[1])
