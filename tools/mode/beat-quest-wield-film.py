#!/usr/bin/env python3
# --se=0.1 … 効果音の口の大きさ / --bgm=audio/曲.mp3,始まりの秒,大きさ … 曲も入れる(どちらも設定の音量から mhVolumeCurve で出した数を渡す)
# beat-quest-wield-shots.js --film で撮ったコマを、見出しと音つきの1本の動画にする(30コマ/秒)
#   python3 tools/mode/beat-quest-wield-film.py 出力.mp4 '<フォルダ>|場面=見出し|場面=見出し' …
import json,os,subprocess,sys,tempfile,array
from PIL import Image,ImageDraw,ImageFont
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));F=ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',34);SR=44100;BAR=84
MIX=dict(a[2:].split('=',1) for a in sys.argv[1:] if a.startswith('--'));sys.argv=[a for a in sys.argv if not a.startswith('--')]
out=sys.argv[1];T=tempfile.mkdtemp();lst=[];ses=[];n=0;cache={}
for a in sys.argv[2:]:
    d,*t=a.split('|');t=dict(x.split('=',1) for x in t)
    for g in json.load(open(d+'/segs.json')):
        w=Image.open(f"{d}/{g['from']:05d}.jpg").width;b=Image.new('RGB',(w,BAR),'#20160f');x=ImageDraw.Draw(b);s=t.get(g['sc'],'');x.text(((w-x.textlength(s,font=F))/2,22),s,font=F,fill='#ffe9a8');bp=f'{T}/b{len(lst)}.png';b.save(bp)
        lst.append((d,g['from'],g['to']-g['from'],bp));ses+=[(n+(q[0]-g['from']),*q[1:]) for q in g['se']];n+=g['to']-g['from']
def pcm(f):
    if f not in cache:
        r=subprocess.run(['ffmpeg','-loglevel','error','-i',os.path.join(R,'monster-hero',f),'-f','f32le','-ar',str(SR),'-ac','1','-'],capture_output=True);cache[f]=array.array('f',r.stdout)
    return cache[f]
A=array.array('f',bytes(4*int(n/30*SR)))
for t,f,db,rate in ses:
    s=pcm(f);k=10**(db/20);o=max(0,int(t/30*SR))
    if not s: print('音が無い',f);continue
    for i in range(min(int(len(s)/rate),len(A)-o)): A[o+i]+=s[int(i*rate)]*k
G=float(MIX.get('se',1))
if G!=1: A=array.array('f',(v*G for v in A))
if 'bgm' in MIX:
    f,at,g=MIX['bgm'].split(',');s=pcm(f);o=int(float(at)*SR);g=float(g)
    for i in range(min(len(A),len(s)-o)): A[i]+=s[o+i]*g
p=max(abs(v) for v in A) or 1
if p>.98: A=array.array('f',(v*.98/p for v in A))
open(T+'/a.f32','wb').write(A.tobytes())
parts=[]
for i,(d,a,c,b) in enumerate(lst):
    q=f'{T}/p{i}.mp4';parts.append(q)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate','30','-start_number',str(a),'-i',d+'/%05d.jpg','-i',b,'-filter_complex',f'[0:v]crop=trunc(iw/2)*2:trunc(ih/2)*2,pad=iw:ih+{BAR}:0:{BAR}[v];[v][1:v]overlay=0:0,format=yuv420p','-frames:v',str(c),'-c:v','libx264','-crf','21','-preset','medium',q],check=True)
open(T+'/l.txt','w').write('\n'.join(f"file '{q}'" for q in parts))
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',T+'/l.txt','-f','f32le','-ar',str(SR),'-ac','1','-i',T+'/a.f32','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',out],check=True)
print(out,f'{n/30:.1f}秒',f'{os.path.getsize(out)/1e6:.1f}MB',f'音{len(ses)}個 山{p:.2f}')
