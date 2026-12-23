import sys
from PIL import Image
o,cols,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);F=sys.argv[4:]
I=[Image.open(f).convert('RGB') for f in F];I=[i.resize((round(i.width*h/i.height),h)) for i in I]
rows=[I[i:i+cols] for i in range(0,len(I),cols)];W=max(sum(i.width+6 for i in r) for r in rows);T=Image.new('RGB',(W,(h+6)*len(rows)))
for y,r in enumerate(rows):
  x=0
  for i in r:T.paste(i,(x,y*(h+6)));x+=i.width+6
T.save(o)
