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

def night(im,b=.42):
    r,g,bl,a=im.split();return Image.merge('RGBA',(r.point(lambda v:int(v*b*.62)),g.point(lambda v:int(v*b*.78)),bl.point(lambda v:int(v*b*1.25)),a))
def lab(px=.5):
    im=Image.open(R+'images/xmas-special-2026/lab-entry.webp').convert('RGB');k=H/im.height;im=im.resize((round(im.width*k),H));x=round((im.width-W)*px);return im.crop((x,0,x+W,H)).point(lambda v:int(v*.85)).convert('RGBA')
P.append(('8-330 真夜中の雪道',B(8,330),frame(8,330,night(bg('xmas_mountain_road',.5,1),.6),[(g(8,330,'rabbit:flowers'),145,195,3)])))
P.append(('8-258 真夜中の部屋',B(8,258),frame(8,258,night(bg('xmas_guest_room',.43,1),.6),[(g(8,258,'rabbit:flowers'),145,195,3)])))
P.append(('10-5 研究所の外・深夜',B(10,5),frame(10,5,lab(),[(g(10,5,'Dino'),330,290,40),human('mua','troubled',110)])))
P.append(('12-178 相棒の場面',B(12,178),frame(12,178,lab(),[human('mua','happy',150),(g(12,178,'rabbit:flowers'),145,215,-20),(g(12,178,'Iblis'),120,325,3)])))
P.append(('5-383 抱きしめる',B(5,383),frame(5,383,day(),[human('mua','happy',190),(g(5,383,'rabbit:flowers'),145,205,-15)])))
S=Image.new('RGB',(5*(2*300+16),650+26),'white');D=ImageDraw.Draw(S)
import glob
ff=[f for f in glob.glob('/usr/share/fonts/**/*',recursive=True) if 'CJK' in f and 'Bold' in f] or glob.glob('/usr/share/fonts/**/*CJK*',recursive=True) or glob.glob('/usr/share/fonts/**/*.ttf',recursive=True)
ft=ImageFont.truetype(ff[0],16)
for k,(t,a,b) in enumerate(P):
    x=k*616;D.text((x+4,2),t+'(左 今・右 案)',fill='black',font=ft);S.paste(a.resize((300,650)),(x,26));S.paste(b.resize((300,650)),(x+302,26))
S.save('night.jpg',quality=85);S.resize((S.width*2//3,S.height*2//3)).save('night_s.jpg',quality=82)
