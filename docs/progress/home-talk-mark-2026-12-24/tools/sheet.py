import sys
from PIL import Image
out,h,*fs=sys.argv[1:];h=int(h)
im=[Image.open(f).convert('RGB') for f in fs];im=[i.resize((round(i.width*h/i.height),h),Image.LANCZOS) for i in im]
W=sum(i.width+8 for i in im);s=Image.new('RGB',(W,h),'white');x=0
for i in im:s.paste(i,(x,0));x+=i.width+8
s.save(out)
