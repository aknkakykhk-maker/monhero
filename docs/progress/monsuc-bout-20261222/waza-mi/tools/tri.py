import sys
from PIL import Image
import os;S=os.environ['WAZA_TMP']+'/';I=[Image.open(S+f) for f in sys.argv[1:]]
R=Image.new('RGB',(sum(i.width for i in I),max(i.height for i in I)));x=0
for i in I:R.paste(i,(x,0));x+=i.width
R.crop((0,0,R.width,R.height//2)).save(S+'c1.jpg');R.crop((0,R.height//2,R.width,R.height)).save(S+'c2.jpg')
