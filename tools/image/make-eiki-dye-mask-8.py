"""エイキの8部位の染色マスクを作る(2026-12-22 社長「もっと細かく染色したほうが良さそう。マスク増やしていいよ」)。
使い方: python3 tools/image/make-eiki-dye-mask-8.py <作業フォルダ> [--apply]
  出発点は3部位の仕上げ(tools/art-sources/dye-masks/eiki-dye-mask-3parts.png。make-eiki-dye-mask.js が作った物)。
  ①髪 ②刀 ③兜と鎧 ④花と房 ⑤袖と衣 ⑥足元の水 ⑦金のふち ⑧黒い布。書き出し: eiki8.png(マスク)・eiki8-map.png(塗り分け図)
  --apply で配信マスクへ書き、images-ally.js のキャッシュキーを付け直す"""
import os,hashlib,re
from PIL import Image,ImageDraw,ImageFilter;import numpy as np,sys
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')+'/';S=sys.argv[1].rstrip('/')+'/'
a=np.array(Image.open(R+'monster-hero/images/monsters/eiki.png').convert('RGBA'));k=np.array(Image.open(R+'tools/art-sources/dye-masks/eiki-dye-mask-3parts.png').convert('RGBA'))
H,W=a.shape[:2];f=a[...,:3]/255.;v=f.max(2);d=v-f.min(2);s=d/np.maximum(v,1e-6);r,g,b=f[...,0],f[...,1],f[...,2]
h=np.where(v==r,((g-b)/np.maximum(d,1e-6))%6,np.where(v==g,(b-r)/np.maximum(d,1e-6)+2,(r-g)/np.maximum(d,1e-6)+4))*60
op=a[...,3]>=20;solid=a[...,3]>=128;L=np.full((H,W),-1);L[~op]=-2
for i in range(3): L[(k[...,3]>20)&(k[...,i]>200)]=i
yy,xx=np.mgrid[0:H,0:W]
def P(*ps):
    im=Image.new('L',(W,H));D=ImageDraw.Draw(im)
    for p in ps:D.polygon([tuple(q) for q in p],fill=1)
    return np.array(im)>0
