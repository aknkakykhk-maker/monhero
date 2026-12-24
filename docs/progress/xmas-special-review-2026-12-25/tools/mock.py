from PIL import Image,ImageFilter,ImageDraw,ImageFont
R='/home/user/monhero/monster-hero/'
W,H=390,844
F=dict(mua=.05,momosuke=.06,atsu=.045,kiki=.0625,kyuko=.05,sorashido=.059,erubin=.056)
def art(p):
    im=Image.open(R+p).convert('RGBA');return im.crop(im.getchannel('A').point(lambda v:255*(v>40)).getbbox())
def hum(w,m):
    import os
    for d in('fullbody-view','fullbody'):
        f=f'images/assistant/{d}/{w}__{m}.webp'
        if os.path.exists(R+f):return art(f)
import json
def src_of(n,i,k):
    import size
    for r in json.load(open(f's390/e{n}.json'))[i]['figs']:
        if size.who(r)==k:return r['src']
def bg(name,px,br=.8):
    im=Image.open(R+'images/story-bg/'+name+'.jpg').convert('RGB');k=H/im.height;im=im.resize((round(im.width*k),H));x=round((im.width-W)*px);return im.crop((x,0,x+W,H)).point(lambda v:int(v*br)).convert('RGBA')
def frame(n,i,bgim,items,cut=True):
    shot=Image.open(f's390/e{n}-{i:03d}.jpg').convert('RGBA');pt=json.load(open(f's390/e{n}.json'))[i]['paper'][1];pt=round(pt)
    S=bgim.copy()
    for im,h,cx,base in items: # base: 絵の下端(窓の上からの差)。cut の人は腰で切る
        k=h/im.height;a=im.resize((round(im.width*k),round(h)),Image.LANCZOS);S.alpha_composite(a.crop((max(0,-(round(cx-a.width/2))),0,a.width,a.height)),(max(0,round(cx-a.width/2)),max(0,pt+base-round(h))))if pt+base-round(h)>=0 else S.alpha_composite(a.crop((max(0,-(round(cx-a.width/2))),-(pt+base-round(h)),a.width,a.height)),(max(0,round(cx-a.width/2)),0))
    m=Image.new('L',(W,H),0);d=ImageDraw.Draw(m);d.rounded_rectangle((10,pt,W-10,H-10),16,fill=255);d.rounded_rectangle((28,pt-14,84,pt+10),12,fill=255)
    low=S.crop((0,pt+8,W,H)).point(lambda v:v//3);S.paste(low.convert('RGBA'),(0,pt+8));S.paste(shot,(0,0),m)
    return S.convert('RGB')
def human(w,m,cx,vis=.58,eye=26):
    im=hum(w,m);h=eye/F[w];return (im,h,cx,round(h*(1-vis)))
P=[]
B=lambda n,i:Image.open(f's390/e{n}-{i:03d}.jpg').convert('RGB')
def g(n,i,k):return art(src_of(n,i,k))
dawn=lambda:bg('xmas_snowfield_dawn',.12);cl=lambda:bg('xmas_snowfield_cliff',.12);hall=lambda:bg('xmas_hall_night',.5,.8);day=lambda:bg('xmas_hall_day',.5)
P.append(('1-41 ききとゴーレム',B(1,41),frame(1,41,hall(),[(g(1,41,'Golem'),600,275,170),human('kiki','happy',95)])))
P.append(('2-27 ももすけ・メタルナー・うさぎ',B(2,27),frame(2,27,cl(),[(g(2,27,'Metalner'),330,235,60),human('momosuke','excited',95),(g(2,27,'rabbit:halo'),145,325,2)])))
P.append(('3-80 みゅあと3体',B(3,80),frame(3,80,cl(),[human('mua','excited',105),(g(3,80,'Ark'),95,245,-40),(g(3,80,'Iblis'),120,190,3),(g(3,80,'rabbit:halo'),145,325,3)])))
P.append(('4-88 ドラ・スエゾー・うさぎ',B(4,88),frame(4,88,cl(),[(g(4,88,'dra'),140,85,-60),(g(4,88,'Suezo'),120,205,2),(g(4,88,'rabbit:halo'),145,320,3)])))
P.append(('4-291 みゅあ・イルミネ・ドリーミィ',B(4,291),frame(4,291,day(),[(g(4,291,'Illumine'),230,215,-50),(g(4,291,'Dreamy'),230,335,-70),human('mua','happy',100),(g(4,291,'rabbit:halo'),145,280,3)])))
S=Image.new('RGB',(5*(2*300+16),650+26),'white');D=ImageDraw.Draw(S)
import glob
ff=[f for f in glob.glob('/usr/share/fonts/**/*',recursive=True) if 'CJK' in f and 'Bold' in f] or glob.glob('/usr/share/fonts/**/*CJK*',recursive=True) or glob.glob('/usr/share/fonts/**/*.ttf',recursive=True)
ft=ImageFont.truetype(ff[0],16)
for k,(t,a,b) in enumerate(P):
    x=k*616;D.text((x+4,2),t+'(左 今・右 案)',fill='black',font=ft);S.paste(a.resize((300,650)),(x,26));S.paste(b.resize((300,650)),(x+302,26))
S.save('mock.jpg',quality=85);S.resize((S.width*2//3,S.height*2//3)).save('mock_s.jpg',quality=82)
