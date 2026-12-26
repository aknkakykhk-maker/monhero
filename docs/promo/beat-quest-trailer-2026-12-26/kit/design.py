"""Photographic framing, key art & trailer titles. No synthesized gameplay."""
import json,os
from pathlib import Path
from functools import lru_cache
import numpy as np
import cv2
from PIL import Image,ImageDraw,ImageFont,ImageOps,ImageFilter

art=Path(os.environ['SITE'])/'monster-hero/images'
soon=os.environ.get('SOON','1')!='0'
soon_text=os.environ.get('SOON_TEXT') or '近日公開'      # 公開日が決まったら、日付を入れて書き出す(kit/soon.py)
navy='#0c1536'
gold='#ffdb70'
white='#fffff6'
def rgb(im):
    return cv2.cvtColor(np.asarray(im.convert('RGB')),cv2.COLOR_RGB2BGR)
@lru_cache(maxsize=30)
def pic(name):
    return Image.open(art/name).convert('RGBA')
def sprite(base,name,x,y,w,h):
    obj=pic(name)
    r=min(w/obj.width,h/obj.height)
    obj=obj.resize((round(obj.width*r),round(obj.height*r)),Image.Resampling.LANCZOS)
    base.paste(obj,(round(x-obj.width/2),round(y-obj.height/2)),obj)
def text(base,s,x,y,size,color=white,limit=None,stroke=0,serif=False,slant=0):
    face=os.getenv('MINCHO' if serif else 'GOTHIC','/usr/share/fonts/opentype/noto/Noto'+('Serif' if serif else 'Sans')+'CJK-Bold.ttc')
    f=ImageFont.truetype(face,size)
    l,t,r,b=f.getbbox(s)
    bdr=stroke+5
    a=Image.new('RGBA',(r-l+2*bdr,b-t+2*bdr))
    ImageDraw.Draw(a).text((bdr-l,bdr-t),s,font=f,fill=color,stroke_width=stroke,stroke_fill=navy)
    if slant:
        a=a.transform((int(a.width+a.height*slant),a.height),Image.Transform.AFFINE,
                      (1,slant,-slant*a.height,0,1,0),resample=Image.Resampling.BICUBIC)
    if limit and a.width>limit:
        a=a.resize((limit,round(a.height*limit/a.width)),Image.Resampling.LANCZOS)
    base.paste(a,(round(x-a.width/2),round(y-a.height/2)),a)
def crop(a,w,h,z=1,x=.5,y=.5):
    H,W=a.shape[:2]
    r=max(w/W,h/H)*z
    m=np.array([[r,0,np.clip(w*.5-W*r*x,w-W*r,0)],[0,r,np.clip(h*.5-H*r*y,h-H*r,0)]],np.float32)
    return cv2.warpAffine(a,m,(w,h),borderMode=cv2.BORDER_REPLICATE)
def gradient(im,colors):
    h=im.height
    shade=Image.new('RGBA',(1,h))
    for (u,a),(v,b) in zip(colors,colors[1:]):
        for i in range(round(h*u),round(h*v)):
            shade.putpixel((0,i),(6,13,43,round(a+(b-a)*(i/h-u)/(v-u))))
    im.paste(shade.resize(im.size),(0,0),shade.resize(im.size))
def poster(vertical):
    original=art.parents[1]/'tools/art-sources/beat-quest-trial/received'
    p=Image.open(original/('beat-quest-trial-notice-'+('square' if vertical else 'wide_v2')+'.png')).convert('RGB')
    if vertical:
        bg=ImageOps.fit(pic('story-bg/bq_op_02_windmill.jpg'),(1080,1920)).convert('RGB')
        gradient(bg,[(0,80),(.4,0),(.67,100),(.9,226),(1,240)])
        text(p,'モンスターヒーロー',512,953,43,gold,810,0,True)
        p=p.resize((1080,1080),Image.Resampling.LANCZOS)
        m=Image.new('L',p.size,255)
        for i in range(16):
            for y in (i,1079-i):ImageDraw.Draw(m).line((0,y,1080,y),round(i*255/16))
        sky=p.crop((0,0,1080,12)).resize((1080,285)).filter(ImageFilter.GaussianBlur(22))
        bg.paste(sky,(0,0))
        bg.paste(p,(0,285),m)
        text(bg,'ビートクエスト',540,1496,94,white,936,6,True)
        text(bg,'体験版',540,1650,122,gold,820,6,True)
        if soon:text(bg,soon_text,540,1786,58,white,850,4)
    else:
        bg=Image.new('RGB',(1920,1080),navy)
        text(p,'モンスターヒーロー',259,734,22,gold,361,0,True)
        bg.paste(p.resize((1920,960),Image.Resampling.LANCZOS),(0,0))
        ImageDraw.Draw(bg).line((0,960,1920,960),fill=gold,width=4)
        text(bg,'ビートクエスト　体験版'+('　｜　近日公開' if soon else ''),960,1016,58,gold,1780,0,True)
    return rgb(bg)