F=lambda x,fl,n:np.array(Image.fromarray((x*255).astype(np.uint8)).filter(fl(n)))>127
O=np.full((H,W),-1);O[~op]=-2
# 刀・水
O[(L==1)&(yy<=1110)]=1;O[(L==1)&(yy>1110)]=5
# 鎧と衣
torso=P([(340,212),(470,245),(560,245),(680,212),(665,300),(650,350),(612,385),(585,378),(510,402),(436,378),(405,385),(350,352),(330,300)])
legs=P([(392,592),(450,598),(512,690),(575,598),(628,592),(612,680),(588,765),(600,768),(584,835),(590,870),(568,960),(560,985),(600,1030),(600,1110),(575,1130),(600,1185),(425,1185),(450,1130),(420,1110),(418,1030),(458,985),(455,960),(430,870),(438,835),(418,768),(440,765),(410,680)])
hands=P([(222,588),(268,588),(268,668),(235,672),(210,640)],[(758,588),(792,592),(826,640),(824,698),(786,694),(756,650)])
helm=yy<246
plum=(h>285)&(h<335)&(s>.3)&(v<.66)
O[L==2]=4;O[(L==2)&(helm|legs|(hands&(s<.24)&(v>.55)))]=2;O[(L==2)&torso&~plum]=2
O[(L==2)&legs&plum&(yy<1000)&((xx<430)|(xx>590))]=4
# 花と飾り・髪
flower=P([(572,92),(628,86),(636,192),(588,192),(576,150)],[(398,102),(434,104),(440,152),(398,156)],[(458,45),(562,45),(565,95),(512,168),(460,95)],[(418,368),(606,368),(628,470),(596,520),(562,625),(458,625),(436,520),(396,478)],[(316,402),(350,425),(308,468)],[(684,402),(716,455),(690,440)])
O[L==0]=0;O[(L==0)&((yy>522)|flower)]=3
rib=P([(438,302),(586,302),(560,380),(468,380)],[(488,262),(536,262),(536,292),(488,292)])
O[rib&(h>318)&(h<352)&(s>.42)&(v>.3)&(L==2)]=3
# 金・黒
lm=L==-1;gold=lm&(h>12)&(h<56)&(s>.25);O[lm&gold]=6;blk=lm&~gold&(s<.45)&(v<.55)&(yy>236);O[blk]=7
eye=(yy>158)&(yy<217)&(((xx>443)&(xx<487))|((xx>538)&(xx<577)))&lm;O[eye]=-1
O[lm&(O==-1)&~eye&(yy>236)]=7
# 黒い布: 腰・二の腕・手首・首は、暗くて色の薄い所を全部
M=lambda q:[(1022-x,y) for x,y in q]
wa=[(394,492),(452,478),(446,520),(470,592),(512,614),(556,592),(580,520),(572,478),(628,492),(632,602),(575,606),(520,696),(504,696),(450,606),(390,602)]
ar=[(364,372),(408,346),(424,380),(420,410),(396,446),(366,444)];wr=[(196,560),(268,540),(270,606),(226,604),(214,648),(188,672),(186,600)]
nk=[(470,234),(552,234),(556,275),(520,266),(500,266),(466,275)];md=[(440,365),(500,398),(446,408),(430,400)]
soft=P(wa,ar,M(ar),wr,M(wr),nk,md,M(md))&op&(v<.5)&(s<.5)&(O!=6)&(O!=1);O[soft]=7
# 腰の後ろの紫の影は、後ろ髪の影
bh=[(338,296),(400,262),(440,250),(446,300),(436,330),(440,360),(448,400),(415,410),(405,470),(400,520),(370,520),(368,450),(396,440),(372,352)]
O[P(bh,M(bh))&(O==4)&((h>285)&(h<352)&(s>.22))]=0;O[P(bh,M(bh))&(O==4)&(s<=.22)&(v>.6)]=2
# 金: ふちの線は絵の色で拾い直す(うすい肌色の所まで)
g0=op&(h>20)&(h<50)&(s>.2)&(v>.42)&~((yy>1100))&(O!=1)&~((yy<250)&(xx>440)&(xx<580)&(yy>170));g1=F(F(g0,ImageFilter.MaxFilter,5),ImageFilter.MinFilter,5)&(h>8)&(h<60)&(s>.12)
O[(g0|g1)&(O!=5)]=6
pk=(h>312)&(h<354)&(s>.38)&(v>.3)
O[P(wa)&(O==4)&(v<.62)&~((s>.6)&(v>.45))]=7
O[P([(468,516),(558,516),(570,572),(512,616),(454,572)])&((O==4)|(O==0)|(O==7))&pk]=3
for x0,y0,x1,y1 in((200,800,238,862),(32,795,88,916),(298,745,372,968),(934,795,990,916),(412,596,446,668),(578,596,612,668),(158,608,202,680),(822,612,868,680)):
    O[(xx>=x0)&(xx<x1)&(yy>=y0)&(yy<y1)&((O==4)|(O==2))&(h>320)&(h<350)&(s>.5)&(v>.45)]=3
for x0,y0,x1,y1 in((188,528,242,592),(780,528,842,592)):
    O[(xx>=x0)&(xx<x1)&(yy>=y0)&(yy<y1)&(O==4)&(h>300)&(h<355)&(s>.12)&(v>.4)]=3
O[hands&(O==4)&pk&(v>.5)]=3
# 房の横にはみ出した、衣の青と紫は衣へ戻す
for x0,y0,x1,y1 in((196,790,244,868),(294,730,392,972),(926,790,994,920),(28,790,96,920)):
    O[(xx>=x0)&(xx<x1)&(yy>=y0)&(yy<y1)&(O==3)&(((h>180)&(h<314)&(s>.12))|((v<.5)&(h<322)&(h>180)))]=4
