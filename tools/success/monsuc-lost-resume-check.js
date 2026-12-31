#!/usr/bin/env node
// モンヒロサクセス: 大会で負けた後の「やり直す/あきらめる」の控え(run.lost)の検査。
//   node tools/success/monsuc-lost-resume-check.js
// ① 控えは、控えた試合のときだけ読む(ほかの試合・やり直した後・大会の外・決着の後では使わない)
// ② 控えの無い保存・壊れた控えの保存も、そのまま読める。育成の中身は変わらない
// ③ 画面: 負けたら控えを渡し、控えがあれば負けた画面から始める。やり直し・決着で控えを消す
// ④ 保存できなかった知らせと、ほかの画面の知らせは、試合の画面より上に出る
'use strict';
const fs = require('fs'); const path = require('path'); const vm = require('vm'); const { ROOT } = require('./load'); const { SUC } = require('./load').load();
const part = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8'); const J = JSON.stringify; const clone = (x) => JSON.parse(J(x));
let ng = 0; let n = 0; const ok = (c, m, d = '') => { n += 1; if (!c) { ng += 1; console.log(`NG: ${m}${d ? ` — ${d}` : ''}`); } };
const STORE = part('56-monhero-success-store.jsx'); const CUP = part('56-monhero-success-cup.jsx'); const R3 = part('56-monhero-success-r3-cup.jsx'); const MAIN = part('56-monhero-success-main.jsx');
const a = STORE.indexOf('const msxLostKey ='); const b = STORE.indexOf('const msxNormRun =', a); if (a < 0 || b < 0) throw new Error('控えの部品が切り出せません');
const ctx = vm.createContext({ Object, Number, Array, msxIsObj: (v) => !!v && typeof v === 'object' && !Array.isArray(v) }); vm.runInContext(`${STORE.slice(a, b)};globalThis.L = { msxLostKey, msxLostNorm, msxLostOf };`, ctx); const L = ctx.L;

