#!/usr/bin/env node
// 技の伝授の「だれから教わったか」(芯の s.techBy・56-monsuc-teach.jsx)の見張り。画面は開かない
//   1. 教わると、相手の種・名前・見せた技が残る。修行で覚えた技には付かない  2. 保存して読み直しても残る・こわれた形は捨てる・無い育成は無いまま
//   3. 付いていても、総合力・試合の計算・ランキングへ送る中身・乱数は1点も変わらない  4. 引退の記録とボックスの読み直しにも残る
//   node tools/success/monsuc-teach-by-check.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'); const { ROOT, load } = require('./load'); const { SUC } = load(); let ng = 0; const ok = (c, t, d = '') => { console.log(`${c ? 'OK' : 'NG'}: ${t}${d ? `(${d})` : ''}`); if (!c) ng++; };
const K = SUC.KEYS, SP = SUC.speciesList.filter((x) => SUC.techsOf(x).length >= 4), stats = Object.fromEntries(K.map((k, i) => [k, 600 + i * 40]));
const mk = (sp, i) => ({ kind: 'raised', species: sp, name: `せんせい${i}`, stats, loy: 90, pop: 60, lv: 40, techs: SUC.techsOf(sp).map((t) => t.id).slice(0, 5), colors: ['#ff0000'] });
const start = (i, uk) => { const sp = SP[i % SP.length]; return SUC.newRun({ id: `by-${i}`, species: sp, aid: SUC.AIDS[i % SUC.AIDS.length], team: [1, 2, 3, 4, 5].map((j) => mk(SP[(i + j) % SP.length], j)), aidBondLv: 10, ...(uk ? { uketsugu3: true } : {}) }); };
// 編成のモンスターが来たトレーニングを続けて、伝授が起きるまで回す
const drive = (s) => { const got = []; let g = 0; while (!s.over && g++ < 200) { if (s.battle) { s = SUC.settle(s, Array(SUC.opponents(s).length).fill(true)).state; if (s.mealReady && !s.over) { const o = SUC.mealOpts(s); if (o[0]) s = SUC.meal(s, o[0]).state; } continue; }
  if (SUC.storyDue(s) !== null) s = SUC.storyStep(s, 'a').state; const v = SUC.peek(s), best = K.map((k) => ({ k, c: v.cards[`train:${k}`] })).filter((x) => x.c).sort((x, y) => y.c.members.length - x.c.members.length)[0]; const kind = v.can.includes('retry') ? 'retry' : v.can.includes('cond') ? 'cond' : v.can.includes('train') && s.hp > s.hpMax * 0.35 ? 'train' : 'rest';
  const bf = s.techs.slice(), r = SUC.act(s, kind === 'train' ? { kind, stat: best ? best.k : 'pow' } : { kind }); s = r.state; if (r.out && r.out.taught) got.push({ id: r.out.taught, m: s.team[r.out.event.who], s: JSON.parse(JSON.stringify(s)), bf }); if (s.last && ['train', 'shugyo'].includes(s.last.kind)) s = SUC.react(s, 0).state; if (SUC.issaComes(s)) s = SUC.issa(s, 'hp').state; s = SUC.endTurn(s).state; } return { s, got }; };
