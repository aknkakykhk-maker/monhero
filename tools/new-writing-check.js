// 古い Android の Chrome(96 まで)に無い書き方を、守り無しで使っていないかを見る(2026-12-28 r1226 ミハリくん66: 武器の持ち替えの findLast で、戦いの画面が開けなくなる所だった)。
//   node tools/new-writing-check.js          … ゲーム全体(src/parts・data・sw.js)を見る(10秒ほど・画面は開かない)
//   node tools/new-writing-check.js --self   … この検査が見つけられるかを、短い例で確かめるだけ(ふだんの実行でも先に回る)
// 構文は Babel が通すので、check-syntax.js では気づけない。使った端末でだけ「その関数は無い」と止まる。
// 使ってよい形: try の中 / 「有るか」を先に確かめた形(x.f ? x.f(…) : 代わり ・ x.f && x.f(…) ・ typeof x.f === 'function')/ x.f?.(…)
// 新しい書き方を足す時は、下の表に「名前: 使えるようになった Chrome の版」を足す
'use strict';
const fs = require('fs'), path = require('path'), parser = require('@babel/parser');
const METHODS = { findLast: 97, findLastIndex: 97, toSorted: 110, toReversed: 110, toSpliced: 110, isWellFormed: 111, toWellFormed: 111, checkVisibility: 105, createConicGradient: 99, roundRect: 99, showPopover: 114, hidePopover: 114, togglePopover: 114, isSubsetOf: 122, isSupersetOf: 122, isDisjointFrom: 122, symmetricDifference: 122, startViewTransition: 111 };
const STATICS = { 'Object.groupBy': 117, 'Map.groupBy': 117, 'Promise.withResolvers': 119, 'Promise.try': 128, 'Array.fromAsync': 121, 'URL.canParse': 120, 'AbortSignal.timeout': 103, 'AbortSignal.any': 116, 'RegExp.escape': 136 };
const GLOBALS = { structuredClone: 98 };
// 検査を作った時(2026-12-28)から有った物。持ち主の部が直すまでの表で、増やさない。直したら、その行を消す(数が合わないと赤)
const KNOWN = { 'data/bout-moves/ghost.js': 2, 'data/bout-moves/kyubi.js': 3, 'data/bout-moves/yggdrasil.js': 1, 'data/rhythm-list.js': 1, 'data/rhythm-mode.js': 1 }, KNOWN_WHAT = '.roundRect()';
const HINT = new RegExp(`\\b(?:${[...Object.keys(METHODS), ...Object.keys(GLOBALS), ...Object.keys(STATICS).map((x) => x.split('.')[1])].join('|')})\\b|:has\\(|/[a-z]*v[a-z]*\\s*[.,;)]`);
const SELECTOR = new Set(['querySelector', 'querySelectorAll', 'closest', 'matches']);
const CALL = new Set(['CallExpression', 'OptionalCallExpression']), MEMBER = new Set(['MemberExpression', 'OptionalMemberExpression']);
const kids = (n) => Object.entries(n).flatMap(([k, v]) => (/^(loc|start|end|extra|.*[cC]omments)$/.test(k) ? [] : Array.isArray(v) ? v : [v])).filter((x) => x && typeof x.type === 'string');
const some = (n, f) => f(n) || kids(n).some((x) => some(x, f));
const nameOf = (n) => (n.type === 'Identifier' ? n.name : MEMBER.has(n.type) && !n.computed ? n.property.name : '');
const scan = (code) => {
  const out = [], ast = parser.parse(code, { sourceType: 'script', plugins: ['jsx'], allowReturnOutsideFunction: true });
  // 前の所に「有るか」の確かめがあるか
  const guarded = (name, up) => up.some(([p, at]) => (p.type === 'TryStatement' && at === p.block) || (((p.type === 'ConditionalExpression' || p.type === 'IfStatement') && at === p.consequent && some(p.test, (x) => nameOf(x) === name)) || (p.type === 'LogicalExpression' && p.operator === '&&' && at === p.right && some(p.left, (x) => nameOf(x) === name))));
  const walk = (n, up) => {
    const hit = (what, v, name) => { if (!guarded(name, up)) out.push({ line: n.loc.start.line, what, v }); };
    if (CALL.has(n.type) && !(n.type === 'OptionalCallExpression' && n.optional)) {
      const f = n.callee, name = nameOf(f);
      if (MEMBER.has(f.type) && !f.computed) {
        const full = f.object.type === 'Identifier' ? `${f.object.name}.${name}` : '';
        if (Object.hasOwn(METHODS, name)) hit(`.${name}()`, METHODS[name], name); else if (Object.hasOwn(STATICS, full)) hit(`${full}()`, STATICS[full], name);
        if (SELECTOR.has(name) && n.arguments[0] && some(n.arguments[0], (x) => (x.type === 'StringLiteral' && x.value.includes(':has(')) || (x.type === 'TemplateElement' && x.value.raw.includes(':has(')))) hit(`${name}(':has(…)')`, 105, '');
      } else if (f.type === 'Identifier' && Object.hasOwn(GLOBALS, name)) hit(`${name}()`, GLOBALS[name], name);
    }
    if (n.type === 'RegExpLiteral' && n.flags.includes('v')) hit('正規表現の v', 112, '');
    for (const x of kids(n)) walk(x, [...up, [n, x]]);
  };
  walk(ast.program, []); return out;
};
// 見つけるべき形と、見逃してよい形
const BAD = ['a.findLast((x) => x)', 'a?.b.toSorted()', 'const q = x.createConicGradient(0, 0, 0)', 'structuredClone(a)', 'Object.groupBy(a, f)', "document.querySelector('.a:has(.b)')", '/a/v.test(b)', 'try { f(); } catch (e) { a.findLast(g); }'];
const GOOD = ['a.find((x) => x)', 'a.findLast?.(f)', 'x.createConicGradient ? x.createConicGradient(0, 0, 0) : 1', "typeof structuredClone === 'function' && structuredClone(a)", "try { document.querySelector('.a:has(.b)'); } catch (e) {}", 'if (a.toSorted) a.toSorted()', 'const css = `.a:has(.b){}`'];
let ng = 0;
for (const c of BAD) if (scan(c).length !== 1) { ng++; console.log(`NG: この検査が見つけられない形: ${c}`); }
for (const c of GOOD) if (scan(c).length) { ng++; console.log(`NG: この検査が間違って止める形: ${c}`); }
if (!process.argv.includes('--self')) {
  // ゲームが読む物の全部: 部品・データ・事前ダウンロードの SW(借りてきた vendor と、生成物は見ない)
  const dir = path.resolve(__dirname, '../monster-hero'), list = (d, re) => fs.readdirSync(path.join(dir, d), { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? list(`${d}/${x.name}`, re) : re.test(x.name) ? [`${d}/${x.name}`] : [])).sort();
  const parts = list('src/parts', /\.jsx$/), data = list('data', /\.js$/), files = [...parts, ...data, 'sw.js'];
  for (const f of files) { let l; try { const t = fs.readFileSync(path.join(dir, f), 'utf8'); l = f.startsWith('data/') && !HINT.test(t) ? [] : scan(t); /* データは大きいので、名前が出て来る物だけ読み解く */ } catch (e) { ng++; console.log(`NG: ${f} を読めない — ${e.message}`); continue; }
    const old = l.filter((h) => h.what === KNOWN_WHAT).length, had = KNOWN[f] || 0; if (had && old === had) l = l.filter((h) => h.what !== KNOWN_WHAT); else if (old < had) { ng++; console.log(`NG: monster-hero/${f} の ${KNOWN_WHAT} が ${had} → ${old} か所に減った。この検査の表 KNOWN も直す`); }
    for (const h of l) { ng++; console.log(`NG: monster-hero/${f}:${h.line} ${h.what} は Chrome ${h.v} から。古い Android では止まる。前からある書き方にするか、「有るか」を確かめてから使う`); } }
  if (parts.length < 100 || data.length < 20) { ng++; console.log(`NG: 部品が ${parts.length} 本・データが ${data.length} 本しか見つからない`); } else if (!ng) console.log(`OK: 部品 ${parts.length} 本・データ ${data.length} 本に、守りの無い新しい書き方は無い(前から有る ${Object.values(KNOWN).reduce((a, x) => a + x, 0)} か所は別)`);
}
console.log(ng ? `\nNG ${ng}件` : '\nすべてOK'); process.exit(ng ? 1 : 0);
