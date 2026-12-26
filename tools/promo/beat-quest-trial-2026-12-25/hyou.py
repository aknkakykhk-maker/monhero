#!/usr/bin/env python3
"""組み立ての表(だれが仕上げても、この表だけで組める)を、plan.json と ji.py から書き出す。手で写さない: BASE=<撮った場所> python3 hyou.py <出す場所>(BASE は曲の位置を読むため。無ければ「—」)
出る物: kumitate.json(道具で読む用)・HYOU.md(人が読む用)。秒はコマ数 / 30。切る所・曲・字を直したら、必ず走らせ直す。"""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]; P = json.load(open(HERE + '/plan.json')); FPS = 30
g = {}; t = open(HERE + '/ji.py').read(); exec(t[t.index('OBI = lambda'):t.index('def png(')], g); WORDS, SEC = g['WORDS'], g['SEC']   # 字の言葉・場所・大きさ・消す秒は ji.py が正
CLIP = {'s/story-bell': '03a-story-bell', 's/story-king': '03b-story-king', 's/story-field': '03c-story-field', 'u/starter': '04-aibou', 'u/map': '05-chizu', 'g/gattai-d01': '10a-gattai-mochinori', 'g/gattai-d02': '10b-gattai-pachinko', 'g/gattai-t01': '10c-gattai-trio', 'g/gattai-d05': '10d-gattai-bibiri',
 'p/arm1': '11a-buki-ono', 'p/arm2': '11b-buki-ken', 'p/arm3': '11c-buki-ougi', 'u/gear': '11d-soubi', 'u/forge': '11e-kyouka', 'p/boss-in': '09a-boss-toujou', 'p/boss-tech': '09b-boss-waza1', 'p/boss-tech2': '09c-boss-waza2', 'p/tate': '12a-tate', 'p/yoko': '12b-yoko',
 'e/play1': '06-ensou1', 'e/play2': '07-ensou2', 'e/play3': '08-ensou3', 'e/play4': '09-ensou4', 'e/play5': '10-ensou5'}
STILL = {'BG': 'assets/bq_op_02_windmill.jpg', 'POSTER': 'assets/poster-tate.png'}; YH = round(1080 * 975 / 2110); PLACE = {'full': [0, 0, 1080, 1920], 'obi': [48, 170, 984, 1750], 'yoko': [0, round((1920 - YH) * 0.42), 1080, YH]}   # [左, 上, 幅, 高さ] px
r = lambda x: round(x, 3); S = []; at = 0
for s in P['scenes']:
    parts = []; f = at
    for c in s['cuts']:
        if 'still' in c: n = round(c['sec'] * FPS); parts.append({'file': STILL[c['still']], 'at': r(f / FPS), 'from': 0, 'to': r(n / FPS), 'frames': n, 'place': PLACE['full'], **({'zoom': [1, 1.06]} if c['still'] == 'BG' else {})})
        else: a, b = round(c['from'] * FPS), round(c['to'] * FPS); n = b - a; parts.append({'file': f"clips/{CLIP[c['src']]}.mp4", 'at': r(f / FPS), 'from': r(a / FPS), 'to': r(b / FPS), 'frames': n, 'place': PLACE['yoko' if c['src'] == 'p/yoko' else 'obi' if s.get('obi') else 'full']})
        f += n
    k = f - at; w = [{'text': 'ロゴ', 'file': 'assets/logo.png', 'center_y': y, 'width': z} if q == 'LOGO' else {'text': q, 'center_y': y, 'size': z} for q, y, z in WORDS[s['no']]]
    S.append({'no': s['no'], 'file': f"scenes/{s['no']}.mp4", 'start': r(at / FPS), 'end': r(f / FPS), 'sec': r(k / FPS), 'frames': k, 'text': w, **({'text_png': f"ji/{s['no']}.png", 'text_in': r(at / FPS + 0.2), 'text_fade_in': 0.25, 'text_out': r(at / FPS + SEC.get(s['no'], k / FPS)), 'text_fade_out': 0.25 if s['no'] in SEC else 0} if w else {}), 'parts': parts}); at = f
SONG = {'e/play1': ('bgm-monster-hero-theme.mp3', 'Monster Hero'), 'e/play2': ('bgm-emerald-rush.mp3', 'Emerald Rush'), 'e/play3': ('bgm-glass-crown.mp3', 'Glass Crown'), 'e/play4': ('bgm-rebellion.mp3', 'Rebellion ～Beyond the Lock～'), 'e/play5': ('bgm-zenbu-hissatsuwaza.mp3', '全部必殺技でつ( `･ω･)')}
M = []
for m in P['music']:
    f, nm = SONG[m['src']] if 'src' in m else (m['file'], 'BRAND NEW SKY'); so = m.get('song')
    if so is None:   # 演奏の曲の位置は、撮った時の時計(take.json の clock)で決まる。撮った場所(BASE)があれば、そこから読む
        q = f"{os.environ.get('BASE', '')}/{m['src']}.take.json"; so = json.load(open(q))['clock'] + m.get('from', 0) if os.path.exists(q) else None
    M.append({'song': nm, 'file': 'monster-hero/audio/' + f, 'start': r(m['at']), 'end': r(m['to']), 'song_from': None if so is None else r(so), 'fade_in': m.get('in', 0.02), 'fade_out': m.get('out', 0.25), 'rms_db': m.get('level', -17)})
