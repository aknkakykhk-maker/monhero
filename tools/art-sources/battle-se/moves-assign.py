# 1技ずつ作り込んだ技の行を monsuc-table.json へ入れる(monsuc-assign.py → monsuc-2-assign.py → これ、の順)。瞬間の時刻は moves-marks.json
#   当たった瞬間の音は、marks に同じ時刻の名前があっても必ず hit(部品の検査がそれを見る)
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
# ---- モッチー(mocchi)----
'mocchi/もんた':([('inhale','v-monta-inhale',-4)],[('hit','v-monta-hit',1),('bounce','v-monta-bounce-{n}',-3)]),
'mocchi/もちき':([('jump','v-mochiki-jump',-4)],[('hit','v-mochiki-hit',1),('peel','v-mochiki-peel',-2),('snap','v-mochiki-snap',-4),('land','v-c-paws',-2)]),
'mocchi/ガッチョ':([('bend','v-gaccho-bend',-3)],[('hit','v-gaccho-hit',1),('boing','v-gaccho-boing',-2),('bump','v-gaccho-bump',-2)]),
'mocchi/ローリンモッチ':([('curl','v-rolling-curl',-3),('roll','v-rolling-roll',-4)],[('hit','v-rolling-hit',1),('tumble','v-c-fall-3',-7),('land','v-c-paws',-3),('uncurl','v-rolling-uncurl',-3)]),
'mocchi/ぺろりん':([('lick','v-perorin-lick',-3)],[('hit','v-perorin-hit',3),('snap','v-perorin-snap',-3),('shiver','v-perorin-shiver',0)]),
'mocchi/ガッチャー':([('flat','v-gaccha-flat',-4),('spring','v-gaccha-spring',-5)],[('hit','v-gaccha-hit',1),('seat','v-c-fall-1',-3),('seat2','v-c-fall-3',-10)]),
'mocchi/もっちゃん':([('hop','v-mocchan-hop-{n}',-2)],[('hit','v-mocchan-hit',1),('shrink','v-mocchan-shrink',-3),('fall','v-c-fall-2',-4),('fall2','v-c-fall-3',-10)]),
'mocchi/超ローリンモッチ':([('curl','v-rolling-curl',-3),('rev','v-chororin-rev',-4),('dash','v-chororin-dash',-4)],[('mid','v-chororin-hit-{m}',-1),('last','v-chororin-hit-4',1),('pop','v-chororin-pop',-3)]),
'mocchi/超ガッチョ':([('stretch','v-chogaccho-stretch',-3),('strain','v-chogaccho-strain',-3)],[('hit','v-chogaccho-hit',1),('boing','v-chogaccho-boing-{m}',-1),('crash','v-c-fall-4',-3)]),
'mocchi/もっさま':([('stomp','v-mossama-stomp-{n}',-5)],[('hit','v-mossama-hit',1),('push','v-mossama-push',-4),('fall','v-c-fall-4',-3)]),
'mocchi/もっさまん':([('takeoff','v-mossaman-takeoff',-4),('dive','v-mossaman-dive',-5)],[('hit','v-mossaman-hit',1),('lift','v-mossaman-lift',-4),('stick','v-mossaman-stick',-2),('pose','v-mossaman-pose',-4),('pop','v-mossaman-pop',-3)]),
'mocchi/さくら吹雪':([('spin','v-fubuki-spin',-3),('flow','v-fubuki-flow',-4)],[('multi','v-fubuki-hit-{m}',1),('scatter','v-fubuki-scatter',-1)]),
'mocchi/枝垂ざくら':([('sprout','v-shidare-sprout',-4),('droop','v-shidare-droop',-3),('bind','v-shidare-bind',-3)],[('multi','v-shidare-hit-{m}',0),('release','v-shidare-release',-3),('drop','v-c-fall-2',-3)]),
'mocchi/宵闇ざくら':([('night','v-yoiyami-night',-3),('moon','v-yoiyami-moon',0),('vanish','v-yoiyami-vanish',0)],[('mid','v-yoiyami-hit-1',0),('last','v-yoiyami-hit-2',1),('fall','v-c-fall-1',-5)]),
# ---- ピクシー・ミア(pixie)----
'pixie/はり手':([('swing','v-harite-swing',-3)],[('hit','v-harite-hit',1)]),
'pixie/サンダー':([('cloud','v-thunder-cloud',-2),('spark','v-thunder-spark',0)],[('hit','v-thunder-hit',1)]),
'pixie/レイ':([('charge','v-ray1-charge',-1)],[('hit','v-ray1-hit',1)]),
'pixie/ハイキック':([('step','v-highkick-step',-3),('whip','v-highkick-whip',-4)],[('hit','v-highkick-hit',1),('hop1','v-highkick-hop-1',-4),('hop2','v-highkick-hop-2',-4),('hop3','v-highkick-hop-3',-4)]),
'pixie/ライトニング':([('gather','v-light-gather',0),('sweep','v-light-sweep',-4)],[('hit','v-light-hit',1),('ground','v-light-ground',-3)]),
'pixie/メガレイ':([('charge','v-mega-charge',-3),('fire','v-mega-fire',-5)],[('hit','v-mega-hit',1),('puff','v-mega-puff',0)]),
'pixie/なげキッス':([('kiss','v-nagekiss-kiss',0),('throw','v-nagekiss-throw',-2)],[('hit','v-nagekiss-hit',2),('melt','v-nagekiss-melt',0),('sit','v-c-fall-3',-7)]),
'pixie/ヒールレイド':([('fly','v-heel-fly',-3),('raise','v-heel-raise',-2),('drop','v-heel-drop',-4)],[('hit','v-heel-hit',1),('bounce','v-c-fall-3',-6)]),
'pixie/バン':([('aim','v-ban-aim',1),('trigger','v-ban-shot',-2)],[('hit','v-ban-hit',1),('roll1','v-c-fall-3',-6),('roll2','v-c-fall-1',-8),('blow','v-ban-blow',0)]),
'pixie/ギガレイ':([('fly','v-heel-fly',-5),('charge','v-giga-charge',-3),('fire','v-giga-fire',-5),('erupt','v-giga-erupt-{n}',-4)],[('multi','v-giga-hit-{m}',-1),('fall','v-c-fall-2',-4)]),
'pixie/投げ飛ばし':([],[('hit','v-nage-grab',0),('swing','v-nage-swing-{n}',-2),('release','v-nage-release',-4),('crash','v-nage-crash',3),('bounce','v-c-fall-3',-7)]),
'pixie/ギガサンダー':([('clouds','v-gigathunder-clouds',-3),('near','v-gigathunder-step-1',-4),('half','v-gigathunder-step-2',-4),('close','v-gigathunder-step-3',-4)],[('hit','v-gigathunder-hit-1',1),('last','v-gigathunder-hit-2',-2),('pillar','v-gigathunder-pillar',-6),('fall','v-c-fall-2',-5)]),
'pixie/ビッグバン':([('born','v-bigbang-born',1),('push','v-bigbang-push',-1),('shrink','v-bigbang-shrink',-4)],[('hit','v-bigbang-hit',1),('fall','v-c-fall-4',-5)]),
'pixie/ギガライトニング':([('fly','v-gigalight-fly',-4),('spear','v-gigalight-spear',-2),('throw','v-gigalight-throw',-4)],[('mid','v-gigalight-hit-{m}',-3),('last','v-gigalight-hit-4',-1),('fall','v-c-fall-4',-5)]),
'pixie/ファイトクラウド':([('jump','v-fight-jump',-3)],[('mid','v-fight-hit-{m}',-1),('last','v-fight-hit-6',0),('brawl','v-fight-brawl',-4),('clear','v-fight-clear',-1),('dust','v-fight-dust-{n}',-1)]),
'pixie/コズミックバン':([('open','v-cosmic-open',-3),('stars','v-cosmic-stars',-4)],[('mid','v-cosmic-hit-{m}',-2),('last','v-cosmic-hit-5',1),('fall','v-c-fall-2',-5)]),
'pixie/アストラルレイ':([('star','v-astral-star-{m}',0),('link','v-astral-link',-4),('fire','v-astral-fire',-5)],[('mid','v-astral-hit-{m}',-2),('last','v-astral-hit-5',1),('fall','v-c-fall-4',-5)]),
# ---- 剣士モッチー(kenshi)----
'kenshi/エッジもんた':([('draw','v-edge-draw',-3)],[('hit','v-edge-hit',1),('scrape','v-edge-scrape',-4),('flick','v-edge-flick',-4)]),
'kenshi/もちき・リープ':([('leap','v-leap-dash',-4)],[('hit','v-leap-hit',1),('spin','v-leap-spin',-3),('kneel','v-c-fall-3',-6)]),
'kenshi/エアリアルもっちゃん':([('jump','v-aerial-jump',-4),('flip','v-aerial-flip-{n}',-3)],[('hit','v-aerial-hit',1),('land','v-c-paws',-3)]),
'kenshi/ソニック・リープ':([('leap','v-sonic-leap',-4)],[('mid','v-sonic-hit-1',-1),('last','v-sonic-hit-2',1),('land','v-c-fall-2',-5)]),
'kenshi/ガッチョスラント':([],[('mid','v-slant-hit-1',-1),('last','v-slant-hit-2',1),('slide','v-slant-slide',-2),('snap','v-slant-snap',-3)]),
'kenshi/ガッチャー・クロス':([('draw','v-cross-draw',-2),('clash','v-cross-clash',0)],[('hit','v-cross-hit',1),('crack','v-cross-crack',-2)]),
'kenshi/もっさんスピン':([('spin','v-spin-loop',-5)],[('mid','v-spin-hit-{m}',-1),('last','v-spin-hit-4',0)]),
'kenshi/枝垂れクロス':([('swing','v-sidare-swing-{n}',-4)],[('hit','v-sidare-hit',1),('droop','v-sidare-droop',0)]),
'kenshi/バーストもっさま':([('plant','v-burstmo-plant',-4),('swell','v-burstmo-swell',-3)],[('hit','v-burstmo-hit',1),('bounce1','v-c-fall-1',-5),('bounce2','v-c-fall-3',-7),('pick','v-burstmo-pick',-1)]),
'kenshi/ホリゾンタル・スクエア':([],[('mid','v-square-hit-{m}',0),('last','v-square-hit-4',0),('close','v-square-close',-1)]),
'kenshi/ヴォーパル・ストライク':([('charge','v-vorpal-charge',-3),('thrust','v-vorpal-thrust',-5)],[('hit','v-vorpal-hit',1),('pierce','v-vorpal-pierce',-6)]),
'kenshi/デュアル・サーキュラー':([('ring1','v-dualcir-ring-1',-4)],[('mid','v-dualcir-hit-1',0),('last','v-dualcir-hit-2',1),('ring2','v-dualcir-ring-2',-5),('land','v-c-fall-1',-6)]),
'kenshi/ブラック・チェイン':([('chain','v-chain-out',-3),('wrap','v-chain-wrap',-3)],[('hit','v-chain-hit-1',0),('yank','v-chain-hit-2',0),('last','v-chain-hit-3',1),('scatter','v-chain-scatter',-2)]),
'kenshi/ブラック・テンペスト':([('whirl','v-tempest-whirl',-3),('wind','v-tempest-wind',-5)],[('mid','v-tempest-hit-{m}',-1),('last','v-tempest-hit-4',1)]),
'kenshi/ナイトメア・レイド':([('sink','v-nightraid-sink',-3),('creep','v-nightraid-creep',-1),('rise','v-nightraid-rise-{m}',-3)],[('mid','v-nightraid-hit-{m}',-1),('last','v-nightraid-hit-4',1)]),
'kenshi/ジ・エクリプス':([('sun','v-eclipse-sun',-1),('cover','v-eclipse-cover',-3)],[('mid','v-eclipse-hit-{m}',0),('last','v-eclipse-hit-7',1),('ring','v-eclipse-ring',-2)]),
'kenshi/スターバースト・ストリーム':([('draw','v-starburst-draw',-2)],[('mid','v-starburst-hit-{m}',0),('last','v-starburst-hit-10',1),('stream','v-starburst-stream',-5)]),
'kenshi/黒桜吹雪':([('swing','v-kurozakura-swing',-4),('tide','v-kurozakura-tide',-4)],[('mid','v-kurozakura-hit-1',0),('last','v-kurozakura-hit-2',1),('close','v-kurozakura-close',-2),('sheath','v-kurozakura-sheath',-1)]),
# ---- ザン(zan)----
'zan/シングルショット':([('aim','v-single-aim',-1),('shot','v-single-shot',-2)],[('hit','v-single-hit',1),('clink','v-single-clink',-1)]),
'zan/ミラージュシフト':([('split','v-mirage-split',-2),('fade','v-mirage-fade-{m}',0),('appear','v-mirage-appear',-3)],[('hit','v-mirage-hit',1),('back','v-mirage-back',-1)]),
'zan/レッグアーク':([('crouch','v-legarc-crouch',-1),('sweep','v-legarc-sweep',-4)],[('hit','v-legarc-hit',1),('fall','v-c-fall-1',-2)]),
'zan/ソニックナイフ':([('draw','v-knife-draw',-1),('swing','v-knife-swing',-3)],[('mid','v-knife-hit-1',-1),('last','v-knife-hit-2',1)]),
'zan/スタナーブリッツ':([('charge','v-stunner-charge',-1),('throw','v-stunner-throw',-3)],[('hit','v-stunner-hit',1),('bind','v-stunner-bind',-4),('thump','v-c-fall-2',-4)]),
'zan/ダブルサマー':([('crouch','v-summer-crouch',-1),('flip','v-summer-flip-{n}',-3)],[('mid','v-summer-hit-1',0),('last','v-summer-hit-2',1),('land','v-c-paws',-3),('fall','v-c-fall-1',-4)]),
'zan/フォルターブリッツ':([],[('hit','v-folter-hit-1',1),('lift','v-folter-lift',-1),('shock','v-folter-shock-{m}',0),('drop','v-folter-drop',-2),('thump','v-c-fall-1',-4)]),
'zan/メテオドライブ':([('jump','v-meteor-jump',-4),('gleam','v-meteor-gleam',0),('dive','v-meteor-dive',-5)],[('hit','v-meteor-hit',1),('skid','v-meteor-skid',-4)]),
'zan/ライジングレイヴ':([],[('hit','v-rave-hit-1',0),('dash','v-rave-dash-{m}',0),('heel','v-rave-hit-6',0),('crash','v-rave-crash',0)]),
'zan/アサルトレイド':([('ready','v-assault-ready',-1),('dash','v-assault-dash',-4)],[('hit','v-assault-hit-1',0),('brake','v-assault-brake',-2),('flick','v-assault-flick',-3),('cuts','v-assault-cut-{m}',0),('last','v-assault-hit-5',1),('fall','v-c-fall-1',-6)]),
'zan/ダークホウスト':([('stab','v-dark-stab',-3),('petals','v-dark-petal-{m}',-3)],[('mid','v-dark-hit-1',0),('last','v-dark-hit-2',1),('fall','v-c-fall-2',-5)]),
'zan/アクシズバレット':([('ring','v-axis-ring',-1),('aim','v-axis-aim',-1),('shots','v-axis-shot-{m}',-5)],[('mid','v-axis-hit-{m}',0),('last','v-axis-hit-6',1),('final','v-axis-final',-3),('fall','v-c-fall-4',-5)]),
}
CRIT=json.load(open(H+'moves-crit.json')) if os.path.exists(H+'moves-crit.json') else {}   # 会心の時に当たりを下げる量(技ごと)。measure/fit_crit.py が決める
if __name__=='__main__':
    D=json.load(open(H+'monsuc-table.json'));D['tech']={k:v for k,v in D['tech'].items() if '/' not in k}
    FM=json.load(open(H+'families.json'));key=lambda k:k if len(FM[k.split('/')[1]])>1 else k.split('/')[1]
    for n0,(g,l) in ROWS.items():
        n=key(n0);D['tech'][n]={'go':[[a,s,0,d] for a,s,d in g],'land':[[a,s,0,d] for a,s,d in l]};D['techDb'].pop(n,None);D['techCritLandDb'].pop(n,None)
        if n0 in CRIT:D['techCritLandDb'][n]=CRIT[n0]
    MV=json.load(open(H+'moves-marks.json'));bad=[(n,a) for n,r in ROWS.items() for a,_,_ in r[0]+r[1] if a not in('hit','multi','mid','last') and a not in MV[n]['marks']];print('絵に無い瞬間',bad)
    s=json.dumps(D,ensure_ascii=False,indent=1);s=re.sub(r'\[\s+("[^"\[\]]+"),\s+("[^"\[\]]+"),\s+(-?\d+),\s+(-?\d+)\s+\]',r'[\1,\2,\3,\4]',s);open(H+'monsuc-table.json','w').write(s);print('入れた技',len(ROWS),'/ 種類つきの行',[k for k in D['tech'] if '/' in k])
