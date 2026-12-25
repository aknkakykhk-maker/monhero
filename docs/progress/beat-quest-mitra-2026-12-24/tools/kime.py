import sys,subprocess
from PIL import Image,ImageDraw,ImageFont
S=sys.argv[1];fp=subprocess.run(['fc-match','-f','%{file}','sans:lang=ja'],capture_output=True,text=True).stdout;F=ImageFont.truetype(fp,34);G=ImageFont.truetype(fp,24)
def sheet(src,n,title,caps,out):
    a=Image.open(src);c=a.width/6;k=c/394;W,H=300,649;I=Image.new('RGB',(n*(W+8)+8,H+120),'#1c1c24');d=ImageDraw.Draw(I);d.text((12,10),title,font=F,fill='#fff')
    for i in range(n):
        x,y=i%6*c,i//6*848*k;m=a.crop((round(x),round(y),round(x+390*k),round(y+844*k))).resize((W,H));X=8+i*(W+8);I.paste(m,(X,110));d.text((X+2,70),f'{i+1} {caps[i]}',font=G,fill='#ffe08a')
    I.save(out,quality=88)



# 使い方: python3 kime.py <作業フォルダ> <台で撮った止め絵.jpg> <出力.jpg> "題" 見出し1 見出し2 …(縦390の止め絵を、1枚の横並びにする)
if len(sys.argv) > 5: sheet(sys.argv[2], len(sys.argv) - 5, sys.argv[4], sys.argv[5:], sys.argv[3])
