#!/usr/bin/env python3
# オリジナルの技の専用アイコンを描く(2026-12-25 社長 r1223-814「オリジナル技は専用のアイコンにしたい」)
#   使い方: python3 tools/success/skill-icons-draw/make.py <出す先> [技id …]
#   1152px で描き(icons.py の形を eng.py の筆で)、少しぼかして 96px に縮め、共通の灰色パネル(skill-icon-panel/panel.png)へ乗せる
import os,sys,subprocess,tempfile
sys.dont_write_bytecode=True
import numpy as np
from PIL import Image,ImageFilter
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
from icons import I
ROOT=os.path.abspath(os.path.join(HERE,'..','..','..'));G=Image.open(os.path.join(HERE,'..','skill-icon-panel','panel.png')).convert('RGBA')
JS="const {chromium}=require(process.argv[1]+'/tools/node_modules/playwright');(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});const p=await b.newPage({viewport:{width:1152,height:1152}});await p.goto('file://'+process.argv[2]+'/all.html');for(const e of await p.$$('div[id]'))await e.screenshot({path:process.argv[2]+'/'+await e.getAttribute('id')+'.png',omitBackground:true});await b.close()})()"
def red(tmp,k):
    a=np.asarray(Image.open(f'{tmp}/{k}.png').convert('RGBA')).astype(float);al=a[...,3:]/255;p=np.concatenate([a[...,:3]*al,al*255],2)
    p=np.stack([np.asarray(Image.fromarray(p[...,c].clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(5.5))) for c in range(4)],2)
    q=np.stack([np.asarray(Image.fromarray(p[...,c].astype('float32')).resize((96,96),Image.LANCZOS)) for c in range(4)],2);A=np.clip(q[...,3:]/255,0,1);g=np.asarray(G).astype(float)[...,:3];return Image.fromarray(np.clip(q[...,:3]+(1-A)*g,0,255).round().astype('uint8'))

if __name__=='__main__':
    if len(sys.argv)<2: raise SystemExit('使い方: make.py <出す先> [技id …]')
    out=sys.argv[1];ks=sys.argv[2:] or list(I);os.makedirs(out,exist_ok=True)
    with tempfile.TemporaryDirectory() as t:
        with open(t+'/all.html','w') as f: f.write('<body style="margin:0;background:transparent">'+''.join(f'<div id="{k}" style="width:1152px;height:1152px">{I[k]().svg()}</div>' for k in ks)+'</body>')
        subprocess.run(['node','-e',JS,ROOT,t],check=True)
        for k in ks: red(t,k).save(os.path.join(out,k+'.png'))
    print(f'{len(ks)}枚を描いた')
