import sys,glob,os
from PIL import Image,ImageDraw
out,h,files=sys.argv[1],int(sys.argv[2]),sys.argv[3:]
im=[Image.open(f).convert('RGB') for f in files]; im=[i.resize((round(i.width*h/i.height),h)) for i in im]
cols=int(os.environ.get('COLS','6')); w=max(i.width for i in im)+6; rows=(len(im)+cols-1)//cols
s=Image.new('RGB',(w*cols,(h+20)*rows),'white'); d=ImageDraw.Draw(s)
for n,(i,f) in enumerate(zip(im,files)):
  x,y=n%cols*w,n//cols*(h+20); s.paste(i,(x,y+18)); d.text((x+2,y+3),f.split('/')[-3]+'/'+f.split('/')[-2]+'/'+os.path.basename(f),fill='red')
s.save(out,quality=85); print(s.size)
