import json,sys,subprocess,re
D='docs/progress/beat-quest-combo-names-2026-12-25/'
src=subprocess.check_output(['git','show','origin/claude/beat-quest-combo-d16-20261225:monster-hero/src/parts/39-beat-quest-combo.jsx'],text=True)
lin=subprocess.check_output(['git','show','origin/claude/beat-quest-combo-d16-20261225:monster-hero/src/parts/39-beat-quest-combo-lines.jsx'],text=True)
js=src.split('const BEAT_QUEST_COMBO_KEY')[0]+lin+"\nconsole.log(JSON.stringify(BEAT_QUEST_COMBOS.map(c=>({...c,say:beatQuestComboSay(c),l:BEAT_QUEST_COMBO_LINES[c.id]}))))"
C={c['id']:c for c in json.loads(subprocess.check_output(['node','-e',js],text=True))}
JA=dict(Mocchi='モッチー',Tiger='ライガー',Suezo='スエゾー',Golem='ゴーレム',Ham='ハム',Pixie='ピクシー',Mia='ミーア',Kuromy='クロミー',Dreamy='ドリーミィ',KenshiMocchi='剣士モッチー',Eiki='エイキ',Mitarashi='ミタラシ',MelWhip='メルホイップ',Ghost='ゴースト',Spooky='スプーキー',Melody='メロディー',Plant='プラント',Pandora='パンドラ',Illumine='イルミネ',Iblis='イブリース',Ark='アーク',Floriel='フロリエル',Snegurochka='スネグーラチカ',Undine='ウンディーネ',Yaobikuni='ヤオビクニ',Monol='モノリス',Zan='ザン',Oboro='オボロゲソウ',Orihime='オリヒメ',Kyubi='キュービ',Yggdrasil='ユグドラシル')
team=lambda c:'×'.join(JA[s] for s in c['sps'])
def line(c):
    r=[x for x in c['l'][0] if x[0]!=''][:2]
    return ' / '.join((x[1] if x[0]=='*' else f"{JA[c['sps'][x[0]]]}「{x[1]}」") for x in r).replace('{名}','(名前)') or c['l'][0][0][1]
def out(f,o,start,head):
    d=json.load(open(D+f)); t=['# '+d['title'],'',head,'']
    for n,b in ([(start+str(i+1),b) for i,b in enumerate(d['bundles'])] if start=='A' else enumerate(d['bundles'],start)):
        t+= [f'## '+(d['heads'][n-start] if 'heads' in d else f'束{n}'),'']
        for x in b:
            c=C[x['id']]; t+=[f"### {x['id']} {team(c)}(今の名前「{c['name']}」)",'',f"- 話: {x['story']}",*([f"- アニメの間がら: {x['rel']}",f"- 場面との合い方: {x['fit']}"] if 'rel' in x else []),f"- 関係: {c['tie']} / 一言: {c['hint']} / 効果: {c['say']}",f"- 台詞の始め: {line(c)}",'','| 案 | 名前 | なぜ合うか |','| --- | --- | --- |']
            for i,(nm,why) in enumerate(x['a']): t.append(f"| {'ABC'[i]}{'(推奨)' if i==0 else ''} | **{nm}** | {why} |")
            if x.get('done'): t+=['',f"**決定: {x['done']}**"]
            if x.get('hint') and not x.get('done'): t+=['',f"- 一言の直しの案: {x['hint']}"]
            if x.get('note'): t+=['',f"- 気をつける事: {x['note']}"]
            t.append('')
    open(D+o,'w').write('\n'.join(t).rstrip()+'\n'); return d
if __name__=='__main__':
    H='1組に3案。Aがおすすめ。場面の話は、12/25 の時点の新しい場面(枝 `claude/beat-quest-combo-d16-20261225` と、社長の返事待ちの組の枝)に合わせた。名前だけを替える物で、効果と台詞は今のまま。'
    out('first.json','1-saki-15.md',1,H)
    import os
    out('anime.json','3-anime.md','A',open(D+'anime-head.txt').read().strip())
    if os.path.exists(D+'rest.json'): out('rest.json','2-nokori.md',5,open(D+'rest-head.txt').read().strip())
    al=[f"| {c['id']} | {team(c)} | {c['name']} | {c['tie']} | {c['hint']} | {c['say']} |" for c in C.values()]
    open(D+'0-ima-no-ichiran.md','w').write('\n'.join(['# 今の合体技の一覧(78組・12/25)','','表のもとは `monster-hero/src/parts/39-beat-quest-combo.jsx`(枝 `claude/beat-quest-combo-d16-20261225` の時点)。台詞の全部は `39-beat-quest-combo-lines.jsx`。場面の話は、案の表の各組に書いた。','','| 印 | 組 | 今の名前 | 関係 | 一言 | 効果 |','| --- | --- | --- | --- | --- | --- |']+al)+'\n')
    # かぶり
    names={}
    for f in ('first.json','anime.json','rest.json'):
        if os.path.exists(D+f):
            for b in json.load(open(D+f))['bundles']:
                for x in b:
                    for i,(n,w) in enumerate(x['a']):
                        names.setdefault(n,[]).append(x['id']+'ABC'[i])
                        if len(n)>9: print(len(n),x['id'],n)
    print({k:v for k,v in names.items() if len(v)>1}); print(len({v[:-1] for l in names.values() for v in l}))
