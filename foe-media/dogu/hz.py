import json,sys
from PIL import Image
S='__S__/';d=S+'st/b1/1-横綱バックナックル';H=json.load(open(d+'/info.json'))['hit']
o=Image.new('RGB',(1980,1320))
for i,m in enumerate((-233,-200,-100,-33,0,300)):
    im=Image.open(f'{d}/{round((H+m)/33.33):05d}.jpg');W=im.width;x=int(W*.61);y=int(im.height*.48)
    o.paste(im.crop((x-200,y-200,x+200,y+200)).resize((660,660),3),(i%3*660,i//3*660))
o.save(S+'zoom.jpg',quality=88)
