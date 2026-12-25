import os,subprocess,json
from PIL import Image, ImageDraw, ImageFont
S='/tmp/claude-0/s/641551301482/scratchpad/'; p='monster-hero/src/parts/39-beat-quest-combo-s-d15.jsx'
subprocess.run(['python3',S+'build15.py'],check=True); q=open(S+'d15/'+p,encoding='utf8').read()
m="{ const m = g.getTransform(); g.save(); g.translate(x, foot); g.rotate(o0); const v = g.getTransform(), hy = -h * %s; const f = [v.c * hy + v.e, v.d * hy + v.f, h * Math.hypot(v.a, v.b), 0]; g.restore(); (window.__face = window.__face || []).push(['%s', ...f, a0]); }"
a="      const wave = 0.05 * Math.sin(T / 60); body(ke,"; q=q.replace(a,"      { const o0 = o.rot || 0, a0 = a; "+m%('0.77','ken')+" }\n"+a); b="{ body(mi, 'Mitarashi', x, foot, h,"; q=q.replace(b,"{ { const o0 = rot, a0 = 1; "+m%('0.74','mita')+" } body(mi, 'Mitarashi', x, foot, h,")
i=q.index("  num: (t, wide) =>"); j=q.index("\n",i); q=q[:i]+"  num: () => [0.5, -9]," +q[j:]; open(S+'d15k/'+p,'w',encoding='utf8').write(q)
K=[(200,'始まり'),(415,'受ける構え'),(900,'炎を受ける'),(1200,'大写し'),(1500,'走る'),(1620,'1 踏みこみ'),(1770,'2 斬り上げ'),(1950,'3 回転斬り'),(2110,'4 低い斬り'),(2250,'5 跳ぶ'),(2420,'6 回りながら'),(2560,'7 重い踏みこみ'),(2760,'8 まっ向'),(3150,'切り抜けた後'),(3520,'団子が並ぶ'),(5300,'背中合わせ')]; M=[(200,'始まり'),(400,'吸う'),(900,'吹く'),(3540,'2回目に吸う'),(3700,'2回目に吹く'),(4100,'爆発を見る'),(4950,'背中合わせ'),(5300,'小さく吹く')]
env=dict(os.environ,FACE=json.dumps([[t,'ken'] for t,_ in K]+[[t,'mita'] for t,_ in M]),FACEOUT=S+'out/face/f',BQ_ROOT=S+'d15k'); subprocess.run(['node',S+'d15k/tools/mode/face.js','d15','0','--size','844x390','--foe','golem','--perf'],env=env,timeout=90,stdout=subprocess.DEVNULL)
Z=300; F=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',20); R='/home/user/monhero/monster-hero/images/monsters/'
def base(n,cy,H):
    a=Image.open(R+n).convert('RGBA').resize((1024,1024),Image.LANCZOS); d=Image.new('RGBA',(1024,1024),(110,130,120,255)); d.alpha_composite(a); h=H*0.28; return d.convert('RGB').crop((int(512-h),int(cy-h),int(512+h),int(cy+h))).resize((Z,Z),Image.LANCZOS)
f=lambda i: Image.open(S+f'out/face/f-{i:02d}.jpg').resize((Z,Z),Image.LANCZOS)
cell=[('いつもの立ち絵',base('kenshi-mocchi.png',982-0.77*933,933))]+[(k[1],f(i)) for i,k in enumerate(K)]+[None]+[('いつもの立ち絵',base('mitarashi.png',958-0.74*887,887))]+[(k[1],f(16+i)) for i,k in enumerate(M)]
C=6; o=Image.new('RGB',(C*(Z+6),5*(Z+34)),'white'); d=ImageDraw.Draw(o)
for i,c in enumerate(cell):
    if c is None: continue
    x,y=(i%C)*(Z+6),(i//C)*(Z+34); o.paste(c[1],(x,y+28)); d.text((x+4,y+3),c[0],fill='#c00' if 'いつも' in c[0] else 'black',font=F)
    if 'いつも' in c[0]: d.rectangle((x,y+28,x+Z-1,y+27+Z),outline='#e00',width=4)
o.save(S+'out/d15-kao.jpg',quality=90)
