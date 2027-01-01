# 前と後を技ごとに続けて見せる動画(本物の試合の画面・音つき・縦)。コマは bout-shoot.js の --techs で撮る。前は --old <前の技のファイル> を付けて撮る
#   AT=$(python3 -c "print(' '+','.join(str(round(-950+i*1000/30)) for i in range(84)))"); node bout-shoot.js <後> --techs Golem:0-4 --at "$AT" --dpr 2
#   python3 bout-pair-film.py <出す.mp4> <前のコマのフォルダ> <後のコマのフォルダ> <作業用のフォルダ> でこぴん,キック,…
import json,os,subprocess,sys,re,numpy as np
from PIL import Image,ImageDraw,ImageFont
R=os.path.abspath(os.path.dirname(__file__)+'/../../../monster-hero')+'/';OUT,OLD,NEW,TMP=sys.argv[1:5];SR=44100;FPS=30;PRE=950;B='/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf'
N=sys.argv[5].split(',');F=TMP;os.makedirs(F,exist_ok=True);C={};n=0;A=[]
def snd(f):
    if f not in C:C[f]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',R+f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
    return C[f]
for name in N:
    for v,lab,col in((OLD,'前',(190,190,200)),(NEW,'後',(255,226,110))):
        d=v;I=json.load(open(d+'/info.json'));k=[t['name'] for t in I['times']].index(name);tm=I['times'][k]
        se=I['se'];seg=[[]]
        for x in se:
            if seg[-1] and x[0]<seg[-1][-1][0]-1500:seg.append([])
            seg[-1].append(x)
        L=seg[k];x=np.zeros(int(84/FPS*SR))
        for t,f,db,rate in L:
            if 'crowd' in f:continue
            y=snd(f);y=np.interp(np.arange(0,len(y),rate),np.arange(len(y)),y)*10**(db/20);a=int((t-tm['abs']+PRE)/1000*SR)
            if a<0:continue
            y=y[:max(0,len(x)-a)];x[a:a+len(y)]+=y
        x[-2000:]*=np.linspace(1,0,2000);A.append(x);w=x[int(PRE/1000*SR):][:int(.35*SR)];print(name,lab,len(L),'山 %.2f 当たり %.1f dB'%(abs(x).max(),20*np.log10(np.sqrt((w**2).mean())+1e-9)))
        P=sorted([f for f in os.listdir(d) if f.endswith('.jpg') and f.split('-')[1]==name],key=lambda f:int(re.findall(r'-(\d+)\.jpg',f)[0]))
        for p in P:
            im=Image.open(d+'/'+p).convert('RGB');im=im.resize((585,1266),Image.LANCZOS);o=Image.new('RGB',(im.width,im.height+70),(22,16,32));o.paste(im,(0,70));q=ImageDraw.Draw(o);q.text((18,14),name,font=ImageFont.truetype(B,38),fill=(255,255,255));q.text((im.width-70,10),lab,font=ImageFont.truetype(B,46),fill=col,stroke_width=1,stroke_fill=col);o.save(f'{F}/{n:05d}.jpg',quality=93);n+=1
y=np.tanh(np.concatenate(A)*1.5);subprocess.run(['ffmpeg','-v','error','-y','-framerate','30','-i',F+'/%05d.jpg','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p','-c:v','libx264','-crf','25','-preset','medium','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',OUT],input=y.astype(np.float32).tobytes(),check=True);print(n/30,'秒',os.path.getsize(OUT)//1024,'KB')
