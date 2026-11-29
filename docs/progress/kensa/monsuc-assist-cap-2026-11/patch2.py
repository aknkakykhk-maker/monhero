import sys
src=open('/home/user/monhero/monster-hero/data/monhero-success.js').read()
out,mode=sys.argv[1],sys.argv[2]
def rep(s,a,b):
    assert s.count(a)==1,a[:50]; return s.replace(a,b)
F={'R':"v * 0.5",'H':"v <= 999 ? v : 999 + (v - 999) * 0.5",'S':"v <= 999 ? v : 999 * Math.sqrt(v / 999)",'C':"Math.min(v, 5000)",
   'G':"v <= 999 ? v : 999 + (v - 999) * Math.pow(0.85, Math.max(0, g - 1))"}
if mode!='now':
    s=rep(src,"const sumOf = (st) =>","const __eff = (v, g) => (%s);\n    const sumOf = (st) =>"%F[mode])
    s=rep(s,"const base = o.kind !== 'raised';","const base = o.kind !== 'raised'; const __g = Math.max(1, Math.round(num(o.gen, 1)));")
    s=rep(s,"kind: base ? 'base' : 'raised', species: sp,","gen: __g, kind: base ? 'base' : 'raised', species: sp,")
    s=rep(s,"bonus[k] = i < 0 ? 0 : r2(stats[k] / 40 * POS_COEF[i]","bonus[k] = i < 0 ? 0 : r2(__eff(stats[k], __g) / 40 * POS_COEF[i]")
    s=rep(s,"v: Math.floor(stats[top[0]] / START_STAT_DIV) }","v: Math.floor(__eff(stats[top[0]], __g) / START_STAT_DIV) }")
    s=rep(s,"Math.floor(num(m.stats[k]) * rate + 1e-9)","Math.floor(__eff(num(m.stats[k]), m.gen || 1) * rate + 1e-9)")
else: s=src
open(out,'w').write(s)
