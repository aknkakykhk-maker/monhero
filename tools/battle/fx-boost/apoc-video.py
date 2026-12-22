# apoc-shoot.js のコマを、いま → 新しい(音つき) → とちゅうで押した時 → 動きを減らす設定 → EXスキル3体 の順にまとめる。 python3 apoc-video.py <作業> <出す先.mp4> <EXスキルの作業(excut-shoot.js)>
import sys,json,os,subprocess,shutil
from PIL import Image,ImageDraw,ImageFont
W,OUT=sys.argv[1:3];R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../..'));w,h,T,G,F=520,1126,64,20,30
ft='/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf';f1=ImageFont.truetype(ft,30)
X=sys.argv[3];MON=[('Golem','ゴーレム'),('KenshiMocchi','剣士モッチー'),('Yaobikuni','ヤオビクニ')]
J={m:json.load(open(f'{W}/{m}.json')) for m in('now','new','skip','calm')};J.update({f'ex-{a}-{v}':json.load(open(f'{X}/ex-{a}-{v}.json')) for a,_ in MON for v in('now','new')})
fr=lambda m,k:Image.open(f'{X if m.startswith("ex-") else W}/{m}/{max(0,min(J[m]["n"]-1,k)):05d}.jpg').resize((w,h),Image.LANCZOS)
D=f'{W}/v';shutil.rmtree(D,ignore_errors=True);os.makedirs(D);n=0;se=[]
def put(a,b,la,lb,da=1,db=1):
    global n;o=Image.new('RGB',(w*2+G*3-(G*3)%2,h+T+G),(16,18,30));d=ImageDraw.Draw(o)
    for i,(im,l,k) in enumerate([(a,la,da),(b,lb,db)]):
        x=G+i*(w+G)
        if im is not None:o.paste(im if k==1 else Image.eval(im,lambda v:int(v*k)),(x,T))
        d.text((x+w/2,T/2),l,font=f1,fill=(255,226,120) if k==1 else (120,124,150),anchor='mm',stroke_width=1,stroke_fill=(255,226,120) if k==1 else (120,124,150))
    o.save(f'{D}/{n:05d}.jpg',quality=93);n+=1
def snd(m): c=J[m].get('cut',0);se.extend([(n/F+a/1000,s,g,o/1000,c/1000 if c and a==0 else 0) for a,s,g,o in J[m]['se']])
A,B='いま','新しい';z=fr('new',26)
snd('now');[put(fr('now',k),z,A,B,1,.18) for k in range(J['now']['n'])];e=fr('now',99999)
snd('new');[put(e,fr('new',k),A,B,.3,1) for k in range(J['new']['n'])];[put(e,fr('new',99999),A,B,.3,1) for _ in range(20)]
C,E='とちゅうで押した時','動きを減らす設定';z=fr('calm',40)
snd('skip');[put(fr('skip',k),z,C,E,1,.18) for k in range(J['skip']['n'])];e=fr('skip',99999);snd('calm');[put(e,fr('calm',k),C,E,.3,1) for k in range(J['calm']['n'])]
# EXスキル: いま → 新しい。音は今ある効果音の重ね(いまの側は、本番ではその場で作る音なので入れていない)
R9='audio/se-ms-cut-rise.mp3';SX={'Golem':[(0,R9,.8),(150,'audio/se-bt-fire-big.mp3',.5),(600,'audio/se-bt-fire-big.mp3',1),(600,'thump',2),(1440,'audio/se-bt-magic-cast.mp3',.6)],'KenshiMocchi':[(0,R9,.8),(290,'audio/se-bt-blade-1.mp3',1),(420,'audio/se-bt-blade-3.mp3',1),(1200,'audio/se-bt-blade-2.mp3',1),(1440,'audio/se-bt-magic-cast.mp3',.6)],'Yaobikuni':[(0,R9,.7),(200,'audio/se-bt-magic-cast.mp3',.6),(670,'audio/se-raid-bell.mp3',.9),(1040,'audio/se-bt-holy-hit.mp3',.8),(1440,'audio/se-bt-magic-cast.mp3',.6)]}
for a,ja in MON:
    p,q=f'ex-{a}-now',f'ex-{a}-new';la,lb=f'いま・{ja}',f'新しい・{J[q]["name"]}';z=fr(q,0)
    [put(fr(p,k),z,la,lb,1,.3) for k in range(52)];e=fr(p,53);se.extend([(n/F+t/1000,s,g,0,0) for t,s,g in SX[a]]);[put(e,fr(q,k),la,lb,.3,1) for k in range(54)];[put(e,fr(q,53),la,lb,.3,1) for _ in range(8)]
c=['ffmpeg','-v','error','-y','-framerate',str(F),'-i',f'{D}/%05d.jpg'];q=[]
for i,(t,s,g,o,cut) in enumerate(se):
    p=s if os.path.exists(f'{R}/{s}') else f'monster-hero/{s}';c+=['-f','lavfi','-i','aevalsrc=sin(2*PI*(48*t+4*(1-exp(-22*t))))*exp(-11*t)*0.8:d=0.34:s=44100'] if s=='thump' else ['-ss',str(o),'-i',f'{R}/{p}'];q.append(f'[{i+1}:a]'+(f'atrim=0:{cut},' if cut else '')+f'volume={g},adelay={int(t*1000)}:all=1[a{i}]')
q.append(''.join(f'[a{i}]' for i in range(len(se)))+f'amix=inputs={len(se)}:normalize=0,alimiter=limit=.8:level=disabled,apad[o]')
subprocess.run(c+['-filter_complex',';'.join(q),'-map','0:v','-map','[o]','-t',str(n/F),'-c:v','libx264','-crf','24','-preset','slow','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart',OUT],check=True);print(n/F,'秒',os.path.getsize(OUT)//1024,'KB',[(round(a,2),b.split('/')[-1]) for a,b,*_ in se])
