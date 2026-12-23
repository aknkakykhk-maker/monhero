# 作り直した技の音(monsuc-2.py)を monsuc-table.json へ入れる。monsuc-assign.py を回した後は、必ずこれも回す
#   WORK=… python3 monsuc-2-assign.py <前の battle-se のフォルダ>   当たりの大きさを、前の表の同じ技とそろえる(±は整数dB)
import json,re,sys,os,subprocess
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H+'/measure')
# 技 → (溜め, 放つ, 当たり)。空 = 無し。見本6技の大きさは社長が聞いたまま(後ろの数)
SIX={'聖光よ奇跡を灯せ':('ga-wing',-3,'',0,'h2-bless-{n}',1),'なげキッス':('',0,'g2-kiss-{n}',-4,'h2-kiss-{n}',1),'サイコキネシス':('ga-stone',-4,'',0,'h2-lift-{n}',1),'レイ':('ga-small',-7,'g2-ray-{n}',-4,'h2-ray-{n}',0),'すてきステッキ':('ga-ghost',-4,'g2-wand',-5,'h2-wand-{n}',1),'オーロラゲート':('ga-slab',-3,'',0,'h2-veil-{n}',0)}
NEW={'終焉に救いを与えよ':('ga-wing','','t2-sukui'),'神光よ汚れを祓え':('ga-wing','','t2-harai'),'祈れ輪廻の環よ':('ga-wing','','t2-wa'),'白き誓い切なる願い':('ga-wing','','t2-chikai'),'導け神光の道標':('ga-wing','','t2-michi'),'天の慈悲よ示されよ':('ga-wing','','t2-jihi'),'今こそ真なる目醒め':('ga-wing','','t2-mezame'),
'メロディタクト':('ga-baton','g2-baton','t2-baton'),'メロディタクトライト':('ga-baton','g2-baton','t2-baton-l'),'ブラックノートライト':('ga-baton','g2-baton','t2-baton-d'),
'キッス':('','g2-kiss-big','t2-kiss-big'),'デュアルキッス':('','g2-kiss-dual','t2-kiss-dual'),'エクリプスキッス':('','g2-kiss-low','t2-kiss-ecl'),'アクアキッス':('','g2-kiss-water','t2-kiss-aqua'),'プレゼントキッス':('','g2-gift','t2-gift'),
'ドリームパワー':('ga-dream','','t2-dream'),'ダークパワー':('ga-dream','','t2-dream-d'),'求愛':('ga-heart','','t2-love-silk'),'ラブインパクト':('ga-heart','','t2-love-hit'),'メロメロハート':('ga-heart','','t2-love-melo'),'ゆうわく':('ga-tails','','t2-love-tail'),
'マリーランドアーチ':('ga-march','','t2-parade-arch'),'スウィートパレード':('ga-march','','t2-parade-sweet'),'悪夢フィナーレ':('ga-march-d','','t2-parade-dark'),'オーロラハック':('ga-leaf','','t2-veil-leaf'),'ダークオーロラ':('ga-dream','','t2-veil-dark'),
'テレパシー':('ga-eye','','t2-telepathy'),'我が瞳の真理を見よ':('ga-eye','','t2-gaze'),'九重神眼':('ga-tails','','t2-nine'),
'トリオビームX':('ga-slab','g2-trio-x','t2-trio-x'),'トリオビームY':('ga-slab','g2-trio-y','t2-trio-y'),'トリオビームZ':('ga-slab','g2-trio-z','t2-trio-z'),'トリオビーム∞':('ga-slab','g2-trio-inf','t2-trio-inf'),
'ピンクバースト':('ga-baton','','t2-pink'),'ルミナスレイ':('ga-fairy','g2-ray-wide','t2-ray-wide'),'セイクリッドレイ':('ga-wing','g2-ray-holy','t2-ray-holy'),'ソウルビーム':('ga-ghost','g2-ray-soul','t2-ray-soul'),'グリーンライト':('ga-leaf','g2-ray-leaf','t2-ray-leaf'),'運命のコイン':('','g2-flip','t2-coin')}
# 溜めの音だけを替える技(当たりは前のまま)
ONLY={'ga-body':'暗けい ライジングブースト','ga-fairy':'ビッグバン コズミックバン','ga-big':'ツインビッグバン カオスビッグバン ノヴァコズミックバン カオスコズミック エクリプスノヴァ','ga-ghost':'RSF','ga-book':'アルスマグナ アルカナフレア',
'ga-ember':'ワンダーブレイズ クリムゾンノヴァ クリムゾンブレイク 灰よ還りて聖火となれ','ga-static':'プラズマ スタナーブリッツ フォルターブリッツ','ga-cloud':'サンダー ギガサンダー 雷撃 超雷撃 ナイトサンダー アビスサンダー ライトニング ギガライトニング ホーリーライトニング ダークライトニング','ga-clock':'クロノキネシス','ga-tails':'煉獄九尾陣'}
KEEP=['歌う','ピアノワルツ','ドクロ音符ショット','黒音符バースト','メリークリスマス','ジングルベル']   # 歌・音符・鈴は、音の高さがあって自然なのでそのまま
if __name__=='__main__':
    import all_techs as A,numpy as np
    old=json.load(open(sys.argv[1]+'/monsuc-table.json'));D=json.load(open(A.TP));T=D['tech'];L=lambda n:A.C.get(n) if n in A.C else A.C.setdefault(n,A.ld(A.F[n]))
    G=lambda v:10**(v/20)
    def lev(e,db=0):
        for a in e['go']+e['land']:
            for v in'12':
                k=a[1].replace('{n}',v)
                if k in A.F:L(k)
        x,I,_,an=A.render(e);r=int(an['release']*44.1);return A.rms(x[I-100:])+db,np.abs(x).max()*G(db),A.rms(x[:r]) if r>2300 else -99
    n=0
    for t,(g,gd,r,rd,h,hd) in SIX.items():T[t]={'go':([['gather',g,0,gd]] if g else [])+([['release',r,0,rd]] if r else []),'land':[['hit',h,0,hd]]};D['techDb'].pop(t,None);n+=1
    def fitg(t):      # 溜め: 当たりより14dBほど小さく
        g=T[t]['go'][0];h=lev(T[t])[0]
        for d in range(-12,1):
            g[3]=d
            if lev(T[t])[2]>=h-14:break
    for t,(g,r,h) in NEW.items():
        o=lev(old['tech'][t],old['techDb'].get(t,0))[0];o=min(max(o,-12.8),-10.6)
        e=T[t]={'go':([['gather',g,0,-6]] if g else [])+([['release',r,0,-5]] if r else []),'land':[['hit',h,0,0]]};D['techDb'].pop(t,None)
        for d in range(4,-5,-1):
            e['land'][0][3]=d;q=lev(e)
            if q[0]<=o+.5 and q[1]<=.8:break
        if g:fitg(t)
        n+=1
    for g,s in ONLY.items():
        for t in s.split():
            e=T[t];i=[k for k,a in enumerate(e['go']) if a[1] in('go-swell',g)];assert len(i)==1,t;e['go'][i[0]]=['gather',g,0,-6];e['go'].insert(0,e['go'].pop(i[0]));fitg(t);n+=1
    D['big']=[['cut','band-cloth',0,-2]]
    s=json.dumps(D,ensure_ascii=False,indent=1);s=re.sub(r'\[\s+("[^"\[\]]+"),\s+("[^"\[\]]+"),\s+(-?\d+),\s+(-?\d+)\s+\]',r'[\1,\2,\3,\4]',s);open(A.TP,'w').write(s)
    print('入れた技',n);print('go-swell が残る技',[t for t,e in T.items() if any(a[1]=='go-swell' for a in e['go'])])
