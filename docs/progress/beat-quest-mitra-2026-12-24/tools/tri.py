# tri.py 出力 見出し フォルダ=名前 … (見出し: 題|t|t|t)
import sys,glob,subprocess
from PIL import Image,ImageDraw,ImageFont
o,spec=sys.argv[1:3]; G=[a.split('=') for a in sys.argv[3:]]; rows=[l.rstrip('\n').split('|') for l in open(spec) if l.strip()]
fp=subprocess.run(['fc-match','-f','%{file}','sans:lang=ja'],capture_output=True,text=True).stdout; F=ImageFont.truetype(fp,15); F2=ImageFont.truetype(fp,19)
per=6;w=190;g=5;h=411;k=len(G);n=len(rows);R=-(-n//per);bh=k*(h+22)+36
S=Image.new('RGB',(per*(w+g)+g,R*bh),'#1c1c24');d=ImageDraw.Draw(S);C=['#cfd4e6','#8fe0ff','#ffb0c8']
for i,r in enumerate(rows):
    x=g+(i%per)*(w+g);y=(i//per)*bh+5;d.text((x+2,y),r[0],font=F2,fill='#ffe08a');y+=26
    for j,(dr,nm) in enumerate(G):
        t=int(r[1+j]);f=min(glob.glob(dr+'/*.png'),key=lambda f:abs(int(f.split('/')[-1][:-4])-t));d.text((x+2,y),f'{nm} {t/1000:.2f}秒',font=F,fill=C[j]);S.paste(Image.open(f).convert('RGB').resize((w,h),Image.LANCZOS),(x,y+20));y+=h+22
S.save(o,quality=88);print(S.size)
