import json,subprocess,sys
A=sys.argv[1];S='/tmp/claude-0/s/378446977930/scratchpad/';AU='/home/user/monhero/monster-hero/audio/';V=S+'vid/'
run=lambda *a: subprocess.run(['ffmpeg','-loglevel','error','-y',*a],check=True)
ma=json.load(open(f'{S}marks-{A}-a.json'));mb=json.load(open(f'{S}marks-{A}-b.json'))
for c in 'ab':
  run('-framerate','30','-i',f'{S}fr-{A}-{c}/%04d.jpg','-loop','1','-i',f'{V}{A}-top.png','-filter_complex','[0]split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=40:2,eq=brightness=-0.22[bg];[b]scale=865:1772[g];[bg][g]overlay=107:130[m];[m][1]overlay=0:0:shortest=1,format=yuv420p','-r','30','-c:v','libx264','-crf','14','-preset','fast',f'{V}{A}-{c}.mp4')
la,lb=ma['n']/30,mb['n']/30; o1=1.5; o2=o1+la-.3; o3=o2+lb-.4; T=round(o3+2.8,2)
run('-loop','1','-framerate','30','-t','1.8','-i',f'{V}{A}-in.png','-i',f'{V}{A}-a.mp4','-i',f'{V}{A}-b.mp4','-loop','1','-framerate','30','-t','2.8','-i',f'{V}{A}-out.png','-filter_complex',f'[0]format=yuv420p,fps=30,settb=1/30[i];[1]fps=30,settb=1/30[a];[2]fps=30,settb=1/30[b];[3]format=yuv420p,fps=30,settb=1/30[o];[i][a]xfade=fade:duration=0.3:offset={o1}[x];[x][b]xfade=fade:duration=0.3:offset={o2:.3f}[y];[y][o]xfade=fade:duration=0.4:offset={o3:.3f},format=yuv420p','-c:v','libx264','-profile:v','high','-crf','19','-preset','medium',f'{V}{A}-v.mp4')
ev=[(o1+t,n) for t,n in ma['marks']]+[(o2+t,n) for t,n in mb['marks']]; F={'tap':('se-bt-card-pick',.7),'bet':('se-xmas-love-shimmer',.9),'cut':('se-ms-cut-rise',.8),'act':(None,0),'result':('se-ms-fanfare',.7)}
ev=[(t,*F[n]) for t,n in ev if F[n][0]]; r=[t for t,n in mb['marks'] if n=='result'][0]; ev.append((o2+r-.7,'se-ms-big-boom',.6))
inp=['-i',f'{V}{A}-v.mp4','-i',AU+'bgm-monsuc-training.mp3'];fc=f'[1]atrim=0:{T},volume=0.55,afade=t=out:st={T-1.5}:d=1.5[m];';L='[m]'
for k,(t,f,v) in enumerate(ev):
  inp+=['-i',AU+f+'.mp3']; cut='atrim=0:2,afade=t=out:st=1.2:d=0.8,' if 'shimmer' in f else ''; fc+=f'[{k+2}]{cut}adelay={int(t*1000)}:all=1,volume={v}[e{k}];'; L+=f'[e{k}]'
fc+=f'{L}amix=inputs={len(ev)+1}:normalize=0,alimiter=limit=0.89,aresample=48000[z]'
run(*inp,'-filter_complex',fc,'-map','0:v','-map','[z]','-c:v','copy','-c:a','aac','-b:a','192k','-t',str(T),'-movflags','+faststart',f'{V}{A}-promo.mp4'); print(A,T,'秒')
run('-i',f'{V}{A}-promo.mp4','-vf','fps=2,scale=216:-1,tile=11x4','-frames:v','1',f'{S}vf/{A}.jpg')
