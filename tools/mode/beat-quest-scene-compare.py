# 合体技の場面を、手本(雷特急)と並べる: python3 tools/mode/beat-quest-scene-compare.py <作業フォルダ> <出す所(その中のフォルダ)> <名前>
# 作業フォルダに置く物: r1.jpg・r2.jpg(beat-quest-scene-preview.js で撮った、手本と自分の決めの3枚)・d01.mp4(手本の技の部分)・<出す所>/2-tech.mp4(自分の技の部分)
# 出る物: <出す所>/5-key3-vs-d01.jpg(3枚の左右比べ)・4-frames.jpg(0.25秒ごとの上下比べ)
from PIL import Image,ImageDraw,ImageFont
import subprocess,glob,os,sys
S=os.path.abspath(sys.argv[1])+'/';O=S+sys.argv[2]+'/';N=sys.argv[3]
fp=subprocess.run("fc-list :lang=ja file | head -1",shell=True,capture_output=True,text=True).stdout.split(':')[0];F=ImageFont.truetype(fp,24)
a,b=[Image.open(S+f).convert('RGB') for f in('r1.jpg','r2.jpg')];w=a.width//3;h=a.height
W=Image.new('RGB',(w*6+20,h+44),(20,18,30));D=ImageDraw.Draw(W)
for i,t in enumerate(('主役の大写し','いちばんの見せ場','決着')):
    x=i*(w*2+10);W.paste(a.crop((i*w,0,(i+1)*w,h)),(x,44));W.paste(b.crop((i*w,0,(i+1)*w,h)),(x+w,44));D.text((x+6,8),t+' 左=手本 右='+N,fill=(255,255,255),font=F)
W.resize((1900,int(W.height*1900/W.width))).save(O+'5-key3-vs-d01.jpg',quality=88)
def fr(v,k):
    os.makedirs(S+k,exist_ok=True)
    for x in glob.glob(S+k+'/*'):os.remove(x)
    subprocess.run(['ffmpeg','-v','error','-y','-i',v,'-vf','fps=4,scale=150:-1',S+k+'/%03d.jpg']);return [Image.open(x).convert('RGB') for x in sorted(glob.glob(S+k+'/*.jpg'))]
A=fr(S+'d01.mp4','fa');B=fr(O+'2-tech.mp4','fb');n=15;h=A[0].height;R=-(-max(len(A),len(B))//n)
W=Image.new('RGB',(n*152+70,R*(2*h+16)),(20,18,30));D=ImageDraw.Draw(W)
for r in range(R):
    for k,(l,t) in enumerate(((A,'手本'),(B,N))):
        y=r*(2*h+16)+k*(h+3);D.text((4,y+h//2),t,fill=(255,255,255),font=F)
        for i,x in enumerate(l[r*n:(r+1)*n]):W.paste(x,(70+i*152,y))
W.save(O+'4-frames.jpg',quality=86)
