import cv2,numpy as np,sys
R='/home/user/monhero/monster-hero/images/story-bg/';O='/tmp/claude-0/s/997896748307/scratchpad/cut/'
def load(n): return cv2.imread(R+n)
def grab(im,poly,band=9,it=4,sure=None,no=None):
    h,w=im.shape[:2];m=np.zeros((h,w),np.uint8);
    for p in poly: cv2.fillPoly(m,[np.array(p,np.int32)],255)
    k=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*n+1,2*n+1))
    g=np.full((h,w),cv2.GC_BGD,np.uint8);g[cv2.dilate(m,k(band))>0]=cv2.GC_PR_BGD;g[m>0]=cv2.GC_PR_FGD;g[cv2.erode(m,k(band))>0]=cv2.GC_FGD
    if sure is not None: g[sure>0]=cv2.GC_FGD
    if no is not None: g[no>0]=cv2.GC_BGD
    x,y,ww,hh=cv2.boundingRect(cv2.dilate(m,k(band+30)));s=np.s_[y:y+hh,x:x+ww]
    gg=g[s].copy();cv2.grabCut(im[s].copy(),gg,None,np.zeros((1,65)),np.zeros((1,65)),it,cv2.GC_INIT_WITH_MASK)
    a=np.zeros((h,w),np.uint8);a[s]=np.where((gg==1)|(gg==3),255,0)
    n,l,st,_=cv2.connectedComponentsWithStats(a)
    for i in range(1,n):
        if st[i,4]<120:a[l==i]=0
    return cv2.GaussianBlur(cv2.erode(a,k(1)),(3,3),0)
def save(n,im,a,box): x0,y0,x1,y1=box;cv2.imwrite(O+n+'.png',np.dstack([im,a])[y0:y1,x0:x1])
if __name__=='__main__':
    v=load('bq_village_festival.webp')
    c=lambda pts:[(300+x/2,480+y/2) for x,y in pts]
    head=[(300+(345+int(228*np.cos(t)))/2,480+(345+int(276*np.sin(t)))/2) for t in np.linspace(0,6.28,48)]
    drum=[head,c([(300,70),(460,62),(560,75),(650,130),(715,215),(738,320),(728,430),(690,520),(620,580),(420,620),(345,345)]),
      c([(170,540),(255,590),(200,795),(200,860),(55,860),(62,795),(95,790)]),c([(520,560),(600,480),(625,520),(695,790),(700,865),(570,865),(570,800),(600,795)]),c([(620,560),(705,500),(780,760),(790,825),(705,830),(660,740)]),c([(215,620),(660,610),(670,660),(210,672)]),c([(180,725),(710,712),(716,755),(180,778)]),c([(262,670),(345,670),(330,815),(222,815),(230,765),(255,760)])]
    a=grab(v,drum,7);save('drum',v,a,(322,500,706,926))
    fl=grab(v,[[(0,1080),(20,1070),(50,1085),(75,1120),(90,1145),(120,1150),(125,1165),(150,1180),(150,1200),(178,1230),(178,1254),(0,1254)]],16);save('flw-l',v,fl,(0,1050,200,1254))
    fr=grab(v,[[(1254,1080),(1235,1075),(1205,1090),(1180,1120),(1140,1150),(1130,1180),(1100,1200),(1080,1235),(1080,1254),(1254,1254)]],16);save('flw-r',v,fr,(1054,1050,1254,1254))
    b=load('bq0_bell_tower.jpg');d=lambda pts:[(350+x/2,250+y/2) for x,y in pts]
    bell=[d([(415,285),(440,295),(452,320),(445,340),(490,365),(505,400),(515,480),(545,515),(552,550),(530,575),(440,585),(435,605),(415,614),(395,605),(390,585),(300,575),(272,550),(278,515),(315,480),(328,400),(345,360),(390,340),(378,320),(385,295)])]
    ab=grab(b,bell,5);save('bell',b,ab,(470,380,640,566))
    w=load('bq_windmill_hill.webp');cv2.imwrite(O+'mill.png',w[320:760,280:720])
    fb=[]
    for n,(x0,y0,x1,y1),pl in [('pot-l',(56,650,270,797),[(56,797),(56,740),(70,720),(85,705),(100,706),(120,712),(135,715),(155,742),(170,735),(195,742),(225,760),(262,775),(255,797)]),('pot-r',(830,650,1023,797),[(836,775),(860,756),(885,750),(905,735),(935,735),(950,722),(985,712),(1010,715),(1023,730),(1023,797),(836,797)])]:
        balls=[(int(50+x/3),int(650+y/3),9) for x,y in [(281,122),(328,92),(411,161),(361,188),(446,227),(493,223),(516,291)]] if n=='pot-l' else [(int(830+x/2.38),int(650+y/2.38),9) for x,y in [(73,184),(138,172),(133,219),(200,146),(230,104),(285,109)]]
        polys=[pl]+[[(cx+9*np.cos(t),cy+9*np.sin(t)) for t in np.linspace(0,6.28,20)] for cx,cy,_ in balls]
        save(n,b,grab(b,polys,8),(x0,y0,x1,y1))
