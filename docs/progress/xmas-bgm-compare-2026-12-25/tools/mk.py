# 聴き比べの動画を作る。 python mk.py <場面の番号>   (止め絵 fr/ は shot.js で作る)
import json,subprocess,sys,os,re,numpy as np
from PIL import Image,ImageDraw,ImageFont
R='/home/user/monhero/monster-hero/';A=R+'audio/';SR=48000
HERE=os.path.dirname(os.path.abspath(__file__));FR=os.environ.get('FR',HERE+'/fr');OUT=os.environ.get('OUT',HERE+'/out')
book=json.load(open(R+'data/xmas-special-2026.json'))
N={'home':('HOMEテーマ','title',0),'ctyh':('Close To Your Heart -BGM-','close-to-your-heart-alt',0),'erf':('Erfolg(ピアノ ver.)','erfolg-piano',2.05),
 'prof':('プロフィールテーマ','profile',0),'hopes':('Hopes and Dreams','hopes-and-dreams',2.0),'fusion':('合体テーマ','fusion',0)}
W,D='nv-amb-wind-soft','nv-amb-draft';NW='nv-amb-wall-wind'
# amb: [(段落, 素材, dB)] 素材なし=None / bgm: (曲, 入る段落, 切る段落, 途中の大きさ[(段落,dB)])
SC={
1:dict(ep=1,a=176,z=190,key='01-greeting',t='第1話 はじめて言葉をかける',v=[
 dict(n='今の音',d='178段落目から HOMEテーマ。\n曲の間は風が消える',amb=[(176,None,0)],bgm=('home',178,None,[]),now=1),
 dict(n='案1',d='181「こんにちは」から曲。\n190で曲を消し、風は最後まで',amb=[(176,W,0)],bgm=('ctyh',181,190,[])),
 dict(n='案2',d='181「こんにちは」から曲。\n190で曲を消し、風は最後まで',amb=[(176,W,0)],bgm=('fusion',181,190,[]))]),
2:dict(ep=2,a=171,z=183,key='02-hand',t='第2話 うさぎが手をこわがる',v=[
 dict(n='今の音',d='曲なし。風だけ',amb=[(171,W,0)],bgm=None,now=1),
 dict(n='案1',d='172「……ごめんね」から曲。\nその前は風を細くする',amb=[(171,W,-5),(172,W,0)],bgm=('erf',172,None,[])),
 dict(n='案2',d='172「……ごめんね」から曲。\nその前は風を細くする',amb=[(171,W,-5),(172,W,0)],bgm=('ctyh',172,None,[]))]),
3:dict(ep=8,a=290,z=306,key='08-farewell',t='第8話 別れ',v=[
 dict(n='今の音',d='曲も環境音も無し。\n306の扉の音から、すきま風',amb=[(290,None,0),(306,D,0)],bgm=None,now=1),
 dict(n='案1',d='290「前足を重ねた」から曲。\n304で消し、すきま風だけ残す',amb=[(290,D,0)],bgm=('erf',290,304,[])),
 dict(n='案2',d='290「前足を重ねた」から曲。\n304で消し、すきま風だけ残す',amb=[(290,D,0)],bgm=('prof',290,304,[]))]),
4:dict(ep=9,a=320,z=337,key='09-reunion',t='第9話 再会',v=[
 dict(n='今の音',d='曲なし。風だけ',amb=[(320,W,0)],bgm=None,now=1),
 dict(n='案1',d='324「一人で行っちゃうなんて」\nから曲。話の終わりまで',amb=[(320,W,0)],bgm=('ctyh',324,None,[])),
 dict(n='案2',d='324「一人で行っちゃうなんて」\nから曲。話の終わりまで',amb=[(320,W,0)],bgm=('erf',324,None,[]))]),
5:dict(ep=12,a=119,z=136,key='12-bloom',t='第12話 光の輪に花が咲く',v=[
 dict(n='今の音',d='曲も環境音も無し',amb=[(119,None,0)],bgm=None,now=1),
 dict(n='案1',d='120から遠く小さく入り、\n133「白い花が咲いた」で元の大きさ',amb=[(119,None,0)],bgm=('ctyh',120,None,[(120,-9),(133,0)])),
 dict(n='案2',d='122から静かに入り、曲の\n盛り上がりが133の花に重なる',amb=[(119,None,0)],bgm=('hopes',122,None,[]))])}
