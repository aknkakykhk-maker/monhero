#!/usr/bin/env python3
"""お知らせとヘルプの「ビートクエスト体験版」の文を、データのファイルからそのまま写して BUN.md を作る(手で打ち直さない)。
  python3 docs/progress/beat-quest-saigo-no-tooshi-133-2026-12-26/bun.py"""
import re, os
H = os.path.dirname(os.path.abspath(__file__)); M = os.path.join(H, '..', '..', '..', 'monster-hero', 'data')
c = open(os.path.join(M, 'changelog.js'), encoding='utf8').read(); i = c.index("title:'ビートクエスト体験版が、新しくなって戻ってきました'"); a = c.index('items:[', i); items = re.findall(r"^\s+'(.*)',?$", c[a:c.index('\n    ],', a)], re.M)
o = ['# お知らせとヘルプの文(データからそのまま写した物)', '', '公開の前なので、まだゲームには出ていない。', '', '## お知らせ', '', '**ビートクエスト体験版が、新しくなって戻ってきました**(日時は公開した時の時刻)', '']
for x in items: o += ['', '**' + x[1:] + '**', ''] if x.startswith('■') else ['- ' + x]
h = open(os.path.join(M, 'help.js'), encoding='utf8').read(); i = h.index("id:'beat-quest',"); b = h[i:h.index("\n      {\n", i)]
o += ['', '## ヘルプ「ビートクエスト(体験版)」', '', '助手: ' + re.search(r"assistant:'([^']*)'", b).group(1), '']
for l in b.split('\n'):
    if l.strip().startswith('//'): continue
    m = re.search(r"t:'note'.*?title:'([^']*)', text:'([^']*)'", l)
    if m: o += ['', f'**{m.group(1)}**', '', m.group(2)]; continue
    m = re.search(r"\{t:'p',\s*text:'([^']*)'", l)
    if m: o += ['', m.group(1), '']; continue
    m = re.match(r"\s+'(.*)',?$", l)
    if m: o += ['- ' + m.group(1)]
open(os.path.join(H, 'BUN.md'), 'w', encoding='utf8').write(re.sub(r'\n{3,}', '\n\n', '\n'.join(o)) + '\n')
print('書いた', len(items), '行のお知らせ')
