#!/usr/bin/env python3
# 絵を見比べる1枚を作る。 使い方: sheet.py <絵の置き場> <出す jpg> <id の頭(例 kenshimocchi_)> [mae(借り物を左に並べる)] [列の数] [id の番号 o02,o03 …]
#   大きい絵は4倍(384px)、その下に実寸 64・44px(消費ガッツの数字つき)
import json,os,re,sys,subprocess
from PIL import Image,ImageDraw,ImageFont
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.abspath(HERE+'/../../..');src,out,pre=sys.argv[1:4];mae='mae' in sys.argv[4:];col=next((int(a) for a in sys.argv[4:] if a.isdigit()),6);only=next((a.split(',') for a in sys.argv[4:] if re.match(r'o\d',a)),None);Z=2 if 'chiisaku' in sys.argv else 4
TECH=json.loads(subprocess.run(['node','-e',"const T=require(process.argv[1]).ASSISTANT_MASMON_TECHS;console.log(JSON.stringify(Object.values(T.species).flat().map(t=>[t.id,t.name,t.guts])))",ROOT+'/monster-hero/data/assistant-masmon-techs.js'],capture_output=True,text=True,check=True).stdout)
F=lambda s:ImageFont.truetype(next(p for p in('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc','/usr/share/fonts/truetype/fonts-japanese-gothic.ttf') if os.path.exists(p)),s)
def num(im,n,s):
    d=ImageDraw.Draw(im);f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',max(9,int(s*.33)));w=d.textlength(str(n),font=f);d.text((s*.94-w,s*.56),str(n),font=f,fill='#3a2410',stroke_width=2,stroke_fill='white');return im
S=96*Z;cell=S*(2 if mae else 1)+(12 if mae else 0)+16;H=S+(28 if Z==4 else 18)+76;L=[t for t in TECH if t[0].startswith(pre) and (not only or t[0].split('_')[1] in only)];rows=-(-len(L)//col)
im=Image.new('RGB',(cell*col+16,H*rows+12),'#171b28');dr=ImageDraw.Draw(im)
for i,(k,n,g) in enumerate(L):
    x,y=12+cell*(i%col),8+H*(i//col);dr.text((x,y),n,font=F(20 if Z==4 else 13),fill='white')
    for j,p in enumerate(([ROOT+f'/monster-hero/images/success/skill/{k}.png'] if mae else [])+[f'{src}/{k}.png']):
        if not os.path.exists(p): continue
        a=Image.open(p).convert('RGB');X=x+j*(S+12);Y0=y+(28 if Z==4 else 18);im.paste(a.resize((S,S),Image.LANCZOS if Z==4 else Image.LANCZOS),(X,Y0))
        for s,ox in((64,0),(44,72)): im.paste(num(a.resize((s,s),Image.LANCZOS),g,s),(X+ox,Y0+S+6))
im.save(out,quality=90)
