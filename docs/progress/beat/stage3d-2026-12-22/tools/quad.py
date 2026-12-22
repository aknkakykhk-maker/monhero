# quad.py 出力 組 songMs [切り抜き x0 y0 x1 y1(0〜1)] … off/p80/p65/p50 を2×2(横)か4列(縦)で
import sys,json
from PIL import Image
S='/tmp/claude-0/s/044287892989/scratchpad/';o,w,t=sys.argv[1],sys.argv[2],float(sys.argv[3]);c=[float(x) for x in sys.argv[4:8]] or [0,0,1,1]
im=[]
for v in('off','p80','p65','p50'):
    k=(w.replace('x','w') if v=='off' and w[0]=='x' else w)+'_'+v;f=min(json.load(open(S+k+'/frames.json'))['frames'],key=lambda f:abs(f['songMs']-t));print(v,round(f['songMs']-t,1))
    a=Image.open(S+k+'/'+f['file']).convert('RGB');W,H=a.size;im.append(a.crop((int(W*c[0]),int(H*c[1]),int(W*c[2]),int(H*c[3]))))
W,H=im[0].size;n=2 if W>H else 4
b=Image.new('RGB',(W*n,H*(4//n)))
for i,a in enumerate(im):b.paste(a,((i%n)*W,(i//n)*H))
b.thumbnail((2000,2000));b.save(S+o);print(b.size)
