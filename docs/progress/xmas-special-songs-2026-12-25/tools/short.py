import json,subprocess,os
from mk import F
from PIL import Image,ImageDraw
S=[(1,180,184,'第1話 はじめて言葉をかける','Close To Your Heart -BGM-',181),(2,171,175,'第2話 うさぎが手をこわがる','Erfolg(ピアノ ver.)',172),(8,289,293,'第8話 別れ','Erfolg(ピアノ ver.)',290),(9,323,327,'第9話 再会','Close To Your Heart -BGM-',324),(12,130,136,'第12話 光の輪に花が咲く','Close To Your Heart -BGM-',120)]
os.makedirs('sv',exist_ok=True);li=[];fc=[];inp=[];tot=0
for k,(n,a,z,t,song,on) in enumerate(S):
    T={r[0]:r[1] for r in json.load(open(f'rc/r{n}.json'))}
    for i in range(a,z):
        im=Image.open(f'fr2/e{n}-{i}.png').convert('RGB');d=ImageDraw.Draw(im,'RGBA')
        d.rectangle([0,96,780,216],fill=(8,14,34,215));d.rectangle([0,96,14,216],fill=(255,196,92))
        d.text((36,108),t,font=F(38),fill='white');d.text((36,162),'♪ '+song if i>=on else '(曲の前)',font=F(34),fill=(255,220,150) if i>=on else (170,180,200))
        im.save(f'sv/{n}-{i}.png');li.append((f'{n}-{i}.png',T[i+1]-T[i]))
    L=T[z]-T[a];tot+=L;print(n,round(L,1))
    for q in (0,1):inp+=['-i',f'rc/r{n}-{q}.webm']
    fc.append(f'[{2*k+1}:a]aresample=48000,atrim={T[a]}:{T[z]},asetpts=PTS-STARTPTS[a{k}];[{2*k+2}:a]aresample=48000,atrim={T[a]}:{T[z]},asetpts=PTS-STARTPTS[b{k}];[a{k}][b{k}]amix=2:normalize=0:duration=longest,apad,atrim=0:{L},volume=6dB,afade=t=in:d=0.15,afade=t=out:st={L-.5}:d=0.5[c{k}]')
open('sv/l.txt','w').write(''.join(f"file '{f}'\nduration {d:.3f}\n" for f,d in li)+f"file '{li[-1][0]}'\n")
fc.append(''.join(f'[c{k}]' for k in range(5))+'concat=n=5:v=0:a=1,alimiter=limit=0.85:level=disabled[o]')
subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i','sv/l.txt',*inp,'-filter_complex',';'.join(fc),'-map','0:v','-map','[o]','-vf','fps=10,scale=780:1688','-c:v','libx264','-crf','24','-tune','stillimage','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-t',f'{tot:.2f}','-movflags','+faststart','songs-short.mp4'],check=True)
print(round(tot,1),os.path.getsize('songs-short.mp4')/1e6)
