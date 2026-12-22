import subprocess,sys,json
from PIL import Image,ImageDraw,ImageFont,ImageStat
import glob,os
O='/tmp/claude-0/s/769677767138/scratchpad/bqv3/'
FF=lambda *a:subprocess.run(['ffmpeg','-y','-loglevel','error',*a],check=True)
def scenes(d):
    import re
    f=glob.glob(O+d+'/scenes*.json')[0];z=json.load(open(f));return [[z[a],z[a+1] if a+1<len(z) else z[a]+3] for a in range(0,len(z),2)]
F='/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf';A,B,C=[scenes(d) for d in 'abc'];D,E=[scenes(d) for d in 'de'];V=lambda d:O+d+'/video-390x844-new.mp4'
def label(n,l,r,t):
    im=Image.new('RGB',(804,56),'#14121c');d=ImageDraw.Draw(im);f=ImageFont.truetype(F,20);g=ImageFont.truetype(F,17)
    d.text((201,40),l,font=f,fill='#cfd3e6',anchor='mm');d.text((603,40),r,font=f,fill='#ffd76a',anchor='mm');d.text((402,14),t,font=g,fill='#ffffff',anchor='mm');im.save(O+n)
N=[0]
def sec(d1,t1,d2,t2,ln,l,r,t,slow=1,snd=True):
    k=N[0];N[0]+=1;label(f'l{k}.png',l,r,t);o=f'{O}s{k}.mp4';D=ln*slow
    v=lambda i:f'[{i}:v]trim=0:{ln},setpts={slow}*(PTS-STARTPTS),fps=30,scale=390:844,setsar=1'
    au=f'[1:a]atrim=0:{ln},asetpts=PTS-STARTPTS,aresample=44100,apad,atrim=0:{D}[a]' if snd and slow==1 else f'anullsrc=r=44100:cl=stereo,atrim=0:{D}[a]'
    FF('-ss',str(max(0,t1)),'-i',V(d1),'-ss',str(max(0,t2)),'-i',V(d2),'-i',f'{O}l{k}.png','-filter_complex',f'{v(0)},pad=398:844:0:0:0x14121c[x];{v(1)},pad=406:844:8:0:0x14121c[y];[x][y]hstack[h];[h]pad=804:900:0:56:0x14121c[p];[p][2:v]overlay=0:0,tpad=stop_mode=clone:stop_duration=1,trim=0:{D},format=yuv420p[v];{au}','-map','[v]','-map','[a]','-c:v','libx264','-crf','21','-r','30','-c:a','aac','-ar','44100','-ac','2',o);return o
L=[sec('o',.17,'b',.17,1.9,'前','新(音はこちら)','ボスの登場')]
for i,(t,ln) in enumerate([('敵の全体攻撃「巻貝ホルン」',2.2),('ふつうの技「レイ」 成績81%',2.2),('会心「かみつき」 成績93%',2.2),('とどめ「ツバはき」 成績96%',3.0)]): L.append(sec('a',A[i][0]-.05,'b',B[i][0]-.05,ln,'前','新(音はこちら)',t))
L.append(sec('d',D[1][0]-.05,'e',E[1][0]-.05,2.1,'前','新(音はこちら)','ふつうの技「はり手」 成績81%'))
L.append(sec('d',D[2][0]-.05,'e',E[2][0]-.05,2.1,'前','新(音はこちら)','会心「ひっかき」 成績93%'))
L.append(sec('b',B[1][0]-.03,'c',C[1][0]-.03,1.55,'新 81%','新 96%(音はこちら)','同じ「レイ」でも、叩いた成績で見え方が変わる'))
L.append(sec('b',B[1][0]-.03,'c',C[1][0]-.03,1.5,'新 81%','新 96%','同じ場面を半分の速さで',2))
L.append(sec('b',B[3][0]+.7,'e',E[3][0]+.7,2.1,'新「ツバはき」','新「キック」','とどめを半分の速さで',2))
open(O+'l.txt','w').write(''.join(f"file '{x}'\n" for x in L));FF('-f','concat','-safe','0','-i',O+'l.txt','-c','copy',O+'bq-battle-fx-2.mp4')
FF('-i',O+'bq-battle-fx-2.mp4','-vf','fps=2,scale=300:-1,tile=11x5',O+'sheet.jpg')
