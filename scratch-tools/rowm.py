import sys
from PIL import Image
d=sys.argv[1];A=[int(x) for x in sys.argv[2].split(',')];o=Image.new('RGB',(195*13,422*len(A)))
for i,a in enumerate(A):
    im=Image.open(f'{d}/s{i}.jpg');n=im.height//422*13
    for k in range(13):
        q=a+k
        if q<n:o.paste(im.crop((195*(q%13),422*(q//13),195*(q%13)+195,422*(q//13)+422)),(195*k,422*i))
o.save(f'{d}/m.jpg',quality=86)
