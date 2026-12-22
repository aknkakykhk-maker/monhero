"""染色の部位を増やしたマスクを作る(2026-12-22 社長「大ざっぱな子は全部増やす」「案どおり・目も染められる」)。
使い方: python3 tools/image/add-dye-parts.py <作業フォルダ> [--apply] [子の名前…]
  出発点は増やす前のマスク(tools/art-sources/dye-masks/<名>-dye-mask-<数>parts.png)。
  今の部位の番号と意味は変えず、新しい部位を後ろに足す。引き継ぎ元(MASU_COLOR_FALLBACK_REGION)のある部位は、
  その元の部位だった所だけを移すので、前に染めた色の見え方は変わらない。
  書き出し: <名>.png(マスク)・<名>-map.png(塗り分け図)。--apply で配信マスクへ書き、images-ally.js のキャッシュキーを付け直す"""
import os,sys,re,hashlib
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from collections import deque
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')+'/'
COL=[(255,0,0),(0,255,0),(0,0,255),(255,255,0),(255,0,255),(0,255,255),(255,128,0),(0,128,255)]
TINT=[(235,80,90),(70,190,90),(80,120,245),(250,200,50),(225,80,215),(60,205,220),(245,145,50),(130,130,150)]

class Art:
    def __init__(s,art,mask):
        a=np.array(Image.open(R+'monster-hero/images/monsters/'+art).convert('RGBA'));k=np.array(Image.open(R+'tools/art-sources/dye-masks/'+mask).convert('RGBA'))
        assert a.shape==k.shape,(art,a.shape,k.shape)
        s.H,s.W=a.shape[:2];s.op=a[...,3]>=20;s.solid=a[...,3]>=128;f=a[...,:3]/255.;s.f=f
        s.v=f.max(2);d=s.v-f.min(2);s.s=d/np.maximum(s.v,1e-6);r,g,b=f[...,0],f[...,1],f[...,2];d=np.maximum(d,1e-6)
        s.h=np.where(s.v==r,((g-b)/d)%6,np.where(s.v==g,(b-r)/d+2,(r-g)/d+4))*60
        s.L=np.full((s.H,s.W),-1);on=k[...,3]>127
        for i,c in enumerate(COL):s.L[on&(np.abs(k[...,:3].astype(int)-c).sum(2)<120)]=i
        s.L[~s.op]=-2;s.O=s.L.copy();s.y,s.x=np.mgrid[0:s.H,0:s.W]
    def P(s,*ps):
        im=Image.new('L',(s.W,s.H));D=ImageDraw.Draw(im)
        for p in ps:D.polygon([tuple(q) for q in p],fill=1)
        return np.array(im)>0
    def B(s,*bs):return s.P(*[[(a,b),(c,b),(c,d),(a,d)] for a,b,c,d in bs])
    def mir(s,ps,cx):return [[(2*cx-x,y) for x,y in p] for p in ps]
    def close(s,m,n=5):
        im=Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(n)).filter(ImageFilter.MinFilter(n));return np.array(im)>127
    def comp(s,lab,mx):
        """mx画素以下の離れ小島を、まわりでいちばん多い部位にする"""
        m=s.O==lab;seen=np.zeros_like(m)
        for y0,x0 in zip(*np.where(m)):
            if seen[y0,x0]:continue
            q=deque([(y0,x0)]);seen[y0,x0]=1;c=[];cnt={}
            while q:
                y,x=q.popleft();c.append((y,x))
                for ny,nx in((y+1,x),(y-1,x),(y,x+1),(y,x-1)):
                    if 0<=ny<s.H and 0<=nx<s.W:
                        if m[ny,nx]:
                            if not seen[ny,nx]:seen[ny,nx]=1;q.append((ny,nx))
                        elif s.O[ny,nx]>=-1:cnt[s.O[ny,nx]]=cnt.get(s.O[ny,nx],0)+1
            if len(c)<=mx and cnt:
                b=max(cnt,key=cnt.get)
                for y,x in c:s.O[y,x]=b
    def fill(s,lab,mx):
        """その部位に囲まれた、mx画素以下の染めない穴をうめる"""
        keep=s.O.copy();s.comp(-1,mx);d=(keep==-1)&(s.O!=lab);s.O[d]=-1
    def spread(s,m,n):
        """ふちの塗り残し(m)を、n画素までの、いちばん近い部位へ入れる"""
        m=m&(s.O==-1)&s.solid
        for _ in range(n):
            for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
                q=np.roll(s.O,(dy,dx),(0,1));t=m&(s.O==-1)&(q>=0);s.O[t]=q[t]
    def smooth(s,labs,n=5,it=3):
        """新しい部位どうし・引き継ぎ元との境だけをならす(絵の線や染めない所は動かさない)"""
        ok=np.isin(s.O,labs)
        for _ in range(it):
            q=np.array(Image.fromarray(np.where(s.O<0,s.O+20,s.O).astype(np.uint8)).filter(ImageFilter.ModeFilter(n))).astype(int);q[q>=17]-=20
            t=ok&np.isin(q,labs);s.O[t]=q[t]

