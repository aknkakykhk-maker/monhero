import subprocess
from concurrent.futures import ThreadPoolExecutor
V='../vid/bq.mp4';F='/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf'
S=[('ボスの登場',.03,1.45),('敵の全体攻撃',2.42,3.66),('ふつうの技「レイ」',4.72,6.1),('会心「かみつき」',7.24,9.1),('とどめ「ツバはき」',9.77,12.36),('強い「レイ」(成績96%)',12.72,14.26)]
J=[(n,a,b,k) for n,a,b in S for k in(0,1,2)]
L=['① 今の仮の音','② OK済みの音','③ ②に重ねた音'];W=['old_l.wav','okay.wav','new.wav']
def dt(t,x,y,s,c):return f"drawtext=expansion=none:fontfile={F}:text='{t}':x={x}:y={y}:fontsize={s}:fontcolor={c}"
def run(i):
    n,a,b,k=J[i];d=b-a;H=.35
    v=f"[0:v]trim={a}:{b},setpts=PTS-STARTPTS,fps=30,crop=402:846:402:54,scale=360:758,split=3[m][q][r];"
    for t,o in(('q','s0'),('r','s1')):v+=f"[{t}]trim=start={d*.45:.3f},setpts=PTS-STARTPTS,trim=end_frame=1,loop=-1:1,setpts=N/30/TB,trim=duration={d},eq=brightness=-0.32:saturation=0.4[{o}];"
    o=['[s0]','[s1]'];o.insert(k,'[m]')
    v+=''.join(o)+f"hstack=3,pad=1080:870:0:112:0x14121c,{dt(n,'(w-tw)/2',14,32,'white')}"
    for z in range(3):v+=','+dt(L[z],f'{180+360*z}-tw/2',64,32,'0xffe08a' if z==k else '0x777777')
    v+=f",tpad=stop_mode=clone:stop_duration={H},format=yuv420p[v]"
    au=f"[1:a]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.005,afade=t=out:st={d-.06}:d=0.06,apad=pad_dur={H}[a]"
    subprocess.run(['ffmpeg','-v','error','-y','-i',V,'-i',W[k],'-filter_complex',v+';'+au,'-map','[v]','-map','[a]','-t',str(d+H),'-c:v','libx264','-crf','20','-preset','fast','-threads','2','-c:a','pcm_s16le',f'seg{i:02}.mkv'],check=True)
with ThreadPoolExecutor(3) as ex:list(ex.map(run,range(len(J))))
open('list.txt','w').write(''.join(f"file seg{i:02}.mkv\n" for i in range(len(J))))
subprocess.run('ffmpeg -v error -y -f concat -safe 0 -i list.txt -c:v libx264 -crf 23 -preset medium -c:a aac -b:a 160k -movflags +faststart bq-se-compare-1.mp4',shell=True,check=True)
