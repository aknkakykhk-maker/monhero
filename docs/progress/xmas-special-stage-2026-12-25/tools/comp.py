import json,subprocess,bisect,sys,glob
from PIL import Image,ImageDraw,ImageFont
SC=json.load(open('scenes.json'));L={d:json.load(open(f'cast/{d}/list.json')) for d in('old','new')}
F=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',30);W,H=540,1168;FPS=24
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W*2+12}x{H+60}','-r',str(FPS),'-i','-','-c:v','libx264','-crf','21','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
cache={}
def fr(d,n):
    k=(d,n)
    if k not in cache:
        if len(cache)>6:cache.clear()
        cache[k]=Image.open(f'cast/{d}/{n}').convert('RGB').resize((W,H),Image.LANCZOS)
    return cache[k]
tot=0
for si,sc in enumerate(SC):
    base=Image.new('RGB',(W*2+12,H+60),'white');dr=ImageDraw.Draw(base)
    dr.text((16,10),'前(いま公開中)',font=F,fill='#666');dr.text((W+28,10),'後 '+sc['t'],font=F,fill='#b0203a')
    a,b=L['old'][si],L['new'][si];n=int(a['dur']*FPS)
    last=None
    for k in range(n):
        ks=[]
        for x in(a,b):
            ts=[f[0] for f in x['frames']];ks.append(x['frames'][max(0,bisect.bisect_right(ts,x['t0']+k/FPS)-1)][1])
        if ks!=last:
            im=base.copy();im.paste(fr('old',ks[0]),(0,60));im.paste(fr('new',ks[1]),(W+12,60));raw=im.tobytes();last=ks
        p.stdin.write(raw);tot+=1
p.stdin.close();p.wait();print(tot/FPS,'秒')
