# 前・後の動画(音つき)。場面ごとに「前」→「後」。 python3 mk.py <出力.mp4>
import json,sys,numpy as np,subprocess,os
from PIL import Image,ImageDraw,ImageFont
from lv import pcm
SC=[('2-78','第2話 曲から曲へ','前: 次の曲へいきなり切り替わる','後: 約1.2秒で小さくしてから次の曲'),
('3-157','第3話 試合の終わり','前: 曲がぶつ切り。曲の間は風が無い','後: 風は敷いたまま。曲は小さくして消す'),
('4-283','第4話 歌のあとのロビー','前: 拍手のあと完全な無音','後: 暖炉の音が続く'),
('5-366','第5話 とくん、とくん','前: 心臓の音が1段落遅い。その後は無音','後: 文と同時に鳴る。暖炉の音が続く'),
('8-303','第8話 扉','前: 無音。扉の音が1段落遅い','後: すきま風。「きぃ……。」で鳴る'),
('9-238','第9話 爆発のあと','前: 爆発のあと、ずっと無音','後: 曲はぷつり、耳鳴りの間だけ無音、248から戻る')]
W,H,B=390,844,96;F=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',22);f=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',17)
seg=[];aud=[];os.makedirs('mv',exist_ok=True);k=0
for key,t,a,b in SC:
  for d,lab in(('old',a),('new',b)):
    p=f'{d}/{key}';j=json.load(open(p+'.json'));m=[x[1]/1000 for x in j['marks']];xs=[pcm(f'{p}.{q}.pcm',r) for q,(r,l) in enumerate(j['tap'])]
    end=min(len(x) for x in xs)/48000;mix=sum(x[:int(end*48000)] for x in xs)*10**(6/20)
    fd=np.ones(len(mix));z=14400;fd[-z:]=np.linspace(1,0,z);fd[:2400]=np.linspace(0,1,2400);mix=mix*fd[:,None]
    aud+=[mix,np.zeros((24000,2))]
    for q,s in enumerate(j['shots']):
      im=Image.new('RGB',(W,H+B),'#fff' );dr=ImageDraw.Draw(im);im.paste(Image.open(s).convert('RGB'),(0,B));dr.text((10,8),t,font=F,fill='#222')
      x=10;y=38;line=''
      col='#666' if d=='old' else '#b0203a'
      for ch in lab:
        if dr.textlength(line+ch,font=f)>W-20:dr.text((x,y),line,font=f,fill=col);y+=22;line=''
        line+=ch
      dr.text((x,y),line,font=f,fill=col)
      n=f'mv/{k}.png';im.save(n);k+=1
      seg.append((n,(m[q+1] if q+1<len(m) else end+.5)-(m[q] if q else 0)))
open('mv/l.txt','w').write('\n'.join(f"file '{os.path.basename(n)}'\nduration {d:.3f}" for n,d in seg)+f"\nfile '{os.path.basename(seg[-1][0])}'\n")
np.concatenate(aud).astype(np.float32).tofile('mv/a.f32')
subprocess.run(['ffmpeg','-y','-v','error','-f','concat','-i','mv/l.txt','-f','f32le','-ar','48000','-ac','2','-i','mv/a.f32','-vf','fps=12,format=yuv420p','-c:v','libx264','-crf','23','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',sys.argv[1]],check=True)
print(sum(d for _,d in seg),'秒',os.path.getsize(sys.argv[1])//1024,'KB')
