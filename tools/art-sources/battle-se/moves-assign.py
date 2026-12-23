# 1技ずつ作り込んだ技の行を monsuc-table.json へ入れる(monsuc-assign.py → monsuc-2-assign.py → これ、の順)。瞬間の時刻は moves-marks.json
#   {m} は音が1〜3の3本そろっている時だけ。2本なら {n}
#   行 = [合わせる所, 音, ずらすms, 大きさdB]。合わせる所は hit・multi・mid・last のほか、marks の名前(絵の側のファイルに書いてある物。pull-moves.py で読む)。go = 外れ・ガードでも鳴る / land = 当たった時だけ
import json,re,os
H=os.path.dirname(os.path.abspath(__file__))+'/'
# キー = なかまの種類/技の名前(絵の側の data/bout-moves/<種類>.js)。表には、その名前の技を1つの種類だけが使うなら名前だけで、2つ以上なら「種類/名前」で入れる(ほかの種類は前の音のまま)
ROWS={
'ham/正拳':([('stance','v-seiken-stance',-3)],[('hit','v-seiken-hit',1),('gust','v-seiken-gust',-5),('skid','v-seiken-skid',-6)]),
'ghost/大パンチ':([('swell','v-daipunch-swell',-5),('deflate','v-daipunch-deflate',-8)],[('hit','v-daipunch-hit',2),('roll1','v-daipunch-roll-1',-5),('roll2','v-daipunch-roll-2',-5),('roll3','v-daipunch-roll-3',-5)]),
'illumine/ストレート':([('step','v-straight-step',-2)],[('hit','v-straight-hit',1),('knee','v-straight-knee',-5)]),
'ham/バックナックル':([('swing','v-back-swing',-5)],[('hit','v-back-hit',1),('spin','v-back-spin',-7),('dizzy','v-back-dizzy',-4)]),
'ham/超バックナックル':([('whirl','v-superback-whirl',-7)],[('mid','v-superback-hit-1',-1),('last','v-superback-hit-2',1),('slam','v-superback-slam',-1),('bound','v-superback-bound',-7)]),
'suezo/クロノキネシス':([('tick','v-chrono-tick',0),('clockstop','v-chrono-stop',-5),('mark1','v-chrono-mark-1',3),('mark2','v-chrono-mark-2',3),('mark3','v-chrono-mark-3',3),('mark4','v-chrono-mark-1',3)],[('multi','v-chrono-hit-{m}',0),('shatter','v-chrono-shatter',-5),('fall','v-chrono-fall',-6)]),
'kuromy/恨み帳メテオ':([('write','v-urami-write',-1),('throw','v-urami-throw',-5),('drop','v-urami-drop',-5)],[('hit','v-urami-hit',1),('shut','v-urami-shut',-1),('open','v-urami-open',-5),('paper','v-urami-paper',-3),('pop','v-urami-pop',-6)]),
# ---- ライガー(tiger)。marks のうち、続けて当たる所と同じ時刻の物(two・tail・head・drop・burst・roar など)は、当たりの音が受け持つ ----
'tiger/かみつき':([('growl','v-kami-growl',-6),('jump','v-kami-jump',-4)],[('hit','v-kami-hit',1),('shake','v-kami-shake-{m}',-1),('letgo','v-kami-letgo',-5)]),
'tiger/ひっかき':([('hop','v-hikka-hop',-5),('rise','v-hikka-rise',-3)],[('hit','v-hikka-hit',1),('tear','v-hikka-tear',-4)]),
'tiger/体当たり':([('run','v-taiatari-run-{n}',-2)],[('hit','v-taiatari-hit',1),('skid','v-taiatari-skid',-6)]),
'tiger/雷撃':([('charge','v-rai-charge',0)],[('hit','v-rai-hit',0),('shock','v-rai-shock',-5),('slump','v-rai-slump',-3)]),
'tiger/ワンツー':([('stand','v-wantsu-stand',-4)],[('mid','v-wantsu-hit-1',-1),('last','v-wantsu-hit-2',1),('slide','v-wantsu-slide',-1)]),
'tiger/影撃':([('sink','v-kage-sink',-4),('run','v-kage-run',-5),('burst','v-kage-burst',-6)],[('hit','v-kage-hit',1),('land','v-c-paws',-2)]),
'tiger/冷気弾':([('breathe','v-reiki-breathe',-5),('blow','v-reiki-blow',-3)],[('hit','v-reiki-hit',1),('freeze','v-reiki-freeze',-4),('crack','v-reiki-crack',-4)]),
'tiger/超雷撃':([('leap','v-chorai-leap',-5),('catch','v-chorai-catch',-5),('stamp','v-chorai-stamp',-4)],[('mid','v-chorai-hit-1',-2),('last','v-chorai-hit-2',0),('pillar','v-chorai-pillar',-6),('fall','v-c-fall-2',-6)]),
'tiger/コンビネーション':([('run','v-combi-run',-3)],[('mid','v-combi-hit-{m}',-1),('last','v-combi-hit-4',1),('flip','v-combi-flip',-5),('bound','v-c-fall-3',-9)]),
'tiger/空中回転アタック':([('jump','v-kaiten-jump',-5),('spin','v-kaiten-spin-{m}',-4)],[('mid','v-kaiten-hit-{m}',-1),('last','v-kaiten-hit-4',0),('grind','v-kaiten-grind',-6),('land','v-c-paws',-2)]),
'tiger/雷撃コンボ':([('charge','v-raicombo-charge',2)],[('mid','v-raicombo-hit-{m}',-1),('last','v-raicombo-hit-4',0),('push','v-raicombo-push',-3)]),
'tiger/ブリザード':([('howl','v-blizzard-howl',-4),('wind','v-blizzard-wind',-6)],[('mid','v-blizzard-hit-{m}',-2),('last','v-blizzard-hit-4',1),('bury','v-blizzard-bury',-3)]),
'tiger/突き刺し':([('scrape','v-tsuki-scrape-{n}',-2),('dash','v-tsuki-dash',-4)],[('hit','v-tsuki-hit',1),('lift','v-tsuki-lift',-1),('toss','v-tsuki-toss',-5),('land','v-c-fall-4',-3)]),
'tiger/落雷共鳴':([('stomp','v-kyomei-stomp-{m}',-4),('rear','v-kyomei-rear',-4)],[('mid','v-kyomei-hit-{m}',-2),('last','v-kyomei-hit-4',0),('fall','v-c-fall-1',-6)]),
'tiger/終狼咆哮':([('inhale','v-shuro-inhale',-5),('shadow','v-shuro-shadow',-5)],[('multi','v-shuro-hit-{m}',-1),('fall','v-c-fall-4',-4)]),
'tiger/ライジングブースト':([('charge','v-rising-charge',-5),('dash','v-rising-dash',-5)],[('hit','v-rising-hit-1',0),('rise','v-rising-rise',-5),('top','v-rising-hit-2',0),('crash','v-rising-hit-3',0)]),
}
if __name__=='__main__':
    D=json.load(open(H+'monsuc-table.json'));D['tech']={k:v for k,v in D['tech'].items() if '/' not in k}
    FM=json.load(open(H+'families.json'));key=lambda k:k if len(FM[k.split('/')[1]])>1 else k.split('/')[1]
    for n0,(g,l) in ROWS.items():
        n=key(n0);D['tech'][n]={'go':[[a,s,0,d] for a,s,d in g],'land':[[a,s,0,d] for a,s,d in l]};D['techDb'].pop(n,None);D.get('techCritLandDb',{}).pop(n,None)
    MV=json.load(open(H+'moves-marks.json'));bad=[(n,a) for n,r in ROWS.items() for a,_,_ in r[0]+r[1] if a not in('hit','multi','mid','last') and a not in MV[n]['marks']];print('絵に無い瞬間',bad)
    s=json.dumps(D,ensure_ascii=False,indent=1);s=re.sub(r'\[\s+("[^"\[\]]+"),\s+("[^"\[\]]+"),\s+(-?\d+),\s+(-?\d+)\s+\]',r'[\1,\2,\3,\4]',s);open(H+'monsuc-table.json','w').write(s);print('入れた技',len(ROWS),'/ 種類つきの行',[k for k in D['tech'] if '/' in k])
