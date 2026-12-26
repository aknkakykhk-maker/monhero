import sys,os
from PIL import Image
D='/tmp/bq/pd/'; W=sys.argv[1]; side=len(sys.argv)>2; L=[]
for a in ['1-hanashi','2-kachi','3-boss','4-kekka','5-make']:
    try: A=[Image.open(f'{D}{n}-{a}-{W}.png').convert('RGB') for n in ('mae','ato')]
    except Exception as e: print(a,e); continue
    w,h=A[0].size; im=Image.new('RGB',(w*2+12,h) if side else (w,h*2+12),'white'); im.paste(A[0],(0,0)); im.paste(A[1],(w+12,0) if side else (0,h+12)); im.save(f'{D}c-{a}-{W}.png'); L.append(A)
w,h=L[0][0].size; im=Image.new('RGB',((w+16)*len(L),h*2+16),'red')
for i,A in enumerate(L):
    for k in (0,1): im.paste(A[k],(i*(w+16),k*(h+16)))
im.save(f'{D}all-{W}.png'); print(im.size)
