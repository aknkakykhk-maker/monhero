import sys
from PIL import Image
D='/tmp/bq/ph/'; W=sys.argv[1]; side=len(sys.argv)>2
for a in ['1-mikata','2-kouka','3-teki','4-meyasu','5-goukei']:
    A=[Image.open(f'{D}{n}-{a}-{W}.png').convert('RGB') for n in ('mae','ato')]; w,h=A[0].size
    im=Image.new('RGB',(w*2+12,h) if side else (w,h*2+12),'white'); im.paste(A[0],(0,0)); im.paste(A[1],(w+12,0) if side else (0,h+12)); im.save(f'{D}c-{a}-{W}.png')