def Yggdrasil():
    a=Art('yggdrasil.png','yggdrasil-dye-mask-3parts.png');O,L,y,x=a.O,a.L,a.y,a.x
    leaf=(y<88)|(y>517)|a.B((80,115,182,178))|a.P([(326,331),(440,331),(439,367),(437,414),(424,437),(484,440),(484,468),(400,470),(270,468),(270,440),(326,436),(331,398),(319,367)])
    O[(L==0)&leaf]=3
    O[(L==2)&(y>355)&~a.P([(278,300),(298,300),(301,355),(303,400),(299,440),(298,484),(275,482),(279,440),(283,400),(280,355)])]=4
    belly=a.P([(120,655),(180,655),(230,700),(330,745),(430,745),(530,700),(580,655),(640,655),(655,740),(600,805),(480,790),(440,800),(320,800),(280,790),(160,805),(100,745)])
    cream=(a.h>8)&(a.h<45)&(a.s<.42)&(a.v>.6)
    # お腹のふちと目のふちには、体や葉の色が帯になってかぶっていた。クリーム色の所はお腹・目へ戻す
    O[belly&a.solid&cream]=5
    # ③は角と杖だけになる
    # 黒い爪は染めない(前は点々に染まっていた)
    O[(L==2)&(y>350)&(y<545)&(a.v<.3)&(a.s<.5)]=-1
    # 角の右のふちに残っていた塗り残し
    O[(L==-1)&a.solid&a.P([(425,212),(440,60),(500,45),(540,70),(530,130),(480,170),(465,212)])&(y<205)&(a.h>5)&(a.h<45)&(a.s>.25)]=2
    a.spread((((a.h>50)&(a.h<125)&(a.s>.3))|((y>520)&((a.h>340)|(a.h<12))&(a.s>.6)))&~a.B((300,265,455,345),(318,365,450,475)),6)
    # 杖を持つ手の爪のふち・髪にかかったマントの線を戻し、点々の塗り残しをうめる
    O[(O==4)&a.B((264,350,302,398))]=-1;O[(O==4)&(y<440)&a.B((268,420,325,440))]=0;a.comp(-1,25)
    # カエルの目のふち・お腹と葉の境・お腹と体の境のざらつきをならす
    e=a.B((180,585,255,680),(505,585,585,680));O[e&(O==1)&cream]=-1;keep=O.copy();a.smooth([-1,1],7,4);a.O[~e]=keep[~e]
    a.smooth([1,3,5],5,4)
    return a

