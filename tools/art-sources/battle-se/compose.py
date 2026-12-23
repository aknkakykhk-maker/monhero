# 技ごとの組み方: 絵の瞬間(moves-marks.json の名前)に、部品(parts.py)をどの高さ・大きさで重ねるか
#   書き方: '瞬間:部品 部品 | 瞬間:部品 …'   部品 = 名前[*高さの倍率][^くり返しごとの倍率][@大きさdB][>ずらすms]  例 slap*1.1^.95@-2>20
#   瞬間 = 絵の側の名前のほか hit・mid・last・multi。続く時刻の一部だけ = multi#1-3(0から)。名前の頭の x- は専用の音・v- などはそのまま前の音・ほかは p- の部品
#   当たりより前の瞬間は「外れ・ガードでも鳴る」、当たりから後は「当たった時だけ」に自動で分かれる(頭に ! を付けると前の組・+ で後ろの組)
#   当たった瞬間の音は、必ず hit・mid・last・multi に置く。相手が静まる瞬間(hush など)には何も置かない = 間
#   python3 compose.py → monsuc-table.json を作り直す。そのあと measure/compose_check.py --fit(大きさをそろえる)→ --write
import json,re,os,glob,sys
H=os.path.dirname(os.path.abspath(__file__))+'/'
T={}
def fam(sp,text):
    for l in text.strip().split('\n'):
        l=l.strip()
        if l and not l.startswith('#'):n,_,r=l.partition(' = ');T[f'{sp}/{n.strip()}']=r
