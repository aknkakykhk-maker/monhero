# 見本の動画を作る。コマは beat-quest-fx-foe-sheet.js --steps(old/bad/good/short/none の5組)。
#   python3 -I make-video.py <コマの置き場> <出力.mp4>
import json,os,sys,subprocess,glob,tempfile
from PIL import Image,ImageDraw,ImageFont
V,OUT=sys.argv[1:3]; ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..')); F='/usr/share/fonts/truetype/fonts-japanese-gothic.ttf'
FPS=30; W,H=360,780; T=tempfile.mkdtemp(); n=0; t=0.0; snd=[]
E=['1-横綱ドラゴンパンチ','7-大太鼓の一打','10-掌打']
def clip(k,e):
    d=f'{V}/{k}/{e}'; return sorted(glob.glob(d+'/*.jpg')), json.load(open(d+'/info.json'))
def seg(cells,voice,pre):  # cells=[(題,組,話)] 当たりの瞬間でそろえる
    global n,t
    C=[(ti,)+clip(k,e) for ti,k,e in cells]; h=max(c[2]['hit'] for c in C) if pre else 0
    off=[(h-c[2]['hit'])/1000 for c in C]; L=max(o+len(c[1])/FPS for o,c in zip(off,C))+.25
    f=ImageFont.truetype(F,24)
    for i in range(int(L*FPS)):
        im=Image.new('RGB',(W*3,H+44),(20,16,28)); d=ImageDraw.Draw(im)
        for j,(ti,fr,inf) in enumerate(C):
            k=min(len(fr)-1,max(0,i-int(off[j]*FPS))); im.paste(Image.open(fr[k]).convert('RGB').resize((W,H)),(j*W,44)); on=voice in(j,-1)
            d.text((j*W+12,9),ti,font=f,fill=(255,220,90) if on else (190,190,200))
            if on: d.rectangle([j*W,40,j*W+W-3,43],fill=(255,210,60))
        im.save(f'{T}/{n:05d}.jpg',quality=90); n+=1
    for j,c in enumerate(C):
        if voice in(j,-1): snd.extend((t+off[j]+s[0]/1000,s[1],s[2],(s[3] if len(s)>3 else 1) or 1) for s in c[2]['se'])
    t+=int(L*FPS)/FPS
for e in E:
    for v in (1,2): seg([('前(どちらも同じ)','old',e),('今・防げなかった','bad',e),('今・みごとに防いだ','good',e)],v,True)
for e in E: seg([('ふつう','good',e),('短く','short',e),('なし','none',e)],1,False)
a=['ffmpeg','-y','-loglevel','error','-framerate',str(FPS),'-i',T+'/%05d.jpg']; fl=[]
for i,(at,s,db,r) in enumerate(snd):
    a+=['-i',os.path.join(ROOT,'monster-hero',s)]; fl.append(f'[{i+1}:a]aresample=44100,asetrate={int(44100*r)},aresample=44100,volume={db}dB,adelay={int(max(0,at)*1000)}:all=1[a{i}]')
fl.append(''.join(f'[a{i}]' for i in range(len(snd)))+f'amix=inputs={len(snd)}:normalize=0:duration=longest,apad[o]')
subprocess.run(a+['-filter_complex',';'.join(fl),'-map','0:v','-map','[o]','-t',str(t),'-c:v','libx264','-crf','25','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart',OUT],check=True); print(round(t,1),'秒',len(snd),'音')
