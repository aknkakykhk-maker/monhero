# 音を付けるための時刻の表。 python3 sound-times.py <撮った new.json> <出す先のフォルダ> <動画の名前>
import json,sys
d=json.load(open(sys.argv[1]));D=sys.argv[2].rstrip('/')+'/';V=sys.argv[3];T=d['times'];M=d['mark']
K=dict(bump='もち肌の体当たり(潰れて弾む)',flick='指ではじく(一点の光・空気の輪・小石)',upper='下から突き上げる風と砂',reach='岩の腕が伸びてぶつかる',shock='はじいた空気の輪が飛ぶ',lick='舌でなめ上げる・水滴',storm='花びらで包んで3回斬る',cannon='もちの粒まじりの太い光線')
f=lambda t,v:'—' if v is None else f"{(t['at']+v)/1000:.2f}"
o=["# モンサクの試合の見本: 音を付けるための時刻","",f"動画 [`{V}`]({V})(右の「後」)の、はじめからの秒。元は `sound-times.json`(行の始まりからのms)。毎秒30コマの撮影なので、最大0.03秒ずれる。作り直し: `tools/success/bout-fx/sound-times.py`","","## 技","","| 技 | 出す側 | 起きること | 帯 | 溜め | 放つ | 当たる | 続けて当たる | 終わり | はじける | 画面に付く | 落ちる | 結果 |","| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |"]
for t in T:
    r='外れ' if t['res']=='evade' else 'ガード' if t['res']=='guard' else 'とどめ(大技)' if t['fin'] else '会心' if t['crit'] else f"当たり(強さ{t['lv']})"
    j=lambda a:'・'.join(f(t,x) for x in a) or '—'
    o.append('| '+' | '.join([t['name'],'もちまる' if t['d']>0 else 'ゴウリキ',K[t['kind']],f(t,t['cut']),f(t,t['gather']),f(t,t['release']),f(t,t['hit']),j([t['hit']+x for x in t['multi'][1:]]),f(t,t['sustainEnd']),f(t,t['blast']),j(t['stick']),f(t,t['down']),r])+' |')
m0=M[0][0];R=[(m0+x,'もちまるの足音') for x in (213,367,520)]+[(m0+630,'ゴウリキの足音'),(m0+980,'ゴウリキが着く'),(m0+1750,'FIGHT!'),(M[-1][0],'勝利! の字')]
for m in M:
    if m[1]=='move' and 11500<m[0]<12600:R+=[(m[0],'もちまるが吹き飛ぶ(回る)'),(m[0]+430,'もちまるが地面へ落ちる')]
    elif m[1]=='move':R+=[(m[0]+110,'踏み切る'),(m[0]+580,'着地')]
    elif m[1]=='guard':R.append((m[0],'ガードの構え'))
    elif m[1]=='blow':R.append((m[0]+210,'吹き飛ばし(手をふる)'))
    elif m[1]=='charge':R.append((m[0],'ガッツをためる'))
    elif m[1]=='ko':R.append((m[0]+70,'K.O. の字'))
o+=["","## 技のほか","","| 時刻 | 起きること |","| --- | --- |"]+[f"| {t/1000:.2f} | {x} |" for t,x in sorted(R)]+[""]
open(D+'SOUND-TIMES.md','w').write('\n'.join(o));json.dump({'times':T,'rows':M},open(D+'sound-times.json','w'),ensure_ascii=False,indent=0)
for t in T:print(t['name'],f(t,t['hit']),t['kind'],[f(t,x) for x in t['stick']])
