# see.sh name "list" times [size] [extra]
SP=/tmp/claude-0/s/022550134711/scratchpad; cd /home/user/monhero; export NODE_PATH=$PWD/tools/node_modules
n=$1; l=$2; t=${3:--330,-90,0,110,260,430,560}; s=${4:-390x844}; shift 4
node tools/mode/beat-quest-arm-all-peek.js --out $SP/$n.full.jpg --list "$l" --at $t --crop all --size $s --dens 1.3 --cell ${CELL:-600} --jobs ${JOBS9:-3} "$@"
python3 - $SP/$n ${CELL:-600} ${Y0:-0.36} ${Y1:-0.73} ${PER:-6} <<'P'
import sys
from PIL import Image
n,c,a,b,per=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]),float(sys.argv[4]),int(sys.argv[5])
im=Image.open(n+'.full.jpg');R=im.size[1]//c;h=int(c*(b-a))
import math
for k in range(math.ceil(R/per)):
    rs=range(k*per,min(R,(k+1)*per));o=Image.new('RGB',(im.size[0],len(rs)*(h+20)),'black')
    for j,r in enumerate(rs):
        o.paste(im.crop((0,r*c,im.size[0],r*c+20)).convert('RGB'),(0,j*(h+20)));o.paste(im.crop((0,int(r*c+c*a),im.size[0],int(r*c+c*a)+h)),(0,j*(h+20)+20))
    o.save(f'{n}-{k}.jpg',quality=82)
print(math.ceil(R/per),'枚')
P