# 半透明のふち・細い線は、いちばん近い部位へ
hole=(a[...,3]<128)&op;O[hole]=-3
for _ in range(12):
    m=O==-3
    if not m.any():break
    for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
        q=np.roll(O,(dy,dx),(0,1));t=(O==-3)&(q>=0);O[t]=q[t]
O[(O==-3)]=np.where(yy[O==-3]>1090,5,4)
# 小さな島をならす
def comp(lab,mx):
    seen=np.zeros((H,W),bool);m=O==lab
    for y0,x0 in zip(*np.where(m)):
        if seen[y0,x0]:continue
        st=[(y0,x0)];seen[y0,x0]=1;c=[];cnt={}
        while st:
            y,x=st.pop();c.append((y,x))
            for ny,nx in((y+1,x),(y-1,x),(y,x+1),(y,x-1)):
                if 0<=ny<H and 0<=nx<W:
                    if m[ny,nx]:
                        if not seen[ny,nx]:seen[ny,nx]=1;st.append((ny,nx))
                    elif O[ny,nx]>=-1:cnt[O[ny,nx]]=cnt.get(O[ny,nx],0)+1
        if len(c)<=mx and cnt:
            q=max(cnt,key=cnt.get)
            for y,x in c:O[y,x]=q
for lab,mx in((0,60),(2,60),(3,40),(4,60),(7,40),(6,14)):comp(lab,mx)
print({i:int((O==i).sum()) for i in range(-1,8)})
# 部位の境のざらつきをならす(ゲームは768pxへ縮めて読むので、1〜2画素の点や段は別の部位の点になって出る)。金の細い線は残す
O[P([(468,516),(558,516),(570,572),(512,612),(454,572)])&(O==4)]=3;O[(yy>1105)&(O==4)]=5
for _ in range(6):
    im=Image.fromarray(np.where(O<0,O+20,O).astype(np.uint8)).filter(ImageFilter.ModeFilter(5));q=np.array(im).astype(int);q[q>=17]-=20
    t=op&(q>=0)&(O>=0)&(O!=6);O[t]=q[t]
# 金の線のとぎれとぎざぎざは、3×3でだけならす
for _ in range(8):
    im=Image.fromarray(np.where(O==6,255,0).astype(np.uint8)).filter(ImageFilter.ModeFilter(3));g=np.array(im)>127;lost=(O==6)&~g;q=np.array(Image.fromarray(np.where((O<0)|lost,99,O).astype(np.uint8)).filter(ImageFilter.ModeFilter(5)));t=lost&(q<8);O[t]=q[t];O[g&(O>=0)&(O!=1)]=6
for lab,mx in((0,120),(2,120),(3,90),(4,120),(5,60),(7,120),(6,110)):comp(lab,mx)
C=[(255,0,0),(0,255,0),(0,0,255),(255,255,0),(255,0,255),(0,255,255),(255,128,0),(0,128,255)]
o=np.zeros((H,W,4),np.uint8)
for i,c in enumerate(C):o[O==i]=c+(255,)
Image.fromarray(o,'RGBA').save(S+'eiki8.png')
T=[(235,90,130),(70,200,220),(240,240,245),(255,170,60),(90,110,220),(120,220,140),(215,180,40),(70,70,80)]
t=np.zeros((H,W,4),np.uint8);y=(.3*r+.59*g+.11*b)
for i,c in enumerate(T):
    m=O==i;sh=(.62+.38*y[m])[:,None];t[m]=np.concatenate([np.array(c)*sh,np.full((m.sum(),1),255)],1)
t[O==-1]=(20,20,20,255);Image.fromarray(t,'RGBA').save(S+'eiki8-map.png')

if '--apply' in sys.argv:
    b=open(S+'eiki8.png','rb').read();open(R+'monster-hero/images/monsters/eiki-dye-mask.PNG','wb').write(b)
    q=R+'monster-hero/data/images/images-ally.js';t=open(q,encoding='utf-8').read();open(q,'w',encoding='utf-8').write(re.sub(r'(eiki-dye-mask\.PNG\?v=)[0-9a-f]+',lambda m:m[1]+hashlib.sha256(b).hexdigest()[:12],t))
