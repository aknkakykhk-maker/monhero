import subprocess,sys
from PIL import Image,ImageDraw,ImageFont
S=__import__('os').environ.get('BQ_TMP','/tmp/bq')+'/'
fp=subprocess.run(['fc-match','-f','%{file}','sans:lang=ja'],capture_output=True,text=True).stdout; F=ImageFont.truetype(fp,15)
P=[('開き',.2,.2),('開き',.5,.5),('走り',1.1,1.0),('走り',1.6,1.35),('1発目',2.05,1.75),('1発目',2.17,2.0),('1発目',2.3,2.2),('2発目',2.6,2.45),('2発目',2.75,2.65),('3発目/溜め',3.22,2.92),('3発目/溜め',3.4,3.25),('4発目/こぶし',3.6,3.6),('4発目/こぶし',3.75,3.74),('4発目/こぶし',3.9,3.84),('静けさ',4.2,4.2),('ぶつかる',4.42,4.42),('とどめ',4.6,4.6),('とどめ',4.85,4.85),('2体で',5.4,5.4),('2体で',5.65,5.65),('台詞1',6.1,6.0),('台詞1',7.0,6.6),('台詞2',8.0,7.4),('台詞2',9.0,7.9)]
w=170;h=368;per=8;g=4;R=3
I=Image.new('RGB',(per*(w+g)+g,R*(2*(h+20)+6)),'#1c1c24');d=ImageDraw.Draw(I)
for i,(n,a,b) in enumerate(P):
    x=g+(i%per)*(w+g);y=(i//per)*(2*(h+20)+6)
    for k,(v,t) in enumerate((('d10',a),(sys.argv[1],b))):
        o=S+f'_{v}.png'; subprocess.run(['ffmpeg','-y','-loglevel','error','-ss',str(t),'-i',S+v+'.mp4','-frames:v','1','-vf',f'scale={w}:{h}',o]); I.paste(Image.open(o),(x,y+20)); d.text((x+2,y+1),f'{v} {n} {t}秒',font=F,fill='#ffe08a' if k==0 else '#8fe0ff'); y+=h+20
I.save(S+'koma.jpg',quality=88)
