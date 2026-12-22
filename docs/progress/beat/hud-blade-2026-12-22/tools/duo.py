# 2つの撮影を左右に並べた動画: duo.py 出力 高さ '[["左フォルダ","右フォルダ","区間","t|song",a,b,"字幕"],…]' '左の名前' '右の名前'
import json,os,sys,bisect,subprocess,shutil
from multiprocessing import Pool
from PIL import Image,ImageDraw,ImageFont
S='/tmp/claude-0/s/845821768027/scratchpad/film/';OUT,PH,CUTS,NL,NR=sys.argv[1],int(sys.argv[2]),json.loads(sys.argv[3]),sys.argv[4],sys.argv[5]
F=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',26);FPS=30;TMP=S+'_duo/';BAR=84
def pick(d,seg,key,a,b):
    fr=[f for f in json.load(open(S+d+'/frames.json'))['frames'] if f['seg']==seg]; base=0 if key=='songMs' else fr[0]['t']; fr=[f for f in fr if f[key] is not None]; ks=[f[key]-base for f in fr]; out=[]
    for i in range(int(round((b-a)/1000*FPS))):
        ms=a+i*1000/FPS;k=min(max(bisect.bisect_left(ks,ms),0),len(ks)-1); k=k-1 if k and abs(ks[k-1]-ms)<abs(ks[k]-ms) else k; out.append(S+d+'/'+fr[k]['file'])
    return out
plan=[]
for l,r,seg,kind,a,b,cap in CUTS:
    key='songMs' if kind=='song' else 't'; A,B=pick(l,seg,key,a,b),pick(r,seg,key,a,b); plan+=[(x,y,cap) for x,y in zip(A,B)]
def one(t):
    i,(x,y,cap)=t; ims=[Image.open(p).convert('RGB') for p in (x,y)]; ims=[im.resize((int(im.width*PH/im.height)//2*2,PH),Image.LANCZOS) for im in ims]; w=ims[0].width; o=Image.new('RGB',(w*2+12,PH+BAR),(8,7,20)); d=ImageDraw.Draw(o)
    d.text((o.width//2,20),cap,font=F,fill=(235,240,255),anchor='mm')
    for k,(im,n,c) in enumerate(zip(ims,(NL,NR),((140,235,255),(255,214,130)))): o.paste(im,(k*(w+12),BAR)); d.text((k*(w+12)+w//2,60),n,font=F,fill=c,anchor='mm')
    o.save(TMP+'%05d.jpg'%i,quality=93)
if __name__=='__main__':
    shutil.rmtree(TMP,ignore_errors=True);os.makedirs(TMP)
    with Pool(4) as p:p.map(one,list(enumerate(plan)),16)
    subprocess.run(['ffmpeg','-y','-v','error','-framerate',str(FPS),'-i',TMP+'%05d.jpg','-c:v','libx264','-preset','slow','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',OUT],check=True);shutil.rmtree(TMP,ignore_errors=True);print(OUT,len(plan)/FPS,'秒',os.path.getsize(OUT)//1024,'KB')
