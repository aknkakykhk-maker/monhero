# mc.py <札> <話> <技> <明るさの時刻> <拡大 時刻:x:y,…(240幅の写真の座標)> <出力>: 明るさを数え、5倍に拡大する
import sys,json
from PIL import Image
S='__S__/';t,ep,n,T,Z,out=sys.argv[1:7];d=f'{S}st/{t}/{ep}-{n}';J=json.load(open(d+'/info.json'));H=J['hit']
fr=lambda m:Image.open(f"{d}/{max(0,min(J['frames']-1,round((H+m)/33.33))):05d}.jpg").convert('RGB')
def meas(im):
    w,h=290,628;im=im.resize((w,h),1);p=im.load();a=b=0
    for y in range(int(h*.12),int(h*.92)):
        for x in range(w):
            r,g,c=p[x,y];a+=min(r,g,c)>=225;b+=max(r,g,c)>=235
    return f'{100*a/w/h:.1f}/{100*b/w/h:.1f}'
print({int(m):meas(fr(int(m))) for m in T.split(',')})
L=Z.split(',');o=Image.new('RGB',(2000,500*(-(-len(L)//4))))
for i,q in enumerate(L):
    m,x,y=map(int,q.split(':'));im=fr(m);k=im.width/240;x*=k;y*=k;im=im.crop((int(x-100),int(y-100),int(x+100),int(y+100)));o.paste(im.resize((500,500),3),((i%4)*500,i//4*500))
o.save(S+out,quality=88)