SE={(8,306):('se-xmas-door-creak',-16)}
AMB=3.5   # 録った実測(曲-24・風-32 = 差8dB)を保ったまま、曲を-20へ上げた分だけ環境音と効果音も上げる
CARD=3.0;FD=1.2
def load(f,ss=0,t=None):
    c=['ffmpeg','-v','error','-ss',str(ss)]+(['-t',str(t)] if t else [])+['-i',A+f+'.mp3','-ac','2','-ar',str(SR),'-f','f32le','-']
    return np.frombuffer(subprocess.run(c,capture_output=True,check=True).stdout,np.float32).reshape(-1,2).copy()
def lufs(x):
    e=subprocess.run(['ffmpeg','-nostats','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','ebur128=peak=true','-f','null','-'],input=x.astype(np.float32).tobytes(),capture_output=True).stderr.decode().split('Summary')[-1]
    return float(re.search(r'I:\s*(-?[\d.]+|-inf)',e)[1]),float(re.search(r'Peak:\s*(-?[\d.]+|-inf)',e)[1])
db=lambda v:10**(v/20)
def env(n,pts):  # [(秒, 倍率)] を直線で結ぶ
    return np.interp(np.arange(n)/SR,[p[0] for p in pts],[p[1] for p in pts])[:,None]
def variant(s,v):
    rows=book[s['ep']-1][1];T={};t=CARD
    for i in range(s['a'],s['z']+1):T[i]=t;t+=.11*len(rows[i][0])+.5
    end=t+.6;n=int(end*SR);bed=np.zeros((n,2));mus=np.zeros((n,2));T[s['z']+1]=t
    amb=v['amb'];
    for k,(p,f,g) in enumerate(amb):
        if not f:continue
        same=k>0 and amb[k-1][1]==f
        if same:continue
        x=load(f);x=np.tile(x,(int(np.ceil(n/len(x))),1))[:n]
        t0=0 if k==0 else T[p]+.25;e=[(0,0),(t0,0),(t0+1.5,db(g))] if t0 else [(0,0),(1.5,db(g))]
        for q,f2,g2 in amb[k+1:]:
            if f2==f:e+=[(T[q],e[-1][1]),(T[q]+1.5,db(g2))]
        bed+=x*env(n,e+[(end-FD,e[-1][1]),(end,0)])*db(AMB)
    info=''
    if v['bgm']:
        k,i0,i1,lv=v['bgm'];name,f,ss=N[k];t0=T[i0];t1=T[i1] if i1 else end-FD
        x=load('bgm-'+f,ss);need=n-int(t0*SR);x=np.tile(x,(int(np.ceil(need/len(x))),1))[:need];m=np.zeros((n,2));m[int(t0*SR):]=x
        if v.get('now'):e=[(0,1),(t1,1),(t1+FD,0)]
        else:e=[(0,0),(t0,0),(t0+FD,1),(t1,1),(t1+FD,0)]
        m*=env(n,e)
        if lv:m*=env(n,[(T[lv[0][0]],db(lv[0][1])),(T[lv[1][0]]-2,db(lv[0][1])),(T[lv[1][0]]+1,db(lv[1][1]))])
        # 曲の鳴っている所を、環境音込みで -20 LUFS に
        a,b=int(t0*SR),int(min(end,t1+FD)*SR);g=-20-lufs(m[a:b])[0]
        for _ in range(3):g+=-20-lufs(m[a:b]*db(g)+bed[a:b])[0]
        mus=m*db(g);info=f'曲「{name}」 {i0}({t0-CARD:.1f}秒)から'+(f' {i1}まで' if i1 else ' 最後まで')+f' 上げ下げ{g:+.1f}dB 曲の所{lufs((mus+bed)[a:b])[0]:.1f}LUFS'
    y=bed+mus
    for i in range(s['a'],s['z']+1):
        if (s['ep'],i) in SE:
            f,g=SE[s['ep'],i];x=load(f)*db(g+AMB);o=int((T[i]+.1)*SR);m=min(len(x),n-o);y[o:o+m]+=x[:m]
    pk=lufs(y)
    if pk[1]>-1.5:
        # 山だけ押さえる(大きさは変えない)
        c=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','alimiter=limit=0.8:level=disabled','-f','f32le','-'],input=y.astype(np.float32).tobytes(),capture_output=True).stdout
        y=np.frombuffer(c,np.float32).reshape(-1,2)
        y=np.pad(y,((0,max(0,n-len(y))),(0,0)))[:n]
    q=lufs(y);print(f"{s['key']} {v['n']} 長さ{end-CARD:.1f}s {info or '曲なし'} | 全体 {q[0]}LUFS 山{q[1]}dB",flush=True)
    return y,T,end
