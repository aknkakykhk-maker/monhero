#!/usr/bin/env python3
"""beat-quest-cut-film.js で撮ったコマと音の控えを、音つきの動画1本にまとめる。 python3 douga.py <コマのフォルダ> <a|b> <390x844> <出力.mp4>
曲は今ゲームで鳴る物を、切り替えの所で約0.15秒で消し、開く所から次の曲を入れた(物語の音の作り直しの前の、仮の合わせ方)"""
import sys,json,glob,os,subprocess
from PIL import Image,ImageDraw,ImageFont
src,an,size,out=sys.argv[1:5]; M=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../monster-hero'))+'/'; A=M+'audio/'
SC=[('first','はじめての戦い(物語から)','bgm-emerald-rush.mp3','bgm-senjou-no-shippuu.mp3'),('next','次の戦い(手下)','bgm-senjou-no-shippuu.mp3','bgm-senjou-no-shippuu.mp3'),('boss','ボス','bgm-senjou-no-shippuu.mp3','bgm-boss.mp3'),('back','戦いから戻る','bgm-boss.mp3','bgm-emerald-rush.mp3'),('quick','周回・修行・オート','bgm-emerald-rush.mp3','bgm-senjou-no-shippuu.mp3')]
W,H=map(int,size.split('x')); k=1 if W<H else 1; F=ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',17); tmp=out+'.d'; os.makedirs(tmp,exist_ok=True); n=0; se=[]; bg=[]; HOLD=12
for name,title,b0,b1 in SC:
    d=f'{src}/{an}-{name}-{size}'; J=json.load(open(d+'/se.json')); fs=sorted(glob.glob(d+'/f*.jpg')); t0=n/30; on=[i for i,x in enumerate(J['kinds']) if x]; a,z=on[0]/30,on[-1]/30
    for t,f,db in J['se']: se.append((t0+t/1000,M+f,db))
    end=t0+(len(fs)+HOLD)/30; bg+=[(t0,t0+a+.15,A+b0,.25,.15),(t0+z-.15,end,A+b1,.12,.25)]
    for i,f in enumerate(fs+[fs[-1]]*HOLD):
        im=Image.open(f).convert('RGB').resize((W,H)); o=Image.new('RGB',(W,H+36+(H+36)%2),'#141021'); o.paste(im,(0,36)); ImageDraw.Draw(o).text((10,8),f'案{an.upper()} {title}',font=F,fill='#ffe2a0'); o.save(f'{tmp}/{n:05d}.jpg',quality=92); n+=1
T=n/30; c=['ffmpeg','-y','-loglevel','error','-framerate','30','-i',tmp+'/%05d.jpg']; q=[]
for i,(t,f,db) in enumerate(se): c+=['-i',f]; q.append(f'[{i+1}:a]aresample=44100,volume={db}dB,adelay={int(t*1000)}:all=1[s{i}]')
m=len(se)
for i,(a,z,f,fi,fo) in enumerate(bg): c+=['-ss','8','-t',f'{z-a:.3f}','-i',f]; q.append(f'[{m+i+1}:a]aresample=44100,volume=0.22,afade=t=in:d={fi},afade=t=out:st={max(0,z-a-fo):.3f}:d={fo},adelay={int(a*1000)}:all=1[b{i}]')
al=[f'[s{i}]' for i in range(m)]+[f'[b{i}]' for i in range(len(bg))]; q.append(''.join(al)+f'amix=inputs={len(al)}:normalize=0:dropout_transition=0,alimiter=limit=0.9,apad[a]')
subprocess.check_call(c+['-filter_complex',';'.join(q),'-map','0:v','-map','[a]','-t',f'{T:.3f}','-c:v','libx264','-pix_fmt','yuv420p','-crf','21','-preset','fast','-c:a','aac','-b:a','128k','-movflags','+faststart',out]); subprocess.call(['rm','-rf',tmp]); print(out,f'{T:.1f}s',os.path.getsize(out)//1024,'KB')
