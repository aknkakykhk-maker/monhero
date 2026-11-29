import sys
src=open('/home/user/monhero/monster-hero/data/monhero-success.js').read()
out,fit,d=sys.argv[1],sys.argv[2],sys.argv[3]   # fit: 1=相性(厳しめ)を入れる / 0=入れない。d: 使い回しの薄れ(1=なし)
def rep(s,a,b):
    assert s.count(a)==1,a[:50]; return s.replace(a,b)
s=src
if fit!='0' or d!='1':
    f = "((globalThis.__FIT || KEYS).includes(k) ? 1 : 0)" if fit!='0' else "1"
    s=rep(s,"const sumOf = (st) =>","const __eff = (v, k, u) => (v <= 999 ? v : 999 + (v - 999) * %s * Math.pow(%s, Math.max(0, u || 0)));\n    const sumOf = (st) =>"%(f,d))
    s=rep(s,"const base = o.kind !== 'raised';","const base = o.kind !== 'raised'; const __u = Math.max(0, Math.round(num(o.uses, 0)));")
    s=rep(s,"kind: base ? 'base' : 'raised', species: sp,","uses: __u, kind: base ? 'base' : 'raised', species: sp,")
    s=rep(s,"bonus[k] = i < 0 ? 0 : r2(stats[k] / 40 * POS_COEF[i]","bonus[k] = i < 0 ? 0 : r2(__eff(stats[k], k, __u) / 40 * POS_COEF[i]")
    s=rep(s,"v: Math.floor(stats[top[0]] / START_STAT_DIV) }","v: Math.floor(__eff(stats[top[0]], top[0], __u) / START_STAT_DIV) }")
    s=rep(s,"Math.floor(num(m.stats[k]) * rate + 1e-9)","Math.floor(__eff(num(m.stats[k]), k, m.uses || 0) * rate + 1e-9)")
open(out,'w').write(s)