logo='ui/beat-quest-logo.webp'
mon=['monsters/mocchi.png','monsters/tiger.PNG','monsters/suezo.png']
fields=['bq_op_01_field.jpg','bq_op_02_windmill.jpg','bq_op_03_cave.jpg','bq_op_04_rock.jpg','bq_op_05_night.jpg','bq0_bell_tower.jpg','bq_castle_hall.jpg','bq0_town_morning.jpg','bq_town_shop.jpg']
def field(k,size):
    return ImageOps.fit(pic('story-bg/'+fields[k]),size,centering=(.5,.26)).convert('RGB')
def party(im,x,y,w):
    for j,dx,dy,z in [(1,-.31,0,.42),(2,.31,-.025,.42),(0,0,.02,.38)]:
        sprite(im,mon[j],x+dx*w,y+dy*w,z*w,z*w)
def rule(im,x,y,w):
    d=ImageDraw.Draw(im)
    d.line((x-w//2,y,x+w//2,y),fill=gold,width=3)
    for t in (x-w//2,x+w//2):
        d.polygon([(t-10,y),(t,y-10),(t+10,y),(t,y+10)],gold)

def stage(c):
    im=field(c.get('field',1),(1920,1080))
    gradient(im,[(0,90),(.35,5),(.56,30),(.84,218),(1,250)])
    x=561
    sprite(im,logo,x,172,762,243)
    j=c.get('who')
    if j is None:party(im,x,517,1050)
    else:sprite(im,mon[j],x,515,550,550)
    rule(im,x,803,785)
    text(im,c['title'],x,915,106,white,1010,7,True,.09)
    return rgb(im)
def rhythm(c):
    im=field(c['field'],(1080,1920))
    gradient(im,[(0,90),(.15,30),(.34,135),(.67,200),(.84,100),(1,235)])
    sprite(im,logo,540,140,609,194)
    j=c['who']
    sprite(im,mon[j],541,419,410,410)
    text(im,c['title'],540,1416,116,gold,986,9,False,.13)
    rule(im,540,1545,863)
    text(im,'♪  '+c['song'],540,1642,66,white,1000,4,True)
    return rgb(im)
def label(c,h):
    a=Image.new('RGBA',(1080,h))
    shade=Image.new('RGBA',(1,h))
    for i in range(h):
        shade.putpixel((0,i),(4,10,34,int(218*(1-abs(i/h-.57)*1.75)**1.4)))
    a.paste(shade.resize(a.size))
    text(a,c['caption'],540,h*.55,c.get('size',100),gold if c.get('gold') else white,992,7,False,.12)
    return cv2.cvtColor(np.asarray(a),cv2.COLOR_RGBA2BGRA)
def overlay(a,img,x,y,amount=1):
    h,w=img.shape[:2]
    x0,y0=max(0,x),max(0,y)
    x1,y1=min(a.shape[1],x+w),min(a.shape[0],y+h)
    if x0>=x1 or y0>=y1:return
    front=img[y0-y:y1-y,x0-x:x1-x]
    dst=a[y0:y1,x0:x1]
    m=front[:,:,3:4].astype(np.float32)*(amount/255.)
    dst[:]=(1-m)*dst+m*front[:,:,:3]
def calm_gain(c):
    """続けて光る技の場面で、1秒3回を超える明滅にならないように、画面の場所ごとに、突き出た明るさだけを抑える倍率"""
    folder=Path(os.environ['OUT'])/c['src']
    lum=[]
    for i in range(c['n']):
        a=cv2.imread(str(folder/('f%05d.jpg'%(c['in']+i))),cv2.IMREAD_REDUCED_COLOR_8)
        a=(cv2.cvtColor(a,cv2.COLOR_BGR2GRAY)/255.)**2.2
        lum.append(cv2.resize(a.astype(np.float32),(7,12),interpolation=cv2.INTER_AREA))
    y=np.array([cv2.GaussianBlur(v,(0,0),.8) for v in lum])
    k=19
    pad=np.pad(y,((k,k),(0,0),(0,0)),mode='edge')
    base=np.array([np.percentile(pad[i:i+2*k+1],c['calm'],axis=0) for i in range(len(y))])
    base=np.pad(base,((6,6),(0,0),(0,0)),mode='edge')
    base=np.array([base[i:i+13].mean(0) for i in range(len(y))])
    return np.clip((base*1.1+.015)/np.maximum(y,1e-4),.22,1)**(1/2.2)
LINK=15                        # 技の場面が出る何コマ前から、光が走り始めるか
def tech_start(src):
    """演奏の後、技の場面が出るコマ"""
    song=json.loads((Path(os.environ['OUT'])/src).with_suffix('.song.json').read_text())
    return next(i for i,x in enumerate(song) if x[2])
def spark_map(h,w,cx,cy,r):
    y,x=np.mgrid[0:h,0:w].astype(np.float32)
    return np.hypot(x-cx,y-cy)/r
def link(c,a,frame,start,held):
    """演奏の線から光が相手(防御は味方)へ走り、そこから技の場面が開く。長さは変えない"""
    t=frame-start
    if t<-LINK or t>=10:return a
    h,w=a.shape[:2]
    guard='play3' in c['src']
    x0,y0=.5*w,.795*h
    x1,y1=(.93*w,.70*h) if guard else (.095*w,.70*h)
    tint=np.array([255,235,170] if guard else [170,228,255],np.float32)
    dst=(held if t>=-7 else a).astype(np.float32)
    if t<0:
        u=(t+LINK+1)/LINK
        lay=np.zeros((h//2,w//2,3),np.uint8)
        def at(q):
            q=np.clip(q,0,1)
            return x0+(x1-x0)*q,y0+(y1-y0)*q-np.sin(np.pi*q)*.16*h
        head=min(1,(u/.72)**1.5)
        n=26
        for i in range(n):
            p,q=at(head-.50*(i+1)/n),at(head-.50*i/n)
            if head-.50*i/n<=0:break
            k=(1-i/n)**1.3
            cv2.line(lay,(int(p[0]/2),int(p[1]/2)),(int(q[0]/2),int(q[1]/2)),tuple(float(v*k) for v in tint),max(1,int(h*.030*k)),cv2.LINE_AA)
        glow=cv2.GaussianBlur(lay,(0,0),h*.012)
        light=cv2.resize(cv2.add(lay,cv2.multiply(glow,1.6)),(w,h)).astype(np.float32)
        gx,gy=at(head)
        light+=np.exp(-spark_map(h,w,gx,gy,h*.05)**2)[...,None]*255
        if u>.72:
            v=(u-.72)/.28
            light+=np.exp(-spark_map(h,w,x1,y1,h*(.10+.22*v))**2)[...,None]*tint*(.6+.9*v)
        dst+=(255-dst)*np.clip(light/255,0,1)
        return dst.astype(np.uint8)
    g=(t+1)/10
    d=spark_map(h,w,x1,y1,1)
    rad=h*.12+w*1.08*g**1.6
    m=np.clip((rad-d)/7,0,1)[...,None]
    dst=dst*(1-m)+a*m
    rim=np.exp(-((d-rad)/(8+26*g))**2)[...,None]*tint
    dst+=(255-dst)*np.clip(rim/255,0,1)
    return dst.astype(np.uint8)
def source_frame(c,i):
    """編集の i コマ目に使う、撮った絵の番号。last があれば、そこで止める"""
    return min(c['in']+i,c.get('last',10**6))
def dusk(dst,u):
    """曲を下げるのに合わせて、画面を静かに暗く溶かす。u=0→1"""
    u=float(np.clip(u,0,1));u=u*u*(3-2*u)
    if u<=0:return dst
    h,w=dst.shape[:2]
    small=cv2.resize(dst,(w//4,h//4),interpolation=cv2.INTER_AREA)
    soft=cv2.resize(cv2.GaussianBlur(small,(0,0),.3+4*u),(w,h),interpolation=cv2.INTER_LINEAR)
    k=min(1,2*u)
    return ((dst*(1-k)+soft*k)*(1-.95*u)).astype(np.uint8)
class Layout:
    def __init__(self,c,v):
        self.c=c
        self.v=v=='v'
        self.gain=calm_gain(c) if c.get('calm') else None
        if c['src'].startswith('t/'):
            self.tech=tech_start(c['src'])
            self.held=cv2.imread(str(Path(os.environ['OUT'])/c['src']/('f%05d.jpg'%(self.tech-7))))
        self.play=c['src'].startswith('t/')
        self.end=c['src']=='poster'
        self.story=c["src"].startswith("s/")
        self.wide_action=not self.v and c["src"].startswith(("g/","p/"))
        if self.wide_action:
            from wings import light,boards
            self.board=boards(c)
            self.light=light
            return
        if self.story:self.board=story(c,self.v)
        elif self.end:self.board=poster(self.v)
        elif self.play and self.v:self.board=rhythm(c)
        elif not self.play and not self.v:self.board=stage(c)
        self.title=label(c,300) if c.get('caption') and self.v else None
    def render(self,a,i):
        dst=self.picture(a,i)
        if self.c.get('dusk'):
            at,n=self.c['dusk']
            dst=dusk(dst,(i-at)/n)
        if i<self.c.get('dawn',0):
            u=(i+1)/self.c['dawn']
            dst=(dst*(u*u*(3-2*u))).astype(np.uint8)
        return dst
    def picture(self,a,i):
        c=self.c
        n=c['n']
        t=i/max(1,n-1)
        if self.gain is not None and self.gain[i].min()<.995:
            g=cv2.resize(self.gain[i].astype(np.float32),(a.shape[1],a.shape[0]),interpolation=cv2.INTER_CUBIC)
            a=(a*np.clip(g,.2,1)[...,None]).astype(np.uint8)
        # The final line of dialogue holds for a beat. Push in until the cut to the burst.
        frame=c["in"]+i
        if c["src"]=="g/gattai-t01" and 666<=frame<775:
            a=crop(a,1080,1920,1+.041*(frame-666)/109,.5,.53)
        if self.wide_action:return self.light(self.board,a)
        if self.end:
            h,w=self.board.shape[:2]
            return crop(self.board,w,h,1+(.042 if self.v else .022)*(1-t))
        if self.story:
            dst=self.board.copy()
            region=a[57:1183]
            zoom=1.005+.065*t
            if self.v:
                dst[321:1541]=crop(region,1080,1220,zoom)
                dst[316:321]=dst[1541:1546]=(112,219,255)
            else:
                dst[:,960:]=crop(region,960,1080,zoom)
                dst[:,955:960]=(112,219,255)
            return dst
        if self.play:
            if not self.v:return a
            a=link(c,a,frame,self.tech,self.held)
            dst=crop(self.board,1080,1920,1+.036*t)
            dst[628:1236]=cv2.resize(a,(1080,608),interpolation=cv2.INTER_AREA)
            dst[623:628]=dst[1236:1241]=(112,219,255)
            return dst
        z0,z1=c.get('zoom',[1,1])
        z=z0+(z1-z0)*t
        x,y=c.get('pos',[.5,.5])
        if self.v:
            dst=a if z==1 else crop(a,1080,1920,z,x,y)
            if self.title is not None:
                if dst is a:dst=a.copy()
                u=min(1,(i+1)/8)
                overlay(dst,self.title,int(90*(1-u)**3),c.get('y',1550)-150,u)
            return dst
        dst=crop(self.board,1920,1080,1+.026*t)
        left=1170
        dst[:,left:left+608]=crop(a,608,1080,z,x,y)
        for p in [left-5,left+608]:dst[:,p:p+5]=(112,219,255)
        return dst

def story(c,vertical):
    im=field(c['field'],(1080,1920) if vertical else (1920,1080))
    gradient(im,[(0,135),(.25,120),(.55,90),(.8,198),(1,245)])
    x=540 if vertical else 470
    sprite(im,logo,x,165 if vertical else 275,726,251)
    if not vertical:party(im,x,574,814)
    rule(im,x,1624 if vertical else 800,746)
    text(im,c['title'],x,1730 if vertical else 905,91,white,965 if vertical else 888,6,True)
    return rgb(im)