def Snegurochka():
    # 前は色の範囲で分けていて、髪の上に腕の色が出たり、星や腕の白い所が欠けたりしていた。まとめて拾い直す
    a=Art('snegurochka.png','snegurochka-dye-mask-3parts.png');O,L,y,x=a.O,a.L,a.y,a.x;h,s,v=a.h,a.s,a.v
    red=((h>335)|(h<14))&(s>.45);gold=(h>30)&(h<64)&(s>.28)&(v>.5);white=(s<.13)&(v>.72)&a.solid
    armL=[(454,333),(400,417),(362,533),(362,560),(404,558),(412,536),(427,500),(452,442),(462,408),(463,350)]
    armR=[(567,333),(612,417),(645,475),(655,560),(610,556),(600,500),(574,450),(556,408),(556,350)]
    belly=a.P([(424,515),(598,515),(596,556),(530,632),(518,652),(500,676),(480,652),(474,632),(424,556)])
    tail=a.P([(415,530),(604,530),(604,800),(745,900),(640,985),(570,900),(400,700)])
    O[a.solid&(h>160)&(h<190)&(s>.42)&~belly&(v>.3)&~a.P(armL,armR)]=0
    O[a.solid&(L==2)&(y<505)&~a.P(armL,armR)&(y<200)]=0;O[(L==2)&(x<400)&(y<450)&~a.P(armL)]=0
    O[a.P(armL,armR)&a.solid&~red&~gold&(((h>150)&(h<250))|(s<.05))&~((h<186)&(s>.55))&(y>334)]=2
    O[tail&~belly&a.solid&(((h>186)&(s<.6))|(s<.12))&~((x>598)&(y<700))]=4;O[belly&a.solid&(h>170)&(h<215)&(s>.3)]=0
    O[(O==2)&(y>540)&(x>418)&~a.P(armL,armR)]=4;O[belly&a.solid&(O!=0)&white]=4
    O[a.B((455,212,494,258),(526,212,566,258))&(O==0)&(h>184)]=-1
    O[a.P([(440,80),(560,45),(662,110),(668,222),(645,228),(600,190),(440,150)])&red&a.solid]=3
    fur=a.P([(448,72),(492,76),(505,105),(560,130),(606,142),(616,190),(560,172),(505,154),(470,140),(448,112)],[(447,345),(466,322),(508,333),(512,348),(520,333),(558,322),(574,350),(568,374),(556,362),(552,348),(512,360),(470,344),(462,364),(454,378)],
        [(436,432),(454,420),(482,462),(510,486),(560,510),(597,497),(604,515),(600,534),(560,532),(510,520),(490,506),(452,520),(442,537),(410,537),(410,512),(438,502),(464,494),(436,466)])|a.B((638,206,680,246),(492,298,532,320))
    O[fur&white&(O!=1)&(O!=3)]=5;O[a.B((436,505,482,528))&white&(O==4)]=5
    star=a.B((400,130,464,200),(600,274,638,320),(610,420,648,470),(346,554,392,604));ball=a.B((634,358,672,398),(307,476,345,514))
    vline=a.P([(415,545),(600,545),(600,725),(415,725)])
    g=a.close(gold&(star|vline),3)&(star|vline)&(s>.12)&(h>25)&(h<75);O[a.solid&g]=6;O[a.solid&star&(h>25)&(h<75)&(s>.1)]=6
    O[ball&a.solid&(red|~((h>150)&(h<200)))]=6;O[a.B((495,400,522,424))&gold]=6
    O[a.P([(420,122),(446,98),(462,112),(470,150),(440,160),(420,150)])&a.solid&(O==-1)]=0
    # 腰のベルトは染めない(前は点々に染まっていた)。金具だけ⑦
    O[a.P([(455,390),(562,390),(562,424),(455,424)])&a.solid&(v<.5)&(s<.75)&(O!=6)&~((s>.68)&(v>.42))]=-1
    a.smooth([0,2,5],5,3);a.smooth([0,4],3,2)
    a.fill(0,220);a.fill(4,60);a.fill(5,40);a.fill(6,60)
    a.spread(~(a.B((445,200,575,300))|a.B((380,212,430,256),(596,212,640,256),(440,300,575,345),(455,390,562,424)))&(s>.2),3)
    return a

def Mia():
    a=Art('mia.PNG','mia-dye-mask-3parts.png');O,L,y,x=a.O,a.L,a.y,a.x
    O[(L==-1)&a.solid&(y>495)&(y<785)&((x<456)|(x>568))&(((a.h>195)&(a.h<310))|(a.s<.03))&~a.B((290,732,394,800),(630,732,740,800))]=3
    O[(L==1)&(y>1200)]=4
    fe=a.P([(735,5),(752,60),(752,150),(735,168),(620,290),(612,235),(630,175),(690,85)]);O[fe&(L==-1)&a.solid]=5
    red=((a.h>340)|(a.h<20))&(a.s>.55)&(a.v>.3)
    O[a.B((385,735,640,812),(296,735,392,785),(636,735,730,785))&red]=6
    O[a.B((296,735,392,785),(636,735,730,785))&(O==-1)&a.solid&(a.h>60)&(a.h<140)&(a.s>.25)]=2
    # スカートのすその房に残っていた塗り残し
    O[a.B((350,912,675,964))&(L==-1)&a.solid&(a.h>14)&(a.h<42)&(a.s>.3)]=1
    return a

def Pixie():
    a=Art('pixie.png','pixie-dye-mask-3parts.png');O,L,y,x=a.O,a.L,a.y,a.x
    w=[(478,330),(425,370),(300,560),(310,630),(400,545),(404,582),(440,552),(474,524),(486,508),(530,470),(530,440),(455,470),(456,390)]
    O[(L==2)&a.P(w,*a.mir([w],582))]=3
    # 腕と体のあいだに見える翼・脚のあいだに見えるしっぽは、前は肌の色で染まっていた
    O[(L!=0)&a.solid&a.B((515,470,540,532),(624,470,650,532))&(a.h>265)&(a.h<335)&(a.s>.2)&(a.v<.75)]=3
    O[(L==2)&a.P([(664,745),(890,790),(895,895),(790,870),(664,830)])]=4
    O[a.solid&a.P([(574,638),(588,634),(606,712),(594,712)])&((a.h>300)|(a.h<10))&(a.s>.3)&(a.v<.72)]=4
    O[(L==2)&(y>850)&(x<700)]=5
    O[a.solid&((O==2)|(O==5))&(a.s<.14)&(a.v>.88)&(a.B((495,565,670,602))|(y>850))]=1
    hn=[(455,250),(462,205),(490,178),(516,180),(520,208),(478,240)]
    O[(L==0)&a.P(hn,*a.mir([hn],582))]=6
    a.spread(((a.h>300)|(a.h<15))&(a.s>.3)&(y>335),6)
    return a

