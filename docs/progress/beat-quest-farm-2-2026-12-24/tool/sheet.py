from PIL import Image
import sys,os
O='/tmp/claude-0/s/961908433211/scratchpad/out/'
def sheet(names,out):
    H=[]
    for s in (390,320,844):
        a=[Image.open(f'{O}m-{n}-{s}.jpg') for n in names];a=[i.resize((i.width//2*10//10,i.height//2)) for i in a];H.append(a)
    top=H[0]+H[1];W=max(sum(i.width+12 for i in top),(844+12)*min(2,len(names)))
    rows=(len(names)+1)//2;c=Image.new('RGB',(W,844+12+rows*402),'white');x=0
    for i in top:c.paste(i,(x,0));x+=i.width+12
    for j,i in enumerate(H[2]):c.paste(i,((j%2)*856,856+(j//2)*402))
    c.save(O+out+'.jpg',quality=86)
for a in sys.argv[1:]:
    o,n=a.split('=');sheet(n.split(','),o)
