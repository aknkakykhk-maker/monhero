import sys
from PIL import Image,ImageDraw
out,w,cols=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);fs=sys.argv[4:]
ims=[Image.open(f) for f in fs];h=round(w*ims[0].height/ims[0].width)
S=Image.new('RGB',(cols*(w+4),-(-len(fs)//cols)*(h+16)),'white');d=ImageDraw.Draw(S)
for k,(f,im) in enumerate(zip(fs,ims)):
    x,y=k%cols*(w+4),k//cols*(h+16);S.paste(im.resize((w,h),Image.LANCZOS),(x,y+14));d.text((x+2,y+1),f.split('/')[-1][:-4],fill='black')
S.save(out,quality=84);print(S.size)