J = {'size': [1080, 1920], 'fps': FPS, 'frames': at, 'sec': r(at / FPS), 'cut': 'すぱっと切る(効果なし)', 'audio': {'file': 'soundtrack.m4a', 'start': 0, 'lufs': -14, 'peak_dbfs': -1.9}, 'text_style': {'fill': '#FFFFFF', 'shadow': '#0A0C28', 'shadow_blur_px': 7, 'shadow_width': '字の大きさの 1/6', 'bold_width': '字の大きさの 1/22(2px 以上)', 'align': '横は真ん中', 'max_width': 1000}, 'scenes': S,
 'music': M, 'oneshot': [{'file': 'monster-hero/audio/' + o['file'], 'at': r(o['at']), 'gain': o['gain']} for o in P.get('oneshot', [])]}
os.makedirs(OUT, exist_ok=True); json.dump(J, open(OUT + '/kumitate.json', 'w'), ensure_ascii=False, indent=1)
n2 = lambda x: '—' if x is None else f'{x:.2f}'; L = ['# 組み立ての表', '', '`hyou.py` が `plan.json` と `ji.py` から書き出した物(手で直さない)。同じ中身を道具で読む形にしたのが `kumitate.json`。', '', f'全部で {at} コマ・{at / FPS:.2f} 秒・{FPS} コマ/秒・1080×1920', '',
 '## 表1. 並べる動画と、載せる字', '', '| 順 | 動画 | 始まる秒 | 終わる秒 | 長さ | コマ | 載せる字(真ん中の高さ・大きさ px) | 字の絵 | 字が出る秒 | 字が消える秒 |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |']
for i, s in enumerate(S): L.append(f"| {i + 1} | {s['file']} | {s['start']:.2f} | {s['end']:.2f} | {s['sec']:.2f} | {s['frames']} | " + ('<br>'.join(w['text'] + (f"({w['center_y']}・幅{w['width']})" if 'width' in w else f"({w['center_y']}・{w['size']})") for w in s['text']) or 'なし') + f" | {s.get('text_png', 'なし')} | {n2(s.get('text_in'))} | {n2(s.get('text_out'))} |")
L += ['', '## 表2. 曲(`soundtrack.m4a` の中身。重ね直さない)', '', '| 曲 | 始まる秒 | 終わる秒 | もとの曲の何秒から | 出だし・終わりのなめらかさ(秒) | 大きさ(RMS dB) | もとの音 |', '| --- | --- | --- | --- | --- | --- | --- |']
L += [f"| {m['song']} | {m['start']:.2f} | {m['end']:.2f} | {n2(m['song_from'])} | {m['fade_in']}・{m['fade_out']} | {m['rms_db']} | {m['file']} |" for m in M]
L += ['', '## 表3. 足してある音(これも `soundtrack.m4a` に入っている)', '', '| 秒 | 音 | 倍率 |', '| --- | --- | --- |'] + [f"| {o['at']:.2f} | {o['file']} | {o['gain']} |" for o in J['oneshot']] + ['', '技の音と叩く音は、ゲームで鳴った時刻のまま入れてある(叩く音0.55倍・技の音1.5倍。技の音が鳴る間は、曲を最大3dB下げる)。',
 '', '## 表4. 場面の動画の中身(もう組んである。場面の動画が壊れていた時だけ使う)', '', '| 場面 | 通しの秒 | 素材 | 素材の何秒から何秒 | コマ | 置く位置(左・上・幅・高さ px) |', '| --- | --- | --- | --- | --- | --- |']
L += [f"| {s['no']} | {p['at']:.2f} | {p['file']} | {p['from']:.2f}〜{p['to']:.2f} | {p['frames']} | {'・'.join(map(str, p['place']))}{'(1.00→1.06倍へ、ゆっくり寄る)' if 'zoom' in p else ''} |" for s in S for p in s['parts']]
L += ['', '画面いっぱいにならない所の後ろは、同じ絵を画面いっぱいに広げて、ぼかして暗くした物(270×480 に縮めて boxblur 14:2・明るさ -0.22 → 1080×1920)。']
open(OUT + '/HYOU.md', 'w').write('\n'.join(L) + '\n'); print(len(S), '場面', at, 'コマ', '曲の位置が未定', sum(m['song_from'] is None for m in M))
