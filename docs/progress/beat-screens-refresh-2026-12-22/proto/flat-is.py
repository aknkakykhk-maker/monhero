#!/usr/bin/env python3
# CSS の決まりのうち、最後の相手が `:is(A,B)` で始まる物を、名指しの並び(A と B)へばらす。
#   python3 flat-is.py <parts の .jsx> [--write]     --write が無ければ、直す件数を出すだけ
# なぜ: 最後の相手が :is で始まる決まりは、class や属性で引けないので、画面の全部の部品に当てて確かめられる。
#       部品が数千個ある画面(曲えらびなど)で、見た目の計算し直しのたびに効いてくる。
# 注意: `:is(main[x],[y])` のように強さの違う物が混ざると、ばらした後の強さが変わる。直した後は、必ず撮り比べで見た目が同じか確かめる。
import re, sys

def skip_expr(s, i):  # `${` の始まりから、対になる `}` の次まで
    k, b = i + 2, 1
    while b:
        if s[k] == '`': k = skip_tpl(s, k); continue
        b += (s[k] == '{') - (s[k] == '}'); k += 1
    return k

def skip_tpl(s, i):  # バッククォートの始まりから、閉じる次まで
    k = i + 1
    while s[k] != '`':
        if s[k] == '\\': k += 2; continue
        if s.startswith('${', k): k = skip_expr(s, k); continue
        k += 1
    return k + 1

def split_top(s, sep):
    out, d, cur, i = [], 0, '', 0
    while i < len(s):
        if s.startswith('${', i): k = skip_expr(s, i); cur += s[i:k]; i = k; continue
        d += (s[i] in '([') - (s[i] in ')]')
        if d == 0 and s[i] == sep: out.append(cur); cur = ''
        else: cur += s[i]
        i += 1
    return out + [cur]

def last_start(s):
    d = pos = i = 0
    while i < len(s):
        if s.startswith('${', i): i = skip_expr(s, i); continue
        d += (s[i] in '([') - (s[i] in ')]')
        if d == 0 and s[i] in ' >+~': pos = i + 1
        i += 1
    return pos

count = 0
def flat(sel):
    global count
    q = last_start(sel); t = sel[q:]
    if not t.startswith(':is('): return [sel]
    d = 0
    for k, ch in enumerate(t):
        d += (ch == '(') - (ch == ')')
        if ch == ')' and d == 0: break
    count += 1
    return [x for a in split_top(t[4:k], ',') for x in flat(sel[:q] + a.strip() + t[k + 1:])]

def prelude(p):
    lead = re.match(r'\s*(/\*.*?\*/\s*)*', p, re.S).group(0); body = p[len(lead):]
    if ':is(' not in body or body.startswith('@'): return p
    return lead + ','.join(x for s in split_top(body, ',') for x in flat(s))

def css(s):  # バッククォートの中身を CSS として読む(中の `${…}` の、さらに中のバッククォートも同じように直す)
    out = cur = ''; i = 0
    while i < len(s):
        if s.startswith('/*', i): k = s.index('*/', i) + 2; cur += s[i:k]; i = k; continue
        if s.startswith('${', i): k = skip_expr(s, i); cur += '${' + js(s[i + 2:k - 1]) + '}'; i = k; continue
        c = s[i]; i += 1
        if c == '{': out += prelude(cur) + c; cur = ''
        elif c in '};': out += cur + c; cur = ''
        else: cur += c
    return out + cur

def js(s):  # JS の中のバッククォートだけを css() へ渡す
    out = ''; i = 0
    while i < len(s):
        if s.startswith('//', i) and (i == 0 or s[i - 1] != ':'): k = s.find('\n', i); k = len(s) if k < 0 else k; out += s[i:k]; i = k; continue
        if s[i] in '\'"':
            k = i + 1
            while s[k] != s[i]: k += 2 if s[k] == '\\' else 1
            out += s[i:k + 1]; i = k + 1; continue
        if s[i] == '`': k = skip_tpl(s, i); body = s[i + 1:k - 1]; out += '`' + (css(body) if ':is(' in body and '{' in body else body) + '`'; i = k; continue
        out += s[i]; i += 1
    return out

if __name__ == '__main__':
    p = sys.argv[1]; src = open(p, encoding='utf-8').read(); done = js(src)
    print(f'{p}: ばらせる決まり {count} 件・大きさ {len(src)} → {len(done)} 字')
    if '--write' in sys.argv: open(p, 'w', encoding='utf-8').write(done)
