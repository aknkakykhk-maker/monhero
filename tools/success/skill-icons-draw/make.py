#!/usr/bin/env python3
# オリジナルの技の専用アイコンを描く(2026-12-25 社長 r1223-814「オリジナル技は専用のアイコンにしたい」)
#   使い方: python3 tools/success/skill-icons-draw/make.py <出す先> [技id …]
#   make.py --ireru [技id …] で、ゲームの絵(monster-hero/images/success/skill/)へ減色して入れる。入れた後は node tools/success/build-skill-icons.js --check と node tools/build.js
#   見比べの写真は sheet.py。1体1ファイル(kenshi・eiki・pandora・melody・kuromy)・共通の部品は parts.py
#   1152px で描き(icons.py の形を eng.py の筆で)、少しぼかして 96px に縮め、共通の灰色パネル(skill-icon-panel/panel.png)へ乗せる
import os,sys,subprocess,tempfile
from multiprocessing import Pool
sys.dont_write_bytecode=True
import numpy as np
from PIL import Image,ImageFilter
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
from icons import I
ROOT=os.path.abspath(os.path.join(HERE,'..','..','..'));G=Image.open(os.path.join(HERE,'..','skill-icon-panel','panel.png')).convert('RGBA')
JS="const {chromium}=require(process.argv[1]+'/tools/node_modules/playwright');(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});await Promise.all([0,1,2].map(async n=>{const p=await b.newPage({viewport:{width:1152,height:1152}});await p.goto('file://'+process.argv[2]+'/'+n+'.html');for(const e of await p.$$('div[id]'))await e.screenshot({path:process.argv[2]+'/'+await e.getAttribute('id')+'.png',omitBackground:true})}));await b.close()})()"
def red(tmp,k):
    a=np.asarray(Image.open(f'{tmp}/{k}.png').convert('RGBA')).astype(float);al=a[...,3:]/255;p=np.concatenate([a[...,:3]*al,al*255],2)
    p=np.stack([np.asarray(Image.fromarray(p[...,c].clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(5.5))) for c in range(4)],2)
    q=np.stack([np.asarray(Image.fromarray(p[...,c].astype('float32')).resize((96,96),Image.LANCZOS)) for c in range(4)],2);A=np.clip(q[...,3:]/255,0,1);g=np.asarray(G).astype(float)[...,:3];return Image.fromarray(np.clip(q[...,:3]+(1-A)*g,0,255).round().astype('uint8'))

def small(im,path):   # 減色PNG。パネルの色は panel.png のまま残し、絵の色だけをまとめる(パネルの画素が全部の絵で同じになる)
    o=np.asarray(im).astype(int).copy();g=np.asarray(G)[...,:3].astype(int);same=np.abs(o-g).max(2)<=2;o[same]=g[same];pal=np.unique(g.reshape(-1,3),axis=0);fig=o[~same]
    q=Image.fromarray(fig.reshape(1,-1,3).astype('uint8')).quantize(256-len(pal),Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE);u=np.array(q.getpalette()).reshape(-1,3)[np.unique(np.asarray(q))]
    pal=np.concatenate([pal,u]);w=np.array([.6,1.2,.5]);ix=np.stack([(((o.reshape(-1,3)-c)**2)*w).sum(1) for c in pal]).argmin(0).reshape(96,96).astype('uint8')
    r=Image.fromarray(ix,'P');r.putpalette([int(v) for c in pal for v in c]);r.save(path,optimize=True)

def put(t,k,out,game): im=red(t,k);p=os.path.join(out,k+'.png');small(im,p) if game else im.save(p)

if __name__=='__main__':
    if len(sys.argv)<2: raise SystemExit('使い方: make.py <出す先 か --ireru> [技id …]')
    game=sys.argv[1]=='--ireru';out=os.path.join(ROOT,'monster-hero','images','success','skill') if game else sys.argv[1];ks=sys.argv[2:] or list(I);os.makedirs(out,exist_ok=True)
    with tempfile.TemporaryDirectory() as t:
        for n in range(3):   # 3つに分けて同時に撮る
            with open(f'{t}/{n}.html','w') as f: f.write('<body style="margin:0;background:transparent">'+''.join(f'<div id="{k}" style="width:1152px;height:1152px">{I[k]().svg()}</div>' for k in ks[n::3])+'</body>')
        subprocess.run(['node','-e',JS,ROOT,t],check=True)
        with Pool(min(4,os.cpu_count() or 1)) as p: p.starmap(put,[(t,k,out,game) for k in ks],2)
    print(f'{len(ks)}枚を描いた')