FT='/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf'
F=lambda z:ImageFont.truetype(FT,z)
def tag(s,v,i,k,im):
    # 画面の上の空いた所に、場面と案の名前
    d=ImageDraw.Draw(im,'RGBA');col=[(150,160,180),(255,196,92),(122,214,255)][k]
    d.rectangle([0,96,780,250],fill=(8,14,34,215));d.rectangle([0,96,14,250],fill=col)
    d.text((36,108),s['t'],font=F(34),fill='white');d.text((36,154),v['n'],font=F(50),fill=col)
    b=v['bgm'];on=b and b[1]<=i and (b[2] is None or i<b[2])
    d.text((205,168),('♪ '+N[b[0]][0]) if on else '(曲なし)',font=F(32),fill='white' if on else (150,160,180))
    am=None
    for p,f,g in v['amb']:
        if p<=i:am=f
    d.text((36,214),'環境音: '+({W:'雪原の風',D:'すきま風',NW:'夜の壁の風',None:'なし'}[am]),font=F(26),fill=(190,200,220))
    return im
def card(s,v,k):
    im=Image.new('RGB',(780,1688),(10,16,38));d=ImageDraw.Draw(im);col=[(150,160,180),(255,196,92),(122,214,255)][k]
    d.text((60,560),s['t'],font=F(46),fill='white');d.text((60,650),v['n'],font=F(120),fill=col)
    d.text((60,820),('♪ '+N[v['bgm'][0]][0]) if v['bgm'] else '♪ 曲なし',font=F(44),fill='white')
    d.multiline_text((60,910),v['d'],font=F(36),fill=(200,208,225),spacing=16);return im
def main(j):
    s=SC[j];w=f'{HERE}/w{j}';os.makedirs(w,exist_ok=True);os.makedirs(OUT,exist_ok=True);ys=[];li=[]
    for k,v in enumerate(s['v']):
        y,T,end=variant(s,v);ys.append(y);card(s,v,k).save(f'{w}/{k}c.png');li.append((f'{w}/{k}c.png',CARD))
        for i in range(s['a'],s['z']+1):
            im=Image.open(f"{FR}/e{s['ep']}-{i}.png").convert('RGB');tag(s,v,i,k,im).save(f'{w}/{k}-{i}.png')
            li.append((f'{w}/{k}-{i}.png',(T[i+1]-T[i])+(.6 if i==s['z'] else 0)))
    open(f'{w}/l.txt','w').write(''.join(f"file '{f}'\nduration {d:.4f}\n" for f,d in li)+f"file '{li[-1][0]}'\n")
    np.concatenate(ys).astype(np.float32).tofile(f'{w}/a.f32');o=f"{OUT}/{s['key']}.mp4"
    tot=sum(len(y) for y in ys)/SR
    subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',f'{w}/l.txt','-f','f32le','-ar',str(SR),'-ac','2','-i',f'{w}/a.f32','-vf','fps=10,scale=780:1688','-c:v','libx264','-preset','medium','-crf','24','-tune','stillimage','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-t',f'{tot:.3f}','-movflags','+faststart',o],check=True)
    print(o,round(os.path.getsize(o)/1e6,2),'MB',round(tot,1),'秒')
if __name__=='__main__':
    for j in map(int,sys.argv[1:]):main(j)