const s0 = { ...SUC.newRun({ id: 'lr', species: 'Mocchi', aid: 'mua', team: [], rankBeta4: true, items: { sand: 2, rainbow: 1 } }), turn: 24, debutWon: true };
const s = SUC.endTurn(SUC.act(s0, { kind: 'cup', id: SUC.cupsOf(s0).find((c) => c.entry.ok).id }).state).state; const lost = { key: L.msxLostKey(s), foe: 'ひっかき', why: 'x', use: { t1: 3 } };
// ①
ok(s.battle && J(L.msxLostOf({ s, lost })) === J(L.msxLostNorm(clone(lost), SUC.restore(clone(s)))) && L.msxLostOf({ s, lost }).use.t1 === 3, '① 保存して読み直すと控えが使えない');
for (const item of ['sand', 'rainbow']) { const r = SUC.rematch(s, item); ok(r.out.ok && L.msxLostOf({ s: r.state, lost }) === null, '① やり直した後の試合で、前の控えを使う', item); }
ok(L.msxLostOf({ s: { ...s, turn: 25 }, lost }) === null && L.msxLostOf({ s: { ...s, battle: null }, lost }) === null && L.msxLostOf({ s: { ...s, battle: { ...s.battle, id: 'x' } }, lost }) === null, '① ほかの試合・大会の外で控えを使う');
ok(L.msxLostOf({ s, lost, showPend: { s } }) === null && L.msxLostOf({ s, lost, out: { r3: {} } }) === null, '① 決着が付いた後に控えを使う');
// ②
for (const bad of [undefined, null, 1, 'x', [], {}, { key: 5 }, { key: 'x|y' }]) ok(L.msxLostNorm(bad, s) === null && L.msxLostOf({ s, lost: bad }) === null, '② 無い・壊れた控えを使う', J(bad));
ok(J(L.msxLostNorm({ key: lost.key, foe: 9, why: {}, use: { a: 'x', b: -1, c: 2 } }, s)) === J({ key: lost.key, foe: '', why: '', use: { c: 2 } }), '② 控えの値を直して読まない');
ok(/\.\.\.\(msxLostNorm\(raw\.lost, s\) \? \{ lost: msxLostNorm\(raw\.lost, s\) \} : \{\}\)/.test(STORE), '② 読み直しで控えを通していない');
// ③
// 決着の保存(decide)は、勝ちなら settle・負けなら控え。結果の画面へ替える finish は、必ず decide を通してから。試合の画面は、見せ終わる前(onDecide)に decide を呼ぶ
const p = CUP.indexOf('  const decide = (won, extra) =>'), q = CUP.indexOf('  const finish = (won, extra) =>', p), e9 = CUP.indexOf('  const canSkip', q); const dec = CUP.slice(p, q), fin = CUP.slice(q, e9);
ok(p > 0 && q > p && /if \(decided\.current\) return decided\.current;/.test(dec) && /if \(won\) return [^\n]*settle\(true, useOf\(now\)\)/.test(dec) && dec.indexOf('onLost(note)') > dec.indexOf('settle(true') , '③ 決着の保存(勝ちは賞品・負けは控え)が、1試合に1回になっていない');
ok(/const d = decide\(won, extra\); decided\.current = null;/.test(fin) && /if \(d\.won\) \{ setOut\(d\.out\); setPhase\('win'\); return; \}/.test(fin) && fin.indexOf("setPhase('lose')") > fin.indexOf('setLostNote(d.note)') && !/settle\(|onLost\(/.test(fin), '③ 結果の画面へ替える前に、決着を保存していない');
ok((CUP.match(/<MonsucArena [^>]*onDecide=\{decide\} onEnd=\{finish\}\/>/g) || []).length === 2, '③ 試合の画面へ、決着の保存(onDecide)を渡していない');
{ const AR = part('56-monhero-success-arena.jsx'), i = AR.indexOf('const decideRef = useRef(false);'), j = AR.indexOf('const t = setTimeout(() => { if (endRef.current) return; endRef.current = true; if (onEnd)'); ok(i > 0 && j > i && /if \(!done \|\| pos < last \|\| !result \|\| decideRef\.current\) return; decideRef\.current = true; if \(onDecide\) onDecide\(won,/.test(AR.slice(i, j)), '③ 勝ち負けの場面を見せる前に、決着を1回だけ渡していない'); }
ok(/useState\(lost \? 'lose' : startAt \|\| 'bracket'\)/.test(CUP) && /settle\(false, \(lostNote && lostNote\.use\) \|\| undefined\)/.test(CUP), '③ 控えから負けた画面を始めていない');
ok(/delete o\.showPend; delete o\.lost;/.test(R3) && /setRun\(\{ \.\.\.run, lost: undefined, \.\.\.\(b\.kind === 'summit' \? \{ arcPick: `\$\{s\.turn\}:\$\{b\.round\}` \} : \{\}\), s: r\.state/.test(R3) && /onLost=\{\(note\) => setRun\(\{ \.\.\.run, lost: \{ \.\.\.note, key: msxLostKey\(s\) \} \}\)\}/.test(R3), '③ 控えの保存・片づけが無い');
ok(/!run\.showPend && !msxLostOf\(run\) && !run\.r3skip && preAt !== preKey/.test(MAIN), '③ 期末の大会で、開き直すと当日の画面に戻る');
ok(/if \(pickKey && !lost && msxArcHas/.test(R3), '③ ヒーローズファイナルで、開き直すと試合の前の会話がもう一度出る');
// ④
const z = Number((/\.msc-root\{position:fixed;inset:0;z-index:(\d+)/.exec(CUP) || [])[1]); const up = [...MAIN.matchAll(/zIndex: (\d+)[^}]*\}\} data-msx-(save-ng|ask)/g)]; ok(z > 0 && up.length === 2 && up.every((m) => Number(m[1]) > z), '④ 知らせの窓が試合の画面の下に隠れる');
if (ng) { console.log(`負けた後の控え: ${ng} 件の違い(${n} 件中)`); process.exit(1); }
console.log(`✓ 負けた後の控え: ${n} 件すべて合格`);
