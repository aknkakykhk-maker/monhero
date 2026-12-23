# 1技ずつ作り込んだ技の行を monsuc-table.json へ入れる(monsuc-assign.py → monsuc-2-assign.py → これ、の順)。瞬間の時刻は moves-marks.json
#   行 = [合わせる所, 音, ずらすms, 大きさdB]。合わせる所は hit・multi・mid・last のほか、marks の名前。go = 外れ・ガードでも鳴る / land = 当たった時だけ
import json,re,os
H=os.path.dirname(os.path.abspath(__file__))+'/'
ROWS={
'正拳':([('stance','v-seiken-stance',-3)],[('hit','v-seiken-hit',1),('gust','v-seiken-gust',-5),('skid','v-seiken-skid',-6)]),
'大パンチ':([('swell','v-daipunch-swell',-5),('deflate','v-daipunch-deflate',-8)],[('hit','v-daipunch-hit',1),('roll','v-daipunch-roll-{m}',-5)]),
'ストレート':([('step','v-straight-step',-2)],[('hit','v-straight-hit',1),('knee','v-straight-knee',-5)]),
'バックナックル':([('swing','v-back-swing',-5)],[('hit','v-back-hit',1),('spin','v-back-spin',-7),('dizzy','v-back-dizzy',-4)]),
'超バックナックル':([('whirl','v-superback-whirl',-7)],[('mid','v-superback-hit-1',-1),('last','v-superback-hit-2',0),('slam','v-superback-slam',-1),('bound','v-superback-bound',-7)]),
'クロノキネシス':([('tick','v-chrono-tick',0),('stop','v-chrono-stop',-5),('mark','v-chrono-mark-{m}',3)],[('multi','v-chrono-hit-{m}',-1),('shatter','v-chrono-shatter',-4),('fall','v-chrono-fall',-6)]),
'恨み帳メテオ':([('write','v-urami-write',-1),('throw','v-urami-throw',-5),('drop','v-urami-drop',-5)],[('hit','v-urami-hit',-1),('shut','v-urami-shut',-1),('open','v-urami-open',-5),('paper','v-urami-paper',-3),('pop','v-urami-pop',-6)]),
}
if __name__=='__main__':
    D=json.load(open(H+'monsuc-table.json'))
    for n,(g,l) in ROWS.items():D['tech'][n]={'go':[[a,s,0,d] for a,s,d in g],'land':[[a,s,0,d] for a,s,d in l]};D['techDb'].pop(n,None);D.get('techCritLandDb',{}).pop(n,None)
    s=json.dumps(D,ensure_ascii=False,indent=1);s=re.sub(r'\[\s+("[^"\[\]]+"),\s+("[^"\[\]]+"),\s+(-?\d+),\s+(-?\d+)\s+\]',r'[\1,\2,\3,\4]',s);open(H+'monsuc-table.json','w').write(s);print('入れた技',len(ROWS))
