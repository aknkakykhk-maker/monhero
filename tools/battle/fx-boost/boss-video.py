# ほかのボスの必殺技(boss-shoot.js の now と new)を、左右に並べて同時に流す。音は新しい方。 python3 boss-video.py <作業> <出す先.mp4> [音の表 fx-sounds.js と audio/ がある所(ボスの音だけ、そちらに替える)]
# 環境変数: SOLO=1 新しい方だけ / BIG=1 1枚を 780×1688(縦390の画素2倍)で / IDS=敵,… / LBL=左の見出し / CRF=画質
import sys,json,os,subprocess,shutil
from PIL import Image,ImageDraw,ImageFont
ENV=os.environ;SOLO='SOLO' in ENV;W,OUT=sys.argv[1:3];R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../..'));w,h,T,G,F=(780,1688,0,0,30) if 'BIG' in ENV else (460,996,60,20,30);f1=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',27)
L='Kawazumo Metalner Inari Koinobori Delpiero Dokudoku Lamia Nyarlathotep Splatter Jack Pumpkin Santa Moo'.split();L=ENV['IDS'].split(',') if 'IDS' in ENV else L;A9=os.path.abspath(sys.argv[3]) if len(sys.argv)>3 else None;K9=36 if A9 else 6 # 新しい音は余韻が長いので、1体の間を足す
T9=json.loads(subprocess.check_output(['node','-e',f"const T=require('{A9}/fx-sounds.js');console.log(JSON.stringify(Object.fromEntries(Object.keys(T.BOSS).map(k=>[k,T.list('BOSS',k)]))))"])) if A9 else {}
D=f'{W}/v';shutil.rmtree(D,ignore_errors=True);os.makedirs(D);n=0;se=[]
for i in L:
    B=json.load(open(f'{W}/boss-{i}-new.json'));A=B if SOLO else json.load(open(f'{W}/boss-{i}-now.json'));B['se']=(T9[i]+[x for x in B['se'] if x[0]>=1450]) if A9 else B['se'];se+=[(n/F+t/1000,s,g) for t,s,g in B['se']]
    for k in range(B['n']+K9):
        o=Image.new('RGB',((w,h) if SOLO else (w*2+G*3,h+T+G)),(16,18,30));d=ImageDraw.Draw(o)
        for b,(m,J,l) in enumerate(([] if SOLO else [('now',A,ENV.get('LBL','いま')+'・'+B['mon'])])+[('new',B,'新しい・'+B['name'])]):
            x=G+b*(w+G);o.paste(Image.open(f'{W}/boss-{i}-{m}/{min(J["n"]-1,k):05d}.jpg').resize((w,h),Image.LANCZOS),(x,T));T and d.text((x+w/2,T/2),l,font=f1,fill=(255,226,120),anchor='mm',stroke_width=1,stroke_fill=(255,226,120))
        o.save(f'{D}/{n:05d}.jpg',quality=92);n+=1
c=['ffmpeg','-v','error','-y','-framerate',str(F),'-i',f'{D}/%05d.jpg'];q=[]
for i,(t,s,g) in enumerate(se):
    if s=='thump':c+=['-f','lavfi','-i','aevalsrc=sin(2*PI*(48*t+4*(1-exp(-22*t))))*exp(-11*t)*0.8:d=0.34:s=44100']
    else:
        p=f'{A9}/{s}' if A9 and os.path.exists(f'{A9}/{s}') else f'{R}/monster-hero/{s}'
        if s.startswith('@'):
            import glob;p=next(iter(glob.glob(f'{R}/tools/art-sources/**/{s.split("/")[-1]}',recursive=True)),None)
        c+=['-i',p] if p and os.path.exists(p) else ['-f','lavfi','-i','anullsrc=d=0.1']
    q.append(f'[{i+1}:a]atrim=0:3.1,volume={g},adelay={int(t*1000)}:all=1[a{i}]')
q.append(''.join(f'[a{i}]' for i in range(len(se)))+f'amix=inputs={len(se)}:normalize=0,alimiter=limit=.8:level=disabled,apad[o]')
subprocess.run(c+['-filter_complex',';'.join(q),'-map','0:v','-map','[o]','-t',str(n/F),'-c:v','libx264','-crf',ENV.get('CRF','25'),'-preset','slow','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart',OUT],check=True);print(n/F,'秒',os.path.getsize(OUT)//1024,'KB')
