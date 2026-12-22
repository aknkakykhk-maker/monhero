# shot.sh <名前> <撮る道具の引数…> : 録画して、場面の間だけ毎秒20こまで並べる
O=${OO:-/tmp/claude-0/s/769677767138/scratchpad/bqv2}; d=$1; shift; mkdir -p $O/$d
cd /home/user/monhero; timeout 100 node tools/mode/beat-quest-polish-battle-shoot.js --out $O/$d --mode new --video --scale 2 "$@" 2>&1 | tail -1 | cut -c1-260
python3 - $O/$d <<'P'
import subprocess,sys,os
from PIL import Image,ImageStat
d=sys.argv[1];v=[f for f in os.listdir(d) if f.endswith('.mp4')][0]
W,H=195,422;raw=subprocess.run(['ffmpeg','-loglevel','error','-i',f'{d}/{v}','-vf',f'fps=20,scale={W}:{H}','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout;n=W*H*3
import json
Z=json.load(open([f'{d}/{f}' for f in os.listdir(d) if f.startswith('scenes')][0]));T=len(raw)//n
G=[[(k,Image.frombytes('RGB',(W,H),raw[k*n:(k+1)*n])) for k in range(int(Z[a]*20),min(T,int((Z[a+1] if a+1<len(Z) else T/20)*20)))] for a in range(0,len(Z),2)]
for k,g in enumerate(G):
    g=g[::2] if len(g)>45 else g
    o=Image.new('RGB',(W*13,H*((len(g)+12)//13)))
    for a,(i,im) in enumerate(g): o.paste(im,(W*(a%13),H*(a//13)))
    o.save(f'{d}/s{k}.jpg',quality=85)
print(len(G),[len(g) for g in G])
P
