# strip.py 出力 組 ms… 上=いま 下=p65 を横に並べる
import sys,json
from PIL import Image
S='/tmp/claude-0/s/044287892989/scratchpad/';w=sys.argv[2];ts=[float(x) for x in sys.argv[3:]];o=None
ts0=ts
for r,(k,l) in enumerate(((w+'_off',0),(w+'_p65',19))):
    fr=json.load(open(S+k+'/frames.json'))['frames']
    for i,t in enumerate(ts):
        a=Image.open(S+k+'/'+min(fr,key=lambda f:abs(f['songMs']-t-l))['file']).convert('RGB');W,H=a.size;a=a.crop((0,int(H*.1),W,int(H*.75)));a=a.resize((330,int(330*a.size[1]/a.size[0])))
        if o is None:o=Image.new('RGB',(330*len(ts),a.size[1]*2))
        o.paste(a,(i*330,r*a.size[1]))
o.save(S+sys.argv[1]);print(o.size)