fam('ham','''
正拳 = stance:stance breath-in@-3 | hit:hit-l*1.1 | blow:through*.9 | blow:skid*.8@-3>60
バックナックル = turn:cloth | swing:swing-m*1.2 | hit:slap*.85 hit-m*1.05@-2 | spin:spin*.9@-3 | dizzy:step*.9@-3 step*1.1@-5>170
超バックナックル = crouch:stance*.85 | spin:whirl*1.1@-1 | hit:hit-m@-2 | hammer:swing-l*1.3@-4 | last:hit-xl | crater:crumble@-3>120
ワン・ツー = step:dash*1.3@-3 | hit:hit-s*1.15@-3 | two:hit-m | last:through*1.05
飛び蹴り = run:step*1.2^1.06 | jump:leap*1.1 | hit:kick needle*.8@-6 | hit:gust*1.2@-6>40 | land:thud
おなら = turn:cloth*1.1@-3 | wiggle:squeak*.8^1.08@-3 | pu:onara-s*1.15 | blast:onara-l*1.1@-2 | hit:push*1.2@-1 | mid#1:gust*1.2@-6 | last:gust@-2 | land:thud
後ろ蹴り = turn:cloth | hit:kick*.8 hit-l*.9 | fly:swing-l*1.2 | wall:thud-l*.75@-5 | back:step@-2
ドラゴンパンチ = crouch:gather-l*1.3 | hit:hit-l*.85 | dragon:x-ham-ryu-up | roar:roar*.8@-5 | last:thud-l
大砲屁 = inhale:breath-in-l*.95 | full:stretch*.7@-2 | turn:cloth@-2 | hit:x-ham-taihou | last:gust-l*.9@-6 | recoil:whirl*1.3@-6 | plop:squash*1.2@-5
超飛び蹴り = leap:leap-l | star:glint*1.2 | fall:x-ham-star*2.4@-1>-130 | hit:kick*.8 crash@-3 | bounce:soar*1.2@-3 | last:burst-l*1.1@-2 | land:thud-l@-3
回し蹴り = windup:stance*1.1 | hit:kick*1.15@-4 | mid#1-3:kick*1.2^1.06@-3 | mid:swing-m*1.1^1.1@-4 | last:hit-l | last:storm*1.5@-6 | land:thud
瞬撃 = focus:stance*.9 | vanish:vanish | multi#0-7:hit-s*.95^1.03@-5 | multi#0-7:swing-s^1.03@-4 | cross:dash*1.4@-2 | appear:appear@-3 | tap:tap | multi#8-12:hit-m*.9^1.06@-5 | last:x-ham-shun | land:thud@-2
ドラゴンキック = sink:stance*.9 gather-l*1.3@-4>230 breath-in@-2>250 | slide:skid*1.2@-2 | hit:kick*.9 | dragon:x-ham-ryu-up*1.15@-3 | roar:roar*.9@-5 | dive:drop-in*.8 | mid#1:swing-xl*1.2@-3 | last:x-ham-ryu-down | land:thud@-4
暗けい = walk:step*.9@-3 step*.95@-4>220 | hit:palm*1.2@-8 | bow:cloth@-4 | turn:step@-5 | doubt:heart*.8@-2 | leak:crack*1.3@-4 crumble*1.4@-4 | last:x-ham-ankei | land:thud-l*.9@-3
''')
fam('tiger','''
かみつき = growl:growl | leap:dash*1.1 | hit:bite*.95 | shake:munch*1.1^.95@-1 cloth*1.2@-5 | last:bite-l*1.15 | land:v-c-paws@-4
ひっかき = crouch:stance*1.2@-2 | dash:dash*1.4 | hit:claw*1.15@-2 | skid:skid*1.4@-3 | last:cut-open*1.15 | open#1-2:cut-s^1.1@-4 | leap:leap*1.2@-3 | land:v-c-paws@-4
体当たり = crouch:growl*1.15@-3 | pass:dash-l*1.1 | brake:skid*1.2 | ram:dash*.9@-2 | hit:hit-l | last:crumble@-4 | slide:skid-l*1.2@-2 | leap:leap@-4 | land:v-c-paws@-4
雷撃 = spark:charge-e*1.3 | hit:poke*.9@-1 spark@-3 | run:zap-run*1.2@-3 | last:zap bolt*1.1@-3
ワンツー = crouch:stance*1.2@-2 | hit:claw*.95@-2 | turn:skid*1.5@-3 | mid#1:claw*1.05@-1 dash*1.2@-4 | last:cut-open cut-m*.9@-3
影撃 = sink:shadow | run:shadow*1.5@-2 | pool:dark-in*2.2@-3 | rise:leap*.9 | hit:claw*.8 dark-hit*1.2@-3 | last:cut-open*.8 | out:v-c-paws@-4
冷気弾 = inhale:ice-in | shot:ray-thin*1.1 | hit:ice-late | frost:ice-spike*1.2@-5 ice-spike*.95@-4>110 ice-spike*1.1@-3>220 | last:ice-break
超雷撃 = jump:leap | catch:bolt*1.1@-3 | stamp:stomp@-4 | run:zap-run*1.3@-4 | hit:spark@-1 | last:bolt-l | fall:thud-l@-4
コンビネーション = crouch:growl*1.1@-3 | hit:claw*1.1@-2 | mid#1:whip*.8@-2 | mid#2:hit-m*.9@-1 | mid#3:kick@-1 | tie:shrink*1.2 | last:burst | fall:thud@-2
空中回転アタック = jump:leap*1.1 | spin:whirl*1.3@-1 | dive:drop-in*1.3 | mid:hit-s*.9^1.06@-3 | mid:grind*1.2@-6 | last:cut-open cut-thin@-3 | back:flip@-4 | land:v-c-paws@-4 | fall:thud@-3
雷撃コンボ = spark:charge-e*1.2 | burst:vanish*.9 | mid:zap*1.15^1.06@-2 | mid:dash*1.3^1.05@-4 | stop:skid*1.4@-4 | chain:zap-run*1.4@-2 | last:bolt-l*1.1 | fall:thud@-2
ブリザード = howl:howl | storm:frost-wind | hit:ice-spike | mid#1-2:ice-spike*.9^.9 | howl2:howl*1.3@-3 | last:x-tig-iceking | land:thud-l@-4
突き刺し = scrape:skid*1.5^.92 | point:gather*.8 | dash:dash*1.5 | hit:needle hit-m@-2 | mid#1:through@-1 | last:swing-l*1.1 grab@-3 | land:thud-l@-2
落雷共鳴 = charge:thunder-far | stomp:stomp^.95@-3 | hit:bolt*1.15@-3 | mid#1-2:bolt*1.05^.92@-2 | hum:zap-run*.8@-3 | rear:roar*1.1@-6 | last:x-tig-3bolt | fall:thud-l@-4
終狼咆哮 = moon:dark-in*.9@-2 | rise:x-tig-wolf-rise | inhale:breath-in-l*2 | hit:x-tig-wolf-roar | mid#1-2:voice-big*.6^.9@-7 | charge:dash-l*.6 | last:x-tig-wolf-tear | land:thud-l@-4
ライジングブースト = gather:x-tig-sky*1.9>0 thunder-far*.9>60 | bolt:drop-in*1.6@-2 | struck:x-tig-struck@-2 | clad:zap-run*.8@-6 | pulse1:zap*.8@-6 | pulse2:zap*.92@-4 | pulse3:zap*1.05@-2 gust*.8@-5 | dash:dash-l*1.3 | hit:needle*.7 zap*.8@-2 | wall:zap-run*.9@-3 | collect:charge-e*2.5@-2 | last:x-tig-boost | land:thud-l@-4
''')
def rows(name,mk):
    go,land=[],[]
    for c in T[name].split('|'):
        a,_,ps=c.strip().partition(':');f=a[0] if a[0] in'!+' else '';a=a.lstrip('!+');b=a.split('#')[0]
        v=mk['marks'].get(b);early=b not in('hit','mid','last','multi') and v is not None and (v[0] if isinstance(v,list) else v)<0
        if b not in('hit','mid','last','multi') and v is None:raise SystemExit(f'{name}: 絵に無い瞬間 {b}')
        for p in ps.split():
            m=re.fullmatch(r'([a-zA-Z0-9{}-]+)((?:[*^@>]-?[\d.]+)*)',p)
            if not m:raise SystemExit(f'{name}: 読めない {p}')
            o=dict((x[0],float(x[1:])) for x in re.findall(r'[*^@>]-?[\d.]+',m[2]));n=m[1];n=n if n[:2] in('x-','v-') else 'p-'+n
            r=[a,n,int(o.get('>',0)),o.get('@',0.0)]
            if '*' in o or '^' in o:r.append(o.get('*',1.0))
            if '^' in o:r.append(o['^'])
            q=a.partition('#')[2];L={'hit':1,'multi':len(mk['multi']),'mid':len(mk['multi'])-1,'last':1}.get(b)
            if L is None:L=len(v) if isinstance(v,list) else 1
            if q and max(int(x) for x in q.split('-') if x)>=L:raise SystemExit(f'{name}: {a} の番号が、続く時刻の数 {L} をこえる')
            if len(mk['multi'])==1 and b=='mid':raise SystemExit(f'{name}: 1回だけの技に mid')
            (go if (early and f!='+') or f=='!' else land).append([int(x) if isinstance(x,float) and x==int(x) else x for x in r])
    return go,land
