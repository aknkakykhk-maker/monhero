# st.py <dir> <out.jpg> <cols> <ms,ms,...> [width]: --steps のコマから、当たりを0とした時刻のコマを並べる
import sys,json,os
from PIL import Image,ImageDraw
d,out,cols,ms=sys.argv[1],sys.argv[2],int(sys.argv[3]),[int(x) for x in sys.argv[4].split(',')];w=int(sys.argv[5]) if len(sys.argv)>5 else 260
j=json.load(open(d+'/info.json'));n=j['frames'];hit=j['hit'];st=j['start']
ims=[]
for m in ms:
    i=max(0,min(n-1,round((hit+m)/33.33)));im=Image.open(f'{d}/{i:05d}.jpg');im=im.resize((w,int(im.height*w/im.width)),1);ImageDraw.Draw(im).text((4,im.height-14),f'{m}ms',fill='yellow');ims.append(im)
h=ims[0].height;r=-(-len(ims)//cols);o=Image.new('RGB',(cols*w,r*h))
for k,im in enumerate(ims):o.paste(im,((k%cols)*w,(k//cols)*h))
o.save(out,quality=88);print(o.size,{k:j[k] for k in('frames','start','hit')})
