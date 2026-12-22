# 撮ったコマを、普通の速さの動画につなぐ(使い捨て)
#   python3 cut.py 出力.mp4 幅 高さ '[["フォルダ","区間",開始,終わり,"字幕"], …]'
# 開始・終わりは、"song" なら曲の時刻(ms)、"t" なら区間の頭からの ms(仮の時計)。例 ["r1","intro","t",0,9600,"始まり"]
import json, os, sys, bisect, subprocess, shutil
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
S='/tmp/claude-0/s/845821768027/scratchpad/'
OUT,W,H,CUTS=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),json.loads(sys.argv[4]); FPS=int(sys.argv[5]) if len(sys.argv)>5 else 30; BAR=64
F=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',30)
SONG=os.environ.get('SONG_AUDIO','/home/user/monhero/monster-hero/audio/bgm-almagest.mp3')
D={}
def load(d):
    if d not in D: D[d]=json.load(open(S+'film/'+d+'/frames.json'))
    return D[d]
plan=[];tracks=[];at=0.0
for d,seg,kind,a,b,cap in CUTS:
    fr=[f for f in load(d)['frames'] if f['seg']==seg]; key='songMs' if kind=='song' else 't'; base=0 if kind=='song' else fr[0]['t']
    fr=[f for f in fr if f[key] is not None]; ks=[f[key]-base for f in fr]; n=int(round((b-a)/1000*FPS))
    for i in range(n):
        ms=a+i*1000/FPS; k=min(max(bisect.bisect_left(ks,ms),0),len(ks)-1)
        if k and abs(ks[k-1]-ms)<abs(ks[k]-ms): k-=1
        plan.append((len(plan),S+'film/'+d+'/'+fr[k]['file'],cap))
    # 音: この区間の中で曲が鳴っている所
    withsong=[(f[key]-base,f['songMs']) for f in fr if f['songMs'] is not None and a<=f[key]-base<=b and f['songMs']>0]
    for i in range(1,len(withsong)):   # 曲が終わると時刻が0へ戻る。そこから先は無音
        if withsong[i][1]<withsong[i-1][1]-500: withsong=withsong[:i]; break
    if withsong:
        t0,s0=withsong[0]; dur=min((b-t0)/1000,(withsong[-1][1]-s0)/1000+.05); tracks.append((at+(t0-a)/1000,s0/1000,dur,d))
    at+=n/FPS
TMP=S+'film/_cut/'
def one(x):
    i,f,cap=x; im=Image.open(f).convert('RGB');
    if im.size!=(W,H): im=im.resize((W,H),Image.LANCZOS)
    if cap is not None:
        o=Image.new('RGB',(W,H+BAR),(8,7,20)); o.paste(im,(0,BAR)); ImageDraw.Draw(o).text((W//2,BAR//2),cap,font=F,fill=(235,240,255),anchor='mm'); im=o
    im.save(TMP+'%05d.jpg'%i,quality=93)
if __name__=='__main__':
    shutil.rmtree(TMP,ignore_errors=True); os.makedirs(TMP)
    with Pool(4) as p: p.map(one,plan,16)
    total=len(plan)/FPS; args=['ffmpeg','-y','-v','error','-framerate',str(FPS),'-i',TMP+'%05d.jpg']; fl=[]; mix=[]
    for i,(pos,s0,dur,d) in enumerate(tracks):
        args+=['-ss','%.3f'%s0,'-t','%.3f'%dur,'-i',SONG]; k=len(mix)+1
        fl.append(f'[{k}:a]afade=t=in:d=0.12,afade=t=out:st={max(0,dur-.25):.3f}:d=0.25,adelay={int(pos*1000)}|{int(pos*1000)},volume=0.85[a{k}]'); mix.append(f'[a{k}]')
        wav=S+f'film/{d}/taps-{int(s0*1000)}.wav'
        if not os.path.exists(wav):
            subprocess.run(['node','/home/user/monhero/tools/promo/beat-stage-taps.js',S+f'film/{d}/se.json','--from',str(int(s0*1000)),'--dur','%.2f'%dur,'--out',wav],check=False,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        if os.path.exists(wav):
            args+=['-i',wav]; k=len(mix)+1; fl.append(f'[{k}:a]atrim=0:{dur:.3f},adelay={int(pos*1000)}|{int(pos*1000)},volume=0.9[a{k}]'); mix.append(f'[a{k}]')
    if mix: fl.append(''.join(mix)+f'amix=inputs={len(mix)}:normalize=0:duration=longest,apad,atrim=0:{total:.3f},alimiter=limit=0.95[out]'); args+=['-filter_complex',';'.join(fl),'-map','0:v','-map','[out]','-c:a','aac','-b:a','160k']
    args+=['-c:v','libx264','-preset','slow','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart','-t','%.3f'%total,OUT]
    subprocess.run(args,check=True); print(OUT,'%.1f秒'%total,os.path.getsize(OUT)//1024,'KB', '音', [(round(p,1),round(s,1),round(d,1)) for p,s,d,_ in tracks]); shutil.rmtree(TMP,ignore_errors=True)
