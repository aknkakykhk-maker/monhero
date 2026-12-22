import json,os,shutil,bisect
from multiprocessing import Pool
from PIL import Image,ImageDraw,ImageFont
S='/tmp/claude-0/s/044287892989/scratchpad/';F=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',26)
V=[('v0','いま(本番)'),('v1','案1 刃'),('v2','案2 月の輪'),('v3','案3 道のふち')]
fr={v:sorted(json.load(open(S+v+'/frames.json'))['frames'],key=lambda f:f['songMs']) for v,_ in V};key={v:[f['songMs'] for f in fr[v]] for v in fr}
def at(v,ms):
    i=min(max(bisect.bisect_left(key[v],ms),0),len(key[v])-1)
    if i and abs(key[v][i-1]-ms)<abs(key[v][i]-ms):i-=1
    return Image.open(S+v+'/'+fr[v][i]['file']).convert('RGB')
W,H,B=480,1038,42
def sheet(ms):
    o=Image.new('RGB',(W*4,H+B),(8,8,20));d=ImageDraw.Draw(o)
    for i,(v,n) in enumerate(V):
        o.paste(at(v,ms).resize((W,H),1),(i*W,B));d.text((i*W+W//2,B//2),n,font=F,fill=(215,215,225) if i==0 else (130,235,255),anchor='mm')
        if i:d.line([(i*W,0),(i*W,H+B)],fill=(255,255,255),width=2)
    return o
def one(n):
    ms=36000+n*1000/30;sheet(ms).save(S+'film6/%05d.jpg'%n,quality=92)
    for v in('v1','v2','v3'):at(v,ms).resize((624,1350),1).save(S+'film6/%s-%05d.jpg'%(v,n),quality=92)
if __name__=='__main__':
    shutil.rmtree(S+'film6',ignore_errors=True);os.makedirs(S+'film6')
    with Pool(4) as p:p.map(one,range(447),8)
    D='/home/user/monhero/docs/progress/beat/hud-look-2026-12-22/'
    for i,ms in enumerate((41000,44100)):sheet(ms).save(D+'still-%d-play.jpg'%(i+1),quality=88)
