#!/usr/bin/env python3
# film.js で撮ったコマを、左から「元のまま・案ア・案イ」に並べた動画にする(30コマ/秒・普通の速さ・音は案ア)。当たりの瞬間をそろえる
#   python3 cmp.py <film.js の out> <出力.mp4> 'ライガー「影撃」|Tiger-katana1-2-bow' 'モッチー…|…' …
import json,os,subprocess,sys,tempfile,array
from PIL import Image,ImageDraw,ImageFont
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../../..'));SR=44100;src,out=sys.argv[1:3];T=tempfile.mkdtemp()
font=lambda z:ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',z)
W,H,BAR,TOP=390,620,40,44;n=0;ses=[];cache={};os.makedirs(T+'/f')
def pcm(f):
    if f not in cache:
        r=subprocess.run(['ffmpeg','-loglevel','error','-i',os.path.join(R,'monster-hero',f),'-f','f32le','-ar',str(SR),'-ac','1','-'],capture_output=True);cache[f]=array.array('f',r.stdout)
    return cache[f]
for row in sys.argv[3:]:
    title,tag=row.split('|');C={p:f'{src}/{tag}-{p}' for p in 'oai'};G={p:json.load(open(d+'/segs.json'))[0] for p,d in C.items() if os.path.exists(d+'/segs.json')}
    pre=min(75,max(g['hit'] for g in G.values()));N=pre+max(g['to']-g['hit'] for g in G.values())+4
    head=Image.new('RGB',(W*3+8,BAR+TOP),'#20160f');x=ImageDraw.Draw(head);f=font(26);x.text(((W*3-x.textlength(title,font=f))/2,7),title,font=f,fill='#ffe9a8')
    for i,(p,l) in enumerate([('o','今のまま'),('a','案ア 持つ絵だけ替える'),('i','案イ 見た目の種類の動き' if 'i' in G else '案イ(この技はアと同じ動き)')]):
        g=font(20);x.text((i*(W+4)+(W-x.textlength(l,font=g))/2,TOP+8),l,font=g,fill='#fff')
    for k in range(N):
        o=Image.new('RGB',(W*3+8,BAR+TOP+H),'#000');o.paste(head,(0,0))
        for i,p in enumerate('oai'):
            q=p if p in G else 'a';g=G[q];j=g['hit']-pre+k;a=Image.open(f"{C[q]}/{max(0,min(g['to']-1,j)):05d}.jpg").crop((0,90,390,90+H));o.paste(a if p in G else Image.blend(a,Image.new('RGB',a.size,'#20160f'),.35),(i*(W+4),BAR+TOP))
        o.save(f'{T}/f/{n+k:05d}.jpg',quality=92)
    g=G['a'];ses+=[(n+q[0]-g['hit']+pre,*q[1:]) for q in g['se']];n+=N
A=array.array('f',bytes(4*int(n/30*SR)))
for t,f,db,rate in ses:
    s=pcm(f);k=10**(db/20);o=int(t/30*SR)
    if o<0: continue
    for i in range(max(0,min(int(len(s)/rate),len(A)-o))): A[o+i]+=s[int(i*rate)]*k
p=max((abs(v) for v in A),default=1) or 1
if p>.98: A=array.array('f',(v*.98/p for v in A))
open(T+'/a.f32','wb').write(A.tobytes())
subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate','30','-i',T+'/f/%05d.jpg','-f','f32le','-ar',str(SR),'-ac','1','-i',T+'/a.f32','-vf','format=yuv420p','-c:v','libx264','-crf','23','-preset','medium','-c:a','aac','-b:a','128k','-movflags','+faststart',out],check=True)
print(out,f'{n/30:.1f}秒',f'{os.path.getsize(out)/1e6:.1f}MB')