def Pandora():
    a=Art('pandora.PNG','pandora-dye-mask-5parts.png');O,L,y,x=a.O,a.L,a.y,a.x
    gold=(a.h>24)&(a.h<56)&(a.s>.42)&(a.v>.45)
    dev=a.P([(255,425),(320,425),(350,520),(376,565),(362,583),(354,600),(350,620),(357,640),(349,665),(290,725),(240,735),(180,775),(20,835),(10,830),(10,700)])|a.B((290,0,430,235))|a.P([(150,1145),(200,1140),(255,1040),(350,955),(376,955),(376,1000),(250,1130),(270,1200),(240,1270),(150,1200)])
    O[(L==1)&dev]=5
    # 翼・角・しっぽの、ふちの塗り残し(白い爪は染めない)
    O[(L==-1)&dev&a.solid&~gold&(a.v<.62)&~((y<235)&(x>395)&(a.s>.7))]=5
    ang=a.P([(668,578),(705,430),(750,425),(985,560),(985,1030),(870,1030),(860,850),(668,660),(650,645),(656,612)])|a.B((560,30,745,215))|a.P([(655,962),(690,958),(830,1130),(865,1160),(860,1200),(780,1270),(750,1190),(760,1140),(800,1140),(760,1080),(655,985)])
    O[(L==2)&ang]=6;O[(L==-1)&ang&a.solid&((y>420)&(a.v>.5)|gold)]=6
    ok=a.B((335,130,405,190),(485,475,528,545),(470,590,545,640),(250,758,335,830),(505,775,740,955),(370,1120,470,1195),(405,1365,462,1422),(548,1365,605,1422),(620,600,665,630),(395,395,450,440))
    g=a.close(gold&ok,3)&ok&(a.h>15)&(a.h<62)&(a.s>.25);O[g&a.solid]=7
    a.spread(((a.v<.42)&(y>470)&~a.B((180,820,345,880),(660,790,840,880),(440,710,575,785)))|((a.h>270)&(a.h<315)&(a.s>.5)&(x<345)&(y<500)),8)
    return a

WORK={'Yggdrasil':(Yggdrasil,'yggdrasil',6),'Snegurochka':(Snegurochka,'snegurochka',7),'Mia':(Mia,'mia',7),'Pixie':(Pixie,'pixie',7),'Pandora':(Pandora,'pandora',8)}
if __name__=='__main__':
    av=[x for x in sys.argv[1:] if x!='--apply'];S=av[0].rstrip('/')+'/'
    for name in av[1:] or WORK:
        fn,file,n=WORK[name];a=fn()
        for i in range(n):a.comp(i,12 if (name,i)in(('Mia',6),('Pandora',7)) else 40)
        a.O[~a.op]=-2
        o=np.zeros((a.H,a.W,4),np.uint8);t=np.zeros_like(o);lum=(a.f*[.3,.59,.11]).sum(2)
        t[a.op]=np.concatenate([(lum[a.op][:,None]*200+30).repeat(3,1),np.full((a.op.sum(),1),255)],1)
        for i in range(n):
            m=a.O==i;o[m]=COL[i]+(255,);t[m]=np.concatenate([np.array(TINT[i])*(.5+.5*lum[m])[:,None],np.full((m.sum(),1),255)],1)
        Image.fromarray(o,'RGBA').save(S+file+'.png');Image.fromarray(t,'RGBA').save(S+file+'-map.png')
        # 引き継ぎの確かめ: 新しい部位が、もとはどの部位だったか
        k=len(set(np.unique(a.L))-{-1,-2})
        print(name,{i+1:{int(q)+1 if q>=0 else 'なし':int(((a.O==i)&(a.L==q)).sum()) for q in np.unique(a.L[a.O==i])} for i in range(n)})
        if '--apply' in sys.argv:
            b=open(S+file+'.png','rb').read();open(R+f'monster-hero/images/monsters/{file}-dye-mask.PNG','wb').write(b)
            q=R+'monster-hero/data/images/images-ally.js';c=open(q,encoding='utf-8').read()
            open(q,'w',encoding='utf-8').write(re.sub(r'('+file+r'-dye-mask\.PNG\?v=)[0-9a-f]+',lambda m:m[1]+hashlib.sha256(b).hexdigest()[:12],c))
