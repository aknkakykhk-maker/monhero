#!/usr/bin/env node
// ビートクエストの合体技(39-beat-quest-combo.jsx・台帳 r1223-270〜298)の表・起き方・覚え書きを、本体の計算そのもので確かめる。
//   node tools/mode/beat-quest-combo-check.js [--table](--table … 78組の効果の説明を出す)
// 組と名前は仮。この検査は、名前そのものは決めつけない(表を直しても落ちない。数のそろい・重なり・長さだけを見る)
'use strict';
const fs = require('fs'), path = require('path');
const { Q, setup, start, perfOf } = require('./beat-quest-arm-balance');
let ng = 0; const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note !== '' && !cond ? ` (${note})` : ''}`); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), C = Q.BEAT_QUEST_COMBOS, REST = Q.BEAT_QUEST_REST_ID, ids = Object.keys(Q.BEAT_QUEST_EX), last = (st) => st.log[st.log.length - 1];
if (process.argv.includes('--table')) { for (const c of C) console.log(`${c.id} ${c.name}: ${Q.beatQuestComboSay(c)}`); process.exit(0); }
const turn = (st, id, r = 0.8) => Q.beatQuestTurnApply(st, perfOf(r), id);

// 1. 表
const two = C.filter((c) => c.sps.length === 2), three = C.filter((c) => c.sps.length === 3), key = (c) => [...c.sps].sort().join('|');
ok('2体と3体の組だけ・知らない子がいない・同じ子を2回使わない', two.length + three.length === C.length && C.every((c) => c.sps.every((s) => ids.includes(s)) && new Set(c.sps).size === c.sps.length));
ok('印・組・名前が重ならない', [C.map((c) => c.id), C.map(key), C.map((c) => c.name)].every((l) => new Set(l).size === l.length));
{ const n = (l, sp) => l.filter((c) => c.sps.includes(sp)).length, bad = ids.filter((sp) => n(two, sp) !== 4 || n(three, sp) < 1 || n(three, sp) > 2); ok('2体の組は1体に4つ・3体の組は1〜2つ', !bad.length, bad.join()); }
{ const set = new Set(two.map(key)), bad = three.filter((c) => ![[0, 1], [0, 2], [1, 2]].some(([a, b]) => set.has([c.sps[a], c.sps[b]].sort().join('|')))); ok('3体の組は、2体の組を中に含む(編み出しの入口がある)', !bad.length, bad.map((c) => c.id).join()); }
{ const bad = C.filter((c) => [...c.name].length > 14 || [...c.hint].length > 15 || /(?<!帽)子|いちばん/.test(c.hint + Q.beatQuestComboSay(c)) || /undefined|NaN/.test(Q.beatQuestComboSay(c))); ok('名前14字・ヒント15字まで・効果の説明が作れる', !bad.length, bad.map((c) => c.id).join()); }
{ const P = path.join(__dirname, '../../monster-hero/src/parts/'), hit = fs.readdirSync(P).filter((f) => f !== '39-beat-quest-combo.jsx' && /^39-beat-quest|^80-/.test(f)).filter((f) => { const s = fs.readFileSync(P + f, 'utf8'); return C.some((c) => [...c.name].length >= 6 && s.includes(c.name)); }); ok('合体技の名前は、表のほかに書いていない', !hit.length, hit.join()); }

// 2. 起き方
const c0 = three.find((c) => two.some((d) => d.sps.every((s) => c.sps.includes(s)))), d0 = two.find((d) => d.sps.every((s) => c0.sps.includes(s)));
ok('選ぶ順がちがっても同じ組', Q.beatQuestComboFind([...c0.sps].reverse()).c === c0 && Q.beatQuestComboFind([...d0.sps].reverse()).c === d0);
{ const other = ids.find((s) => !d0.sps.includes(s) && !three.some((c) => key(c) === [...d0.sps, s].sort().join('|')) && !d0.sps.some((x) => two.some((d) => d.sps.includes(x) && d.sps.includes(s)))); const f = Q.beatQuestComboFind([d0.sps[0], other, d0.sps[1]]); ok('3体で表に無い時は、中の2体の組が起きる', f.c === d0 && same(f.at, [0, 2])); }
{ const none = (() => { for (const a of ids) for (const b of ids) if (a !== b && !two.some((d) => d.sps.includes(a) && d.sps.includes(b))) return [a, b]; })(); ok('表に無い組・1体・おかしな値は、合体しない', [none, [ids[0]], [], null, ['x', 'toString']].every((l) => Q.beatQuestComboFind(l) === null)); }
{ const pairs = two.map((d) => d.sps), t = ids.flatMap((a) => pairs.filter((p) => p.includes(a)).slice(0, 2).map((p) => p)), a = t[0], share = pairs.find((p) => p !== a && p.includes(a[1]) && !three.some((c) => key(c) === [...new Set([...a, ...p])].sort().join('|'))); if (share) { const z = share.find((x) => x !== a[1]); ok('2体の組が2つある時は、先に選んだ2体', Q.beatQuestComboFind([a[0], a[1], z]).c.sps.every((s) => a.includes(s))); } }

// 3. 撃つ
const field = (sps) => { const st = start(10, setup(10)); st.foe.quirks = []; st.foe.hp = st.foe.hpMax = 90000; sps.forEach((sp, i) => { st.members[i].sp = sp; }); st.members.forEach((m) => { m.x = 100; m.xq = 0.8; m.xt = false; }); st.queue = [0, 1, 2].map((i) => ({ who: 'ally', i })).concat({ who: 'foe', i: 0 }); return st; };
{ const bad = []; for (const c of C) { const st = field(c.sps), a = Q.beatQuestExFire(st, c.sps.map((_, i) => i)), l = last(a), sum = l.list.reduce((n, x) => n + x.v, 0); if (l.combo !== c.id || l.v !== sum + l.cv || !Number.isFinite(l.v) || l.list.length !== c.sps.length || a.members.some((m) => !(m.hp >= 0 && m.hp <= m.hpMax) || !(m.guts >= 0 && m.guts <= 100)) || (c.parts.some((p) => p[0] === 'hit') && !(l.cv > 0))) bad.push(c.id); let b = a; for (let k = 0; k < 14 && !b.over; k++) { const q = Q.beatQuestTurnNow(b); b = turn(b, q.who === 'ally' ? (b.members[q.i].guts >= 62 ? b.members[q.i].techs[0] : REST) : null, 0.7); } if (b.members.some((m) => !Number.isFinite(m.hp) || !Number.isFinite(m.guts)) || !Number.isFinite(b.dealt)) bad.push(c.id + ' 後'); } ok('78組とも撃てて、その後の戦いでも数が壊れない', !bad.length, bad.join()); }
{ const st = field(['Mocchi', 'Mia', 'Zan']); st.members[2].x = 0; const a = Q.beatQuestExFire(st, [0, 1]); ok('表に無い組は、それぞれの EX が出るだけ', !last(a).combo && last(a).list.length === 2 && a.members[0].xb.atk.v === 0.5 && a.stage.v === 8); }
{ const w = field(['Suezo', 'Yaobikuni', 'Snegurochka']); w.queue = [{ who: 'ally', i: 0 }, { who: 'foe', i: 0 }]; const two1 = Q.beatQuestExFire(w, [0, 1]), two2 = Q.beatQuestExFire(Q.beatQuestExFire(w, [0]), [1]); ok('2体が敵の番を止めても、止まるのは1ラウンドに1回だけ(同時でも、別々でも)', [two1, two2].every((b) => !b.queue.some((q) => q.who === 'foe') && !b.foeSkip)); }
{ const g = Q.beatQuestExFire(field(['Golem', 'Ham', 'Mia']), [0, 1]), i = Q.beatQuestExFire(field(['Iblis', 'Ark', 'Mia']), [0, 1]); ok('ゴーレム・ハムは守りを捨てずに撃つ', !(g.members[0].bare > 0) && g.members[0].counter.length === 1 && g.members[1].counter.length === 1); ok('アーク・イブリースはライフを払わない', i.members[0].hp === i.members[0].hpMax); }
{ let s = Q.beatQuestExFire(field(['Tiger', 'Ham', 'Mia']), [0, 1]); ok('ライガー・ハム: 片方が撃つと、もう片方の次の技だけが伸びる', s.relay.on.length === 0 && (s.members[0].guts = 100, s = turn(s, s.members[0].techs[0]), same(s.relay.on, [1])) && (s.members[1].guts = 100, s = turn(s, s.members[1].techs[0]), same(s.relay.on, [0]))); }

// 4. 覚え書き
const N = Q.beatQuestNormalizeCombo, S = Q.beatQuestComboForSave, L = Q.beatQuestComboLearn;
{ const st = field(d0.sps), log = last(Q.beatQuestExFire(st, [0, 1])), a = L(N(null), st, log), b = L(a.book, st, log); ok('初めての時だけ「編み出した」・回数は2回とも足す', a.fresh && !b.fresh && same(b.book.found, [d0.id]) && b.book.ex[d0.sps[0]] === 2 && b.book.ex[d0.sps[1]] === 2);
  ok('撃つ前の合図は、まだ編み出していない組だけ', Q.beatQuestComboSpark(N(null), st, [0, 1]) && !Q.beatQuestComboSpark(a.book, st, [0, 1]) && !Q.beatQuestComboSpark(N(null), st, [0])); }
{ const at = (c, n) => Q.beatQuestComboStep(N({ v: 1, ex: { [c.sps[0]]: n } }), c); ok('見えてくる段: 2体は 3・8・15・20・26回、3体は 5・12・22・30・39回', same([0, 2, 3, 8, 15, 20, 26, 999].map((n) => at(d0, n)), [0, 0, 1, 2, 3, 4, 5, 5]) && same([4, 5, 12, 22, 30, 39].map((n) => at(c0, n)), [0, 1, 2, 3, 4, 5]) && Q.beatQuestComboStep(N({ v: 1, found: [d0.id] }), d0) === 6); }
{ const raw = { v: 1, ex: { Mocchi: 3, 未来の子: 7, Tiger: 'x', Zan: -2 }, found: ['d01', 'd99'], seen: { d01: 6, zzz: 9 }, extra: { a: 1 } }; ok('知らない子・知らない印・知らない項目・おかしな数を落とさずに書き戻す', same(S(N(raw)), raw) && same(S(N(S(N(raw)))), raw)); const st = field(['Tiger', 'Mia', 'Zan']), b = L(N(raw), st, last(Q.beatQuestExFire(st, [0]))).book; ok('おかしな数は0から数え直す', b.ex.Tiger === 1 && b.ex['未来の子'] === 7); }
ok('壊れている・この版より新しい時は、書かない', ['', 0, [], 'x', { v: 2, found: ['d01'] }, { v: 1, ex: [] }, { v: 1, found: {} }, { v: 1, seen: 3 }, {}].every((x) => S(N(x)) === null && Q.beatQuestComboStep(N(x), d0) === 0) && S(N(null)) !== null);
console.log(ng ? `\nNG ${ng} 件` : '\n全部 OK'); process.exit(ng ? 1 : 0);