const all = []; let none = 0, bad = 0; for (const uk of [true, false]) for (let i = 0; i < 24; i++) { const r = drive(start(i, uk)); r.got.forEach((x) => all.push({ ...x, uk })); if (!r.got.length) { none++; if (r.s.techBy) bad++; } }
ok(none > 0 && !bad, '教わっていない育成は techBy を持たない', `${none}回`);
ok(all.length >= 10 && all.some((x) => x.uk) && all.some((x) => !x.uk), '新しい形と前の形の、どちらの育成でも伝授が起きる', `${all.length}回`);
ok(all.every((x) => x.s.techBy && x.s.techBy[x.id] && x.s.techBy[x.id].sp === x.m.species && x.s.techBy[x.id].nm === x.m.name), '教わった技に、相手の種と名前が残る');
ok(all.every((x) => { const t = x.s.techBy[x.id].t; return t && x.m.techs.includes(t); }), '教える側が見せる技は、その相手が覚えている技'); ok(all.filter((x) => x.uk).every((x) => x.s.techBy[x.id].t === x.id), '新しい形では、見せる技と覚える技が同じ');
ok(all.every((x) => Object.keys(x.s.techBy).every((id) => x.s.techs.includes(id))), '印は、覚えている技だけに付く');
const rd = typeof SUC.normalize === 'function' ? SUC.normalize : typeof SUC.sanitize === 'function' ? SUC.sanitize : typeof SUC.restore === 'function' ? SUC.restore : SUC.load; const one = all.find((x) => x.uk && x.s.techFrom && x.s.techFrom[x.id]) || all[0];
const cp = (o) => JSON.parse(JSON.stringify(o)), back = rd(cp(one.s)); ok(JSON.stringify(back.techBy) === JSON.stringify(one.s.techBy), '保存して読み直しても残る');
const bare = cp(one.s); delete bare.techBy; ok(rd(cp(bare)).techBy === undefined, '前の版の育成(techBy なし)は、無いまま読める');
ok([5, 'x', [], { zz: { sp: 'Mocchi' } }, { [one.id]: 3 }, { [one.id]: { sp: 'いない' } }, { [one.id]: { sp: 'Mocchi', nm: 9, cl: 'x', t: {} } }].every((v) => { const q = rd({ ...cp(bare), techBy: v }); return q && (q.techBy === undefined || (q.techBy[one.id].sp === 'Mocchi' && q.techBy[one.id].nm === '')); }), 'こわれた techBy は捨てるか、整えて読む');
// 点と順位: techBy のある・なしで同じ
const same = (f) => all.every((x) => { const b = cp(x.s); delete b.techBy; return JSON.stringify(f(cp(x.s))) === JSON.stringify(f(b)); }); ok(same((s) => SUC.evaluate(s)), '総合力は1点も変わらない'); ok(same((s) => { const r = SUC.endTurn(s).state; delete r.techBy; return r; }), '次の月へ進めた結果(乱数を含む)も同じ');
const src = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8'); ok(!/techBy/.test(src('56-monsuc-rank.jsx')), 'ランキングへ送る中身を作る所(56-monsuc-rank.jsx)は techBy を読まない');
{ const r3 = src('56-monhero-success-r3-store.jsx'), fight = r3.slice(r3.indexOf('const a = { species: sp, name: run.nick'), r3.indexOf('const osp = spOf')); ok(fight.length > 50 && !/techBy/.test(fight), '試合の計算へ渡す中身にも入れない'); }
// 引退とボックス
{ const st = src('56-monhero-success-store.jsx'), line = /^const msxTechByNorm = .*$/m.exec(st); ok(!!line, '保存の整え方 msxTechByNorm がある'); const f = vm.runInNewContext(`${line[0].replace('const msxTechByNorm =', 'var f =')};f`, { msxIsObj: (v) => !!v && typeof v === 'object' && !Array.isArray(v), msxTechCanon: (x) => x });
  const o = f(one.s.techBy, one.s.techs); ok(o && o.techBy[one.id].sp === one.m.species && o.techBy[one.id].nm === one.m.name, '引退の記録に、相手の種と名前が残る'); ok(f(o.techBy, []) === null && f(null, one.s.techs) === null && f({ [one.id]: { sp: '<b>' } }, one.s.techs) === null, '持っていない技・こわれた形は残さない'); ok(JSON.stringify(f(o.techBy, one.s.techs)) === JSON.stringify(o), 'くり返し読んでも形が変わらない');
  ok(/msxTechByNorm\(m\.techBy, tm\.techs\)/.test(st) && /msxTechByNorm\(s\.techBy, s\.techs\)/.test(src('56-monhero-success-r3-store.jsx')), 'ボックスの読み直しと、引退の記録の両方を通る'); }
process.exit(ng ? 1 : 0);
