import json,os,sys
from PIL import Image,ImageDraw,ImageFont
from concurrent.futures import ProcessPoolExecutor
SP='/tmp/claude-0/s/022550134711/scratchpad/';F=ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',30)
def one(t):
    a,b=[json.load(open(f'{SP}{d}/{t}/segs.json'))[0] for d in('f0','f1')]
    n=[len([x for x in os.listdir(f'{SP}{d}/{t}') if x.endswith('.jpg')]) for d in('f0','f1')]
    h=max(a['hit'],b['hit']);off=[h-a['hit'],h-b['hit']];N=max(off[0]+n[0],off[1]+n[1])+8;o=f'{SP}fs/{t}';os.makedirs(o,exist_ok=True)
    for i in range(N):
        im=[Image.open(f"{SP}{d}/{t}/{max(0,min(n[k]-1,i-off[k])):05d}.jpg") for k,d in enumerate(('f0','f1'))]
        w,H=im[0].size;y0=int(H*.17);y1=int(H*.80);g=12;c=Image.new('RGB',((2*w+g)//2*2,(y1-y0)//2*2+44),'#20160f');x=ImageDraw.Draw(c)
        for k,s in enumerate(('前','後')):
            c.paste(im[k].crop((0,y0,w,y1)),(k*(w+g),44));x.text((k*(w+g)+w/2-15,5),s,font=F,fill='#9fb7d0' if k==0 else '#ffe9a8')
        c.save(f'{o}/{i:05d}.jpg',quality=90)
    json.dump([{'sc':'tech','from':0,'to':N,'hit':h,'se':[[q[0]+off[1],*q[1:]] for q in b['se']]}],open(o+'/segs.json','w'));return t,N
T=sorted(os.listdir(SP+'f1'));T=[t for t in T if os.path.isdir(SP+'f1/'+t)]
with ProcessPoolExecutor(4) as e: print(list(e.map(one,T)))
