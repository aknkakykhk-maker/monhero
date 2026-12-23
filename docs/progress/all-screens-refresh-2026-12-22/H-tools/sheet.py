import sys,glob,os
from PIL import Image
out,h=sys.argv[1],int(sys.argv[2]);ims=[]
for f in sys.argv[3:]:
    i=Image.open(f).convert('RGB');ims.append(i.resize((round(i.width*h/i.height),h)))
W=sum(i.width+8 for i in ims);s=Image.new('RGB',(W,h),'white');x=0
for i in ims: s.paste(i,(x,0));x+=i.width+8
s.save(out)
