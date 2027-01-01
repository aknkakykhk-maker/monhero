# 技を1本ずつ短くつないだ動画(本物の試合の画面・音つき・縦390の1.5倍)。上の帯に、技の名前・ランク・どちらの版かの字を入れる。コマは bout-shoot.js の --techs で撮る
#   python3 bout-clip-film.py <出す.mp4> <台本.json> <作業用のフォルダ>
#   台本: [{ "name": 技, "sub": 名前の右の字("ランク2"・"キュービ ランク1" など), "cuts": [{ "dir": コマのフォルダ, "lab": "公開中", "on": 0|1(1 = 黄の字), "from": -300, "to": 700, "i0": コマを途中から撮った時の、はじめの番号 }…] }…](from・to は当たりからの ms)
import json,os,re,subprocess,sys,numpy as np
from PIL import Image,ImageDraw,ImageFont
R=os.path.abspath(os.path.dirname(__file__)+'/../../../monster-hero')+'/';OUT,PLAN,F=sys.argv[1:4];SR=44100;FPS=30;B='/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf';os.makedirs(F,exist_ok=True);C={};n=0;A=[]
AT=[round(-950+i*1000/30) for i in range(84)];T=lambda s:ImageFont.truetype(B,s)
for f in os.listdir(F):os.remove(F+'/'+f)
def snd(f):
    if f not in C:C[f]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',R+f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
    return C[f]
def sounds(I,k):
    seg=[[]]
    for x in I['se']:
        if seg[-1] and x[0]<seg[-1][-1][0]-1500:seg.append([])
        seg[-1].append(x)
    return seg[k] if k<len(seg) else []
for g in json.load(open(PLAN)):
    name=g['name'];key=re.sub(r'[^\wー・]','_',name)
    for c in g['cuts']:
        d=c['dir'];I=json.load(open(d+'/info.json'));k=[t['name'] for t in I['times']].index(name);tm=I['times'][k];lo,hi=c.get('from',-950),c.get('to',1830);ix=[i for i,t in enumerate(AT) if lo-1<=t<=hi+1];x=np.zeros(int(len(ix)/FPS*SR));t0=AT[ix[0]]
        for t,f,db,rate in sounds(I,k):
            if 'crowd' in f:continue
            a=int((t-tm['abs']-t0)/1000*SR)
            if a<-SR*3 or a>=len(x):continue
            y=snd(f);y=np.interp(np.arange(0,len(y),rate),np.arange(len(y)),y)*10**(db/20)
            if a<0:y=y[-a:];a=0
            y=y[:max(0,len(x)-a)];x[a:a+len(y)]+=y
        m=min(1500,len(x)//4);x[:m//3]*=np.linspace(0,1,m//3);x[-m:]*=np.linspace(1,0,m);A.append(x)
        P={int(re.findall(r'-(\d+)\.jpg',f)[0]):f for f in os.listdir(d) if f.endswith('.jpg') and f.split('-',1)[1].rsplit('-',1)[0]==key}
        for i in ix:
            im=Image.open(d+'/'+P[i-c.get('i0',0)]).convert('RGB').resize((584,1264),Image.LANCZOS);o=Image.new('RGB',(584,1348),(22,16,32));o.paste(im,(0,84));q=ImageDraw.Draw(o);s=34
            while q.textlength(name,T(s))>375:s-=1
            q.text((16,8),name,font=T(s),fill=(255,255,255));q.text((16,50),g['sub'],font=T(25),fill=(150,220,255));col=(255,226,110) if c.get('on') else (196,196,208);w=q.textlength(c['lab'],T(30));q.text((568-w,26),c['lab'],font=T(30),fill=col,stroke_width=1,stroke_fill=col);o.save(f'{F}/{n:05d}.jpg',quality=92);n+=1
y=np.tanh(np.concatenate(A)*1.5);subprocess.run(['ffmpeg','-v','error','-y','-framerate','30','-i',F+'/%05d.jpg','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf',os.environ.get('CRF','25'),'-preset','medium','-c:a','aac','-b:a','128k','-shortest','-movflags','+faststart',OUT],input=y.astype(np.float32).tobytes(),check=True);print(os.path.basename(OUT),round(n/30,1),'秒',os.path.getsize(OUT)//1024,'KB')
