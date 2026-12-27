#!/usr/bin/env node
// ビートクエストの EX と合体技の場面(39-beat-quest-ex-show.jsx)の表に抜けが無いか: 78組の見せ方と台詞・31体の EX の見せ方・使う絵と音のファイル・場面の並び。
//   見た目は node tools/mode/beat-quest-ex-shots.js(--all で78組を全部流す)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const G = path.join(__dirname, '..', '..', 'monster-hero'), read = (f) => fs.readFileSync(path.join(G, 'src', 'parts', f), 'utf8');
const ctx = { console }; vm.createContext(ctx);
const show = read('39-beat-quest-ex-show.jsx'), pure = show.slice(0, show.indexOf('const BQE_CSS')) + show.slice(show.indexOf('// 場面の節目の音'), show.indexOf('// 場面。log は'));
const board = read('39-beat-quest-fx-board.jsx'), boardPure = board.slice(0, board.indexOf('const BEAT_QUEST_FXB_ICON'));
const se = read('39-beat-quest-fx-se.jsx'), ex = read('39-beat-quest-ex.jsx'), arm = read('39-beat-quest-arm.jsx');
// 成績の段と上限(効果の大きさ)。武器の表の全部は要らないので、この4つだけ
const armGrade = ['BEAT_QUEST_ARM_RULE', 'BEAT_QUEST_ARM_CAPS', 'beatQuestArmRate', 'beatQuestArmGrade'].map((n) => { const a = arm.indexOf(`const ${n} = `), l = arm.slice(a, arm.indexOf('\n', a)); return /;\s*(?:\/\/.*)?$/.test(l) ? l : arm.slice(a, arm.indexOf('\n});', a) + 4); }).join('\n');
// 場面と体の部品は parts.json の並びから拾う(組を足しても、ここは直さない)
const comboParts = ((q) => (Array.isArray(q) ? q : q.parts))(JSON.parse(read('parts.json'))).map((x) => x.file).filter((f) => /^39-beat-quest-combo-(?!lines)/.test(f));
vm.runInContext(`const beatQuestElOf = () => 'fire';\n${armGrade}\n${ex}\n${read('39-beat-quest-combo.jsx')}\n${read('39-beat-quest-combo-lines.jsx')}\n${comboParts.map(read).join('\n')}\n${read('24-battle-fx-boost-sheets.jsx')}\n${se.slice(0, se.indexOf('// 当たりの音 ['))}\n${pure}
${boardPure}
this.Z = { beatQuestFxRowOf, beatQuestFxRows, BEAT_QUEST_COMBO_SCENES, BEAT_QUEST_EX, BEAT_QUEST_COMBOS, BEAT_QUEST_COMBO_LINES, BEAT_QUEST_COMBO_LOOK, BEAT_QUEST_EX_LOOK_OF, BEAT_QUEST_EX_LOOKS, BEAT_QUEST_EX_EL, BATTLE_FX_BOOST_SHEETS, beatQuestExPlan, beatQuestExBeats, beatQuestExSe };`, ctx);
const Z = ctx.Z; let bad = 0; const ok = (v, t, more = '') => { if (!v) bad++; console.log(`${v ? 'OK' : 'NG'} ${t}${v ? '' : ` ${more}`}`); };
const MOVES = ['ride', 'dash', 'slam', 'beam', 'rain', 'aura'], acts = Z.BATTLE_FX_BOOST_SHEETS.acts.sprites, lookOk = (l) => !!l && !!Z.BEAT_QUEST_EX_LOOKS[l.el] && MOVES.includes(l.move) && !!acts[`x-${l.bit}`];
const miss = (list, f) => list.filter((x) => !f(x)).map((x) => x.id || x);
const L1 = miss(Z.BEAT_QUEST_COMBOS, (c) => lookOk(Z.BEAT_QUEST_COMBO_LOOK[c.id])); ok(!L1.length && Object.keys(Z.BEAT_QUEST_COMBO_LOOK).length === Z.BEAT_QUEST_COMBOS.length, '合体技の全部の組に、見せ方がある', L1.join());
const L2 = miss(Object.keys(Z.BEAT_QUEST_EX), (sp) => lookOk(Z.BEAT_QUEST_EX_LOOK_OF[sp])); ok(!L2.length, '31体とも、EX の見せ方がある', L2.join());
const lineOk = (c, r) => Array.isArray(r) && typeof r[1] === 'string' && r[1] && (r[0] === '' || r[0] === '*' || (Number.isInteger(r[0]) && r[0] >= 0 && r[0] < c.sps.length));
const L3 = miss(Z.BEAT_QUEST_COMBOS, (c) => { const x = Z.BEAT_QUEST_COMBO_LINES[c.id]; return x && x[0].length && x[1].length && [...x[0], ...x[1].flat()].every((r) => lineOk(c, r)); }); ok(!L3.length, '全部の組に、初めての掛け合いと短い版がある・話す子は組の子だけ', L3.join());
const mute = Z.BEAT_QUEST_COMBOS.filter((c) => { const x = Z.BEAT_QUEST_COMBO_LINES[c.id]; return x && [...x[0], ...x[1].flat()].some((r) => Number.isInteger(r[0]) && ['Kuromy', 'Melody'].includes(c.sps[r[0]])); }).map((c) => c.id); ok(!mute.length, 'クロミーとメロディーは話さない', mute.join());
for (const [k, l] of Object.entries(Z.BEAT_QUEST_EX_LOOKS)) ok(['burst', 'orb', 'rise', 'wave'].every((n) => (Z.BATTLE_FX_BOOST_SHEETS[l.sheet].sprites || {})[l[n]]), `光の絵がある(${k})`);
const st = (c) => ({ members: c.sps.map((sp) => ({ sp })) }), files = new Set(), bads = [];
for (const c of Z.BEAT_QUEST_COMBOS) for (const fresh of [true, false]) {
  const team = c.sps.map((_, i) => i), hit = c.parts.some((p) => p[0] === 'hit'), log = { k: 'ex', list: team.map((i) => ({ i, name: 'x', v: 0 })), combo: c.id, team, v: hit ? 500 : 0 }, P = Z.beatQuestExPlan(log, fresh), names = P.phases.map((p) => p[0]), look = Z.BEAT_QUEST_COMBO_LOOK[c.id];
  if (names.includes('found') !== fresh || names[names.length - 1] !== (P.sc ? 'scene' : hit ? 'hit' : 'boon') || P.phases.some((p) => !(p[1] > 0) && p[0] !== 'found') || (!fresh && P.phases.reduce((n, p) => n + p[1], 0) > 9000)) bads.push(`${c.id}${fresh ? '' : '短'}`);
  const A = { look: Z.BEAT_QUEST_EX_LOOKS[look.el], team, name: c.name, move: look.move, scene: P.sc, beats: Z.beatQuestExBeats(log, c, st(c)), kill: true }; for (const p of P.phases) for (const [at, src, db] of Z.beatQuestExSe(p, A)) { files.add(src); if (!(at >= 0) || !Number.isFinite(db)) bads.push(`${c.id} 音`); }
}
ok(!bads.length, '場面の並び: 初めては「編み出した」まで・2回目からは短い(9秒まで)', [...new Set(bads)].join());
{ const ng = []; for (const [id, x] of Object.entries(Z.BEAT_QUEST_COMBO_SCENES)) { const c = Z.BEAT_QUEST_COMBOS.find((y) => y.id === id), rows = c ? Z.BEAT_QUEST_COMBO_LINES[id][0].length : 0, used = x.flow.flatMap((f) => (Array.isArray(f) ? (f[2] === undefined ? [] : [f[2]]) : f === 'N' ? [] : [f])), segs = x.flow.filter(Array.isArray), end = Math.max(...segs.map((f) => f[1]));
  if (!c || used.join() !== Array.from({ length: rows }, (_, i) => i).join()) ng.push(`${id} 掛け合いが順に全部出ない`); if (x.flow.filter((f) => f === 'N').length !== 1) ng.push(`${id} 名前が1回でない`);
  if (segs[0][0] !== 0 || segs.some((f, i) => i && f[0] !== segs[i - 1][1])) ng.push(`${id} 場面がとぎれる`); const last = x.hits[x.hits.length - 1]; if (!x.hits.length || x.hits.some((h, i) => i && h <= x.hits[i - 1]) || last >= end) ng.push(`${id} 当たる時刻`);
  for (const [k, lim] of [['again', 6000], ['key', 2000]]) if (!(x[k][0] >= 0 && x[k][1] <= end && x[k][1] - x[k][0] <= lim && x[k][0] < last && last < x[k][1])) ng.push(`${id} ${k}`); if (x.se.some(([at]) => !(at >= 0 && at <= end))) ng.push(`${id} 音の時刻`); }
ok(Object.keys(Z.BEAT_QUEST_COMBO_SCENES).length >= 1 && !ng.length, `作り込んだ場面(${Object.keys(Z.BEAT_QUEST_COMBO_SCENES).length}組): 掛け合いが順に全部出る・つながる・2回目用と決まる瞬間の区切りに最後の当たりが入る`, ng.join(' / ')); }
const none = [...files].filter((f) => !fs.existsSync(path.join(G, f))); ok(files.size > 10 && !none.length, `使う音のファイルが全部ある(${files.size}本)`, none.join());
{ // 名乗りの板: 31体とも顔の位置が表にあり、2〜3体・縦390/320・横844 で、顔が自分の板の中に全部入る(社長 r1223-491)
  const a0 = show.indexOf('const BEAT_QUEST_EX_FACE'), b0 = show.indexOf('// 1コマを描く。A'), F = vm.runInContext(`${show.slice(a0, b0)}\n({ T: BEAT_QUEST_EX_FACE, fit: beatQuestExFaceFit })`, ctx), ng = [];
  for (const sp of Object.keys(Z.BEAT_QUEST_EX)) { if (!F.T[sp]) { ng.push(`${sp}:表に無い`); continue; } const [, fy, fh] = F.T[sp]; for (const n of [2, 3]) for (const [w, h] of [[390, 844 / n], [320, 568 / n], [844 / n, 390]]) { const q = F.fit(sp, w, h), mid = q.foot - q.body + fy * q.body, half = fh * q.body / 2; if (mid - half < -1 || mid + half > h * 0.9) ng.push(`${sp}:${n}体${Math.round(w)}`); } }
  ok(a0 > 0 && !ng.length, '名乗りの板: 31体とも、顔が板の中に全部入る', [...new Set(ng)].join(' ')); }
{ // 効果の板: どの部品も1行になる(hit は数字がもう出ている)。だれに・何が・いくつ が空でない。320幅で折れない長さ
  const WHO = ['me', 'all', 'mates', 'weak', 'we', 'foe'], ng = [], all = [...Z.BEAT_QUEST_COMBOS.map((c) => [c.id, c.parts]), ...Object.entries(Z.BEAT_QUEST_EX).map(([k, x]) => [k, [...x.parts, ...x.plus]])];
  for (const [id, parts] of all) for (const q of parts) { const w = Z.beatQuestFxRowOf(q); if (q[0] === 'hit' ? w !== null : !w || !WHO.includes(w.who) || !w.what || w.what.length > 12 || !w.v || /undefined|NaN/.test(`${w.what}${w.v}${w.t}`) || !Number.isFinite(w.t)) ng.push(`${id}:${q[0]}`); }
  ok(!ng.length, `効果の板: ${all.length}個の技の効果が、漏れなく1行になる`, [...new Set(ng)].join(' '));
  const over = Z.BEAT_QUEST_COMBOS.filter((c) => { const b = { members: c.sps.map((sp) => ({ sp, hp: 1 })) }, l = { combo: c.id, team: c.sps.map((_, i) => i), list: c.sps.map((_, i) => ({ i })) }; return Z.beatQuestFxRows(b, l).length !== c.parts.filter((q) => q[0] !== 'hit').length; }); ok(!over.length, '合体技の効果が、板から落ちない', over.map((c) => c.id).join()); }
console.log(bad ? `\nNG ${bad} 件` : '\n全部 OK'); process.exit(bad ? 1 : 0);
