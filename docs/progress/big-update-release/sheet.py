# 撮り比べの写真から、社長に見せる前後の一覧を作る(1枚に多くても12画面)。使い方: python3 -I sheet.py <visual-compareの場所> <出力先>
import sys,os
from PIL import Image,ImageDraw,ImageFont,ImageChops
src,out=sys.argv[1],sys.argv[2];os.makedirs(out,exist_ok=True)
NAME={'home':'ホーム','home-changelog':'お知らせ','home-assistant-menu':'助手のメニュー','home-assistant-help':'助手の説明','profile':'プロフィール','replay-list':'イベント回想(一覧)','replay-end':'イベント回想(お話の締め)','mission':'ミッション','gift':'ギフト','temple':'神殿','market':'マーケット','battle-menu':'モンヒロバトル(仕組みを選ぶ)','battle-classic':'クラシック(モード選択)','battle-play':'クラシックの対戦中','settings':'設定','help':'ヘルプ','life-top':'助手ライフ(家)','life-room':'助手ライフ(部屋)','life-town':'助手ライフ(町)','life-bond':'助手ライフ(友情)','life-friend':'助手ライフ(フレンド)','life-profile':'助手ライフ(紹介)','life-masmon':'助手ライフ(マスモン)','beat-top':'モンヒロビート(入口)','beat-songs':'曲えらび','beat-songs-versions':'曲えらび(版がある曲)','beat-songs-versions-rot':'曲えらび(版・横回し)','beat-play':'演奏中','beat-result':'演奏の結果','beat-result-record':'演奏の結果(新記録)','beat-result-fc':'演奏の結果(フルコンボ)','monsuc-home':'モンサクのホーム','monsuc-main':'モンサク(育成ホーム)','monsuc-train':'モンサク(トレーニング)'}
OK={'home':'r1222-060','home-changelog':'r1223-051','market':'r1222-089','settings':'r1222-089','help':'r1222-089','battle-menu':'r1222-089','battle-classic':'r1222-089','battle-play':'r1222-129','life-top':'r1222-159','life-room':'r1222-159','beat-top':'r1222-165','beat-songs':'r1222-165','beat-songs-versions':'r1222-165','beat-songs-versions-rot':'r1222-165','beat-result':'r1222-165','beat-result-record':'r1222-165','beat-result-fc':'r1222-165','beat-play':'r1222-180','monsuc-home':'r1222-074','monsuc-main':'r1222-046','monsuc-train':'r1222-046'}
SZ={'tate':'縦','yoko':'横','pc':'PC','rot':'横回し'}
F='/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc';f=lambda s:ImageFont.truetype(F,s)
CELL={'tate':(270,584),'rot':(270,584),'yoko':(560,259),'pc':(520,325)}
rows=[];missing=[]
for t in ['tate','yoko','pc','rot']:
  for n in NAME:
    a,b=(os.path.join(src,s,t,n+'.png') for s in('base','head'))
    if not(os.path.exists(a) and os.path.exists(b)):
      if os.path.exists(a)!=os.path.exists(b): missing.append((t,n))
      continue
    A,B=Image.open(a).convert('RGB'),Image.open(b).convert('RGB')
    if A.size==B.size:
      d=ImageChops.difference(A,B).convert('L').point(lambda v:255 if v>24 else 0);rate=100*d.histogram()[255]/(A.size[0]*A.size[1])
    else: rate=100
    if rate<0.02: continue
    rows.append((t,n,rate,A,B))
print('変わった画面',len(rows),'片方だけ',missing)
k=0
for grp,title in((False,'番号なし(OK がまだ)'),(True,'OK 済み')):
  for t in ['tate','yoko','pc','rot']:
    g=[r for r in rows if (r[1] in OK)==grp and r[0]==t]
    per={'tate':6,'rot':6,'yoko':6,'pc':6}[t];cols={'tate':3,'rot':3,'yoko':1,'pc':1}[t]
    for i in range(0,len(g),per):
      part=g[i:i+per];cw,ch=CELL[t];w=(cw*2+14);W=cols*w+(cols+1)*24;R=-(-len(part)//cols);H=70+R*(ch+64)+10
      im=Image.new('RGB',(W,H),'#f4f1ea');d=ImageDraw.Draw(im);d.text((24,18),f'{title}・{SZ[t]}  左=いまの本番 右=公開する形',font=f(26),fill='#222')
      for j,(tt,n,rate,A,B) in enumerate(part):
        x=24+(j%cols)*(w+24);y=70+(j//cols)*(ch+64);d.text((x,y+8),NAME[n]+(f'  {OK[n]}' if grp else ''),font=f(22),fill='#8a1c1c' if not grp else '#1c5a2a')
        for q,I in enumerate((A,B)):
          J=I.copy();J.thumbnail((cw,ch),Image.LANCZOS);im.paste(J,(x+q*(cw+14),y+42))
      k+=1;p=os.path.join(out,f'{k:02d}-{"ok" if grp else "mada"}-{t}-{i//per+1}.jpg');im.save(p,quality=86);print(p,im.size,[r[1] for r in part])
