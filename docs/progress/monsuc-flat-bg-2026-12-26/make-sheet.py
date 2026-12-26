# 使い方: monster-hero/images の中で python3 <この場所>/make-sheet.py  → sheet.webp を作り直す(画像を切って並べるだけ)
from PIL import Image,ImageDraw,ImageFont
import os,subprocess
OUT=os.path.dirname(os.path.abspath(__file__))
fp=subprocess.run("fc-list :lang=ja file | head -1",shell=True,capture_output=True,text=True).stdout.split(':')[0].strip()
F=lambda n:ImageFont.truetype(fp,n)
W,H=300,330
def cover(p,zoom=1,cx=.5,cy=.6):
    im=Image.open(p).convert('RGB');k=max(W/im.width,H/im.height)*zoom;im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS)
    x=round((im.width-W)*cx);y=round((im.height-H)*cy);return im.crop((x,y,x+W,y+H))
def arena(v,dark=0):
    d='success/bout/'+v+'/';c=Image.new('RGBA',(W,H))
    s=Image.open(d+'sky.webp').convert('RGBA').resize((W*2,W));c.paste(s,(-W//2,-60))
    f=Image.open(d+'floor.webp').convert('RGBA');f=f.resize((int(W*1.5),int(W*1.5*f.height/f.width)));f=f.resize((f.width,max(f.height,H-190)));c.alpha_composite(f.crop((W//4,0,W//4+W,H-190)),(0,190))
    b=Image.open(d+'back.webp').convert('RGBA');bw=int(W*1.35);b=b.resize((bw,int(bw*b.height/b.width)));off=215-b.height
    c.alpha_composite(b.crop(((bw-W)//2,max(0,-off),(bw-W)//2+W,b.height)),(0,max(0,off)))
    c=c.convert('RGB');return Image.blend(c,Image.new('RGB',(W,H),'#0b0920'),dark) if dark else c
def dim(im,a):return Image.blend(im,Image.new('RGB',(W,H),'#0b0920'),a)
def mon(im,n='Mocchi'):
    m=Image.open(f'monster-body-s/{n}.webp').convert('RGBA').resize((150,150));im=im.copy();im.paste(m,(75,H-172),m);return im
def none(t):
    im=Image.new('RGB',(W,H),'#4a3a1a');d=ImageDraw.Draw(im);d.multiline_text((W//2,H//2),t,font=F(24),fill='#ffe08a',anchor='mm',align='center',spacing=10);return im
S='story-bg/';E='success/scenes-3d/';V='success/scenes/'
rows=[
('大会の受付',cover(S+'monhero_town.jpg'),none('足りない\n新しい絵①\n大会の会場の前'),'新しい絵①'),
('組み合わせ・試合・賞金ランク・優勝',cover(S+'monhero_plaza_evening.jpg'),mon(arena('cup')),'試合の闘技場(大会ごと)'),
('大会の結果: 負けた',dim(cover(S+'monhero_plaza_evening.jpg'),.35),mon(arena('cup',.4)),'同じ闘技場を暗く'),
('ゲームオーバー',dim(cover(S+'monhero_plaza_evening.jpg'),.35),mon(dim(cover(E+'home-autumn-evening.webp',1,.5,1),.35)),'育成の家の夕方を暗く'),
('物語の後半・エンディング',cover(S+'monhero_plaza_evening.jpg'),mon(cover(E+'home-spring-evening.webp',1,.5,1)),'育成の家の夕方(季節ごと)'),
('会場・ヒーローズファイナル',cover(V+'venue-hero.png',1,.5,.4),mon(arena('hero')),'試合の闘技場'),
('頂上の会場・良い終わり',cover(V+'venue-summit.png',1,.5,.4),mon(arena('summit')),'試合の闘技場(氷の城)'),
('総合力ランキングの頭',cover(V+'venue-hero.png',1,.5,.4),arena('stadium-hero'),'試合のスタジアム'),
('サボった',cover(S+'monhero_plaza.jpg'),mon(cover(E+'home-summer-day.webp',1,.5,1)),'育成の家の昼(季節で替わる)'),
('トレーニングの成功',cover(S+'forest_morning.jpg'),mon(cover(S+'monsuc_farm.webp',1.5,.5,.72)),'牧場(入口と同じ絵)'),
('トレーニングの失敗',cover(S+'forest_evening.jpg'),mon(cover(E+'home-autumn-evening.webp',1,.5,1)),'育成の家の夕方'),
('合体の演出',cover(S+'monhero_plaza.jpg'),cover('home/temple-altar.webp',1,.5,.6),'神殿の祭壇'),
('イッサ博士',cover(S+'monhero_night.jpg'),mon(cover(E+'home-winter-night.webp',1,.5,1),'Suezo'),'育成の家の夜(季節で替わる)'),
('修行: 風',cover(S+'forest_deep.jpg'),mon(cover(S+'bq_windmill_hill.webp')),'風車の丘'),
('修行: 氷',cover(S+'forest_morning.jpg'),mon(cover(S+'xmas_mountain_road.jpg',1.25,.12,1)),'雪の山道'),
('修行: 火',cover(S+'forest_evening.jpg'),none('足りない\n新しい絵②\n火山の修行場'),'新しい絵②'),
('修行: 星',cover(S+'monhero_night.jpg'),none('足りない\n新しい絵③\n星空の高台'),'新しい絵③'),
]
C=3;cw=W*2+30;ch=H+92;R=-(-len(rows)//C)
out=Image.new('RGB',(cw*C+20,ch*R+10),'#24242c');d=ImageDraw.Draw(out)
for i,(t,a,b,n) in enumerate(rows):
    x=20+(i%C)*cw;y=10+(i//C)*ch;d.text((x,y),t,font=F(24),fill='#ffe08a');out.paste(a,(x,y+34));out.paste(b,(x+W+6,y+34))
    d.text((x,y+H+38),'いま',font=F(19),fill='#bbb');d.text((x+W+6,y+H+38),'候補: '+n if '新しい' not in n else n,font=F(19),fill='#9fe8b4')
out.save(OUT+'/sheet.webp',quality=84);print(out.size)
