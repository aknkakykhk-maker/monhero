import sys
from PIL import Image
R='/home/user/monhero/monster-hero/images/assistant/';O=sys.argv[1]+'/ic/'
L={'myua':(630,292,632,424,.605),'atsu':(375,288,400,620,.57),'kiki':(605,390,607,640,.605),'dra':(191,170,191,336,.52),'momosuke':(265,208,268,384,.585)}
D={('myua','happy'):(-40,8)}
E_=['normal','happy','surprise','troubled','excited','angry','crying','wink']
for n,(ex,ey,cx,s,h) in L.items():
 for e in E_:
  dx,dy=D.get((n,e),(0,0));im=Image.open(R+f'{n}_{e}.webp').convert('RGBA')
  c=Image.new('RGBA',(s,s));c.paste(im,(-round(cx+dx-s/2),-round(ey+dy-s*h)))
  c.convert('RGBa').resize((256,256),Image.LANCZOS).convert('RGBA').save(O+f'{n}_{e}.png')
