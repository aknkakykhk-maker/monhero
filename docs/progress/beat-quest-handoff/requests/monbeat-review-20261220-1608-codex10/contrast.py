"""ブラウザで撮った現状と試作から、文字の真下の背景を読み取る。画像の書き換えはしない。"""
from PIL import Image
import numpy as np, json, re
from pathlib import Path
def light(rgb):
    c=rgb/255
    return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)@np.array([.2126,.7152,.0722])
for w in (320,390,844):
    p=Path(__file__).parent/str(w)
    if not (p/'touch.json').exists(): continue
    rows=json.loads((p/'touch.json').read_text())['rows']
    for line in [x for x in rows if x.get("color")]:
        record=line['color']
        fg=np.array([float(x) for x in re.findall(r'\d+',record['fg'])][:3])
        rgb=np.asarray(Image.open(p/(line['name']+'.png')).convert('RGB'),float)
        bg=np.asarray(Image.open(p/(line['name']+'-bg.png')).convert('RGB'),float)
        x,y,dx,dy=record['box']
        yy,xx=np.indices(bg.shape[:2])
        # 鍵の絵は対象外。文字を消す前後でいずれかの色が20以上違った画素を抽出する
        mask=(xx>=x+14)&(xx<x+dx)&(yy>=y-1)&(yy<y+dy+1)&(np.abs(rgb-bg).max(axis=2)>=20)
        a,b=light(fg)+.05,light(bg[mask])+.05
        c=np.maximum(a,b)/np.minimum(a,b)
        print(w,line['name'],record['box'],'px',len(c),'min %.2f p05 %.2f median %.2f'%(min(c),np.percentile(c,5),np.median(c)),'<4.5',sum(c<4.5),'(%.1f%%)'%(np.mean(c<4.5)*100))
