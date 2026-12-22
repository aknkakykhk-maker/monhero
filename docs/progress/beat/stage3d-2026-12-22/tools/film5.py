# film5.py 横|縦 … 細さの4つ並べ
import json,os,shutil,bisect,sys
from multiprocessing import Pool
from PIL import Image,ImageDraw,ImageFont
S='/tmp/claude-0/s/044287892989/scratchpad/';P=sys.argv[1]=='縦';O=S+('film5p/' if P else 'film5/')
F=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',24)
V=[('off','いまの月蝕'),('p80','80%'),('p65','65%'),('p50','50%')]
def key0(w,v):return ('y' if P else 'w' if v=='off' else 'x')+w+'_'+v
fr={};key={}
for w in '12':
    for v,_ in V:
        k=key0(w,v);fr[k]=sorted(json.load(open(S+k+'/frames.json'))['frames'],key=lambda f:f['songMs']);key[k]=[f['songMs'] for f in fr[k]]
LAG={'off':0,'p80':15.7,'p65':19.3,'p50':19.1}
def at(w,v,ms):
    k=key0(w,v);ms+=LAG[v];i=min(max(bisect.bisect_left(key[k],ms),0),len(key[k])-1)
    if i and abs(key[k][i-1]-ms)<abs(key[k][i]-ms):i-=1
    return Image.open(S+k+'/'+fr[k][i]['file'])
W,H,B=(480,1038,42) if P else (960,444,44);N=4 if P else 2
def make(w,ms,note=''):
    o=Image.new('RGB',(W*N,(H+B)*(4//N)),(8,8,20));d=ImageDraw.Draw(o)
    for i,(v,name) in enumerate(V):
        x,y=(i%N)*W,(i//N)*(H+B);o.paste(at(w,v,ms).convert('RGB').resize((W,H),1),(x,y+B));d.text((x+W//2,y+B//2),name+(note if i==0 else ''),font=F,fill=(215,215,225) if i==0 else (130,235,255),anchor='mm')
    for x in range(W,W*N,W):d.line([(x,0),(x,(H+B)*2)],fill=(255,255,255),width=2)
    return o
def one(a):
    n,w,ms,note=a;make(w,ms,note).save(O+'%05d.jpg'%n,quality=92)
if __name__=='__main__':
    shutil.rmtree(O,ignore_errors=True);os.makedirs(O);J=[]
    def seg(w,a,b,rate,note=''):
        for i in range(int((b-a)/1000*30/rate)):J.append((len(J),w,a+i*1000/30*rate,note))
    n='（1/2の速さ）'
    seg('2',65000,75000,1);seg('1',18500,22000,1);seg('2',70000,72500,.5,n);seg('1',18700,20200,.5,n)
    with Pool(4) as p:p.map(one,J,8)
    print(len(J))
