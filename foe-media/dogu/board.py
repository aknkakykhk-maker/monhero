# board.py <技> <話> <札> <出力の頭> <前の札> <前の時刻> <後の時刻> <守った時刻> <横の時刻> [小の時刻]
import sys,json
from PIL import Image,ImageDraw,ImageFont
S='__S__/';t,ep,tag,out,old,To,Tn,Tg,Tw=sys.argv[1:10];Ts=sys.argv[10] if len(sys.argv)>10 else Tn
F=ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',22);g=ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',15)
def L(x,T,w):
    d=f'{S}st/{x}/{ep}-{t}';j=json.load(open(d+'/info.json'));o=[]
    for m in map(int,T.split(',')):
        i=max(0,min(j['frames']-1,round((j['hit']+m)/33.33)));im=Image.open(f'{d}/{i:05d}.jpg').convert('RGB');im=im.resize((w,int(im.height*w/im.width)),1);o.append(im)
    return o
def sheet(rows,name,cols,w):
    P=[]
    for n,ims in rows:
        h=ims[0].height;r=-(-len(ims)//cols);o=Image.new('RGB',(cols*(w+2),r*(h+2)+34),'#15151c');ImageDraw.Draw(o).text((8,5),n,font=F,fill='#ffe07a')
        for k,im in enumerate(ims):o.paste(im,((k%cols)*(w+2),34+(k//cols)*(h+2)))
        P.append(o)
    a=Image.new('RGB',(max(p.width for p in P),sum(p.height for p in P)),'#15151c');y=0
    for p in P:a.paste(p,(0,y));y+=p.height
    a.save(S+out+name,quality=87);print(name,a.size)
sheet([('前',L(old,To,250)),('後(防げなかった時)',L(tag+'d',Tn,250))],'-1-mae-ato.jpg',8,250)
sheet([('みごとに防いだ時',L(tag+'b',Tg,250))],'-2-fusegu.jpg',8,250)
sheet([('小さい縦(320)',L(tag+'e',Ts,200))],'-3-320.jpg',8,200)
sheet([('横',L(tag+'c',Tw,500))],'-4-yoko.jpg',4,500)