exec(open(H+'compose_more.py').read()) if os.path.exists(H+'compose_more.py') else None
if __name__=='__main__':
    D=json.load(open(H+'monsuc-table.json'));FM=json.load(open(H+'families.json'));MV=json.load(open(H+'moves-marks.json'));bad=0
    D['tech']={k:v for k,v in D['tech'].items() if not('/' in k and k in T)}
    FIT=json.load(open(H+'compose-fit.json')) if os.path.exists(H+'compose-fit.json') else {}
    D.setdefault('techFinLandDb',{})
    for n in T:
        go,land=rows(n,MV[n]);k=n if len(FM[n.split('/')[1]])>1 else n.split('/')[1]
        for r in go+land:
            if not os.path.exists(H+f'monsuc/{r[1]}.mp3'):print('音が無い',n,r[1]);bad=1
        D['tech'][k]={'go':go,'land':land}
        for d in('techDb','techCritLandDb','techFinLandDb'):D[d].pop(k,None)
        if n in FIT:
            a,c,f=FIT[n]
            if a:D['techDb'][k]=a
            D['techCritLandDb'][k]=c
            if f!=D['finLandDb']:D['techFinLandDb'][k]=f
    if bad:raise SystemExit(1)
    s=json.dumps(D,ensure_ascii=False,indent=1);s=re.sub(r'\[\s+("[^"\[\]]+"),\s+("[^"\[\]]+"),((?:\s+-?[\d.]+,?)+)\s+\]',lambda m:'['+m[1]+','+m[2]+','+re.sub(r'\s+','',m[3])+']',s);open(H+'monsuc-table.json','w').write(s);print('組んだ技',len(T))
