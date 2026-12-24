#!/usr/bin/env node
// ビートクエストの EX(39-beat-quest-ex.jsx・台帳 r1223-258〜273)を、本体の計算そのもので確かめる。
//   node tools/mode/beat-quest-ex-check.js
// 見張る事: 31体の表と名前(モンヒロバトルの EX と同じ)/ ゲージのたまり方と持ち越し / 満タンの子だけ同時に撃てて番は進まない / 部品1つずつの効き目 / 真EX / 前の決まりの戦いに触れない / かばって返す分の数え方
'use strict';
const fs = require('fs'), path = require('path');
const { Q, setup, start, perfOf } = require('./beat-quest-arm-balance');
let ng = 0; const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note !== '' && !cond ? ` (${note})` : ''}`); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), clone = (x) => JSON.parse(JSON.stringify(x)), REST = Q.BEAT_QUEST_REST_ID, X = Q.BEAT_QUEST_EX, ids = Object.keys(X);
const turn = (st, id, r = 0.8, act) => Q.beatQuestTurnApply(st, perfOf(r), id, act), last = (st) => st.log[st.log.length - 1];
// 決まった子を先頭に置いた第10話。癖は外し、番の順は 味方3体 → 敵 にそろえる
const mk = (sp, best = false) => { const st = start(10, setup(10, false, sp)); st.members[0].xt = best; st.foe.quirks = []; st.foe.hp = st.foe.hpMax = 90000; st.queue = [0, 1, 2].map((i) => ({ who: 'ally', i })).concat({ who: 'foe', i: 0 }); st.members.forEach((m) => { m.x = 0; m.xq = 0.8; }); st.members[0].x = 100; return st; };
const toFoe = (st) => { let s = st; while (Q.beatQuestTurnNow(s).who !== 'foe') s = turn(s, REST); return s; };

// 1. 表
ok('31体の全部に EX が1つずつある', ids.length === 31 && same([...ids].sort(), [...Q.beatQuestStarterChoices()].sort()), ids.length);
{ const src = fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts/32-tactics-units.jsx'), 'utf8'), at = src.indexOf('const TACTICS_EX_SKILLS ='), body = src.slice(at, src.indexOf('\n});', at));
  const bad = ids.filter((sp) => { const m = new RegExp(`\\b${sp}: Object\\.freeze\\(\\{[\\s\\S]*?name: ?'([^']+)'`).exec(body); return !m || m[1] !== X[sp].name; }); ok('名前は、モンヒロバトルの EX と同じ', !bad.length, bad.join()); }
{ const bad = ids.filter((sp) => [...X[sp].say].length > 26 || [...X[sp].up].length > 18 || /(?<!帽)子/.test(X[sp].say + X[sp].up)); ok('説明は26字・一押しは18字まで', !bad.length, bad.join()); }

// 2. ゲージ
{ let st = mk('Mocchi'); st.members.forEach((m) => { m.x = 0; }); const t0 = st.members[0].techs[0]; st.members[0].guts = 100;
  const a = turn(st, t0, 0.95), b = turn(st, t0, 0.5), c = turn(st, REST); ok('自分の番の演奏で自分だけたまる(95%で30・60%未満で12)・ためるでは、たまらない', a.members[0].x === 30 && a.members[1].x === 0 && b.members[0].x === 12 && c.members[0].x === 0);
  const f = turn(toFoe(st), null, 0.8); ok('防ぐ番の演奏は、立っている全員に8', f.members.every((m) => m.x === 8)); ok('成績は、ためた演奏の平均を覚える', Math.abs(a.members[0].xq - 0.95) < 1e-9); }
{ const st = start(10, setup(10)); ok('山場だけを遊ぶ時は40から始まる', st.members.every((m) => m.x === 40)); }
{ const set = setup(3), run = Q.beatQuestRunStart({ party: set.party, boss: Q.beatQuestStoryBossOf(3), tier: 2, seed: 5, equip: set.equip, progression: true }); run.run.story = 3; ok('話の初めの手下戦は0から', run.members.every((m) => m.x === 0));
  run.members[0].x = 77; run.members[0].xq = 0.9; run.over = 'win'; const next = Q.beatQuestRunNext(run, set.party, set.equip); ok('同じ話の次の戦いへ、ゲージと成績を持ち越す', next.members[0].x === 77 && next.members[0].xq === 0.9 && next.members[1].x === 0); }

// 3. 撃つ
{ const st = mk('Mocchi'), was = JSON.stringify(st), a = Q.beatQuestExFire(st, [0, 1, 0]); ok('満タンの1体だけが撃ち、番は進まず、元の状態は変わらない', last(a).k === 'ex' && last(a).list.length === 1 && a.members[0].x === 30 && a.members[0].xc === 1 && same(a.queue, st.queue) && JSON.stringify(st) === was);
  st.members.forEach((m) => { m.x = 100; }); ok('3体そろえば、同時に撃てる', last(Q.beatQuestExFire(st, [2, 0, 1])).list.map((r) => r.i).join('') === '201');
  ok('だれも満タンでない・敵の番・おかしな指定では、何も起きない', [Q.beatQuestExFire(a, [0]) === a, Q.beatQuestExFire(st, null) === st, Q.beatQuestExFire(st, [9, -1, 'x']) === st, (() => { const f = toFoe(st); return Q.beatQuestExFire(f, [0]) === f; })()].every(Boolean)); }
{ const st = mk('Golem'); st.foe.hp = 5; const a = Q.beatQuestExFire(st, [0]); ok('EX で倒しきれば勝ち', a.over === 'win' && a.foe.hp === 0); }

// 4. 部品
const fire = (sp, best, prep) => { const st = mk(sp, best); if (prep) prep(st); return Q.beatQuestExFire(st, [0]); };
{ const hit = (sp, prep) => { const st = mk(sp); if (prep) prep(st); return st; }, base = turn(hit('Mocchi'), mk('Mocchi').members[0].techs[0]), up = turn(fire('Mocchi'), mk('Mocchi').members[0].techs[0]); ok('モッチー: 次の技が1.5倍', Math.abs(last(up).v / last(base).v - 1.5) < 0.02, last(up).v / last(base).v); }
{ const a = turn(fire('Tiger'), mk('Tiger').members[0].techs[0]), b = turn(fire('Tiger', true), mk('Tiger').members[0].techs[0]), ea = last(a).ex.find((e) => e.k === 'bolt'), eb = last(b).ex.find((e) => e.k === 'bolt'); ok('ライガー: 追い打ち45%・真EXは2回で70%', Math.abs(ea.v / last(a).v - 0.45) < 0.01 && ea.n === 1 && Math.abs(eb.v / last(b).v - 0.7) < 0.01 && eb.n === 2); }
{ const st = mk('Suezo'), a = Q.beatQuestExFire(st, [0]); ok('スエゾー: 敵の次の番が無くなる', !a.queue.some((q) => q.who === 'foe') && a.foe.xd.taken.t === 3 && fire('Suezo', true).foe.xd.taken.t === 4);
  const late = mk('Suezo'); late.queue = [{ who: 'ally', i: 0 }]; let b = Q.beatQuestExFire(late, [0]); b = turn(b, REST); ok('敵が動いた後に撃つと、次のラウンドの番が止まる(1回だけ)', b.round === 2 && !b.queue.some((q) => q.who === 'foe') && !b.foeSkip); }
{ const a = fire('Golem'), n = turn(toFoe(mk('Golem')), null), g = turn(toFoe(a), null); ok('ゴーレム: 次に受けるダメージが2倍・その1回だけ', last(g).aim !== 0 || Math.abs(last(g).v / last(n).v - 2) < 0.05); ok('守りを捨てるのは、敵の番が1回終わるまで', a.members[0].bare === 1 && g.members[0].bare === 0); ok('真EX: 敵がひるむ', fire('Golem', true).foe.stag === 0.6); }
{ const hurt = (st, j) => { const s = toFoe(st); s.foe.techs = s.foe.techs.slice(0, 1); return turn(s, null); }, a = hurt(fire('Zan')), hits = (last(a).ex || []).filter((e) => e.k === 'dodge').length; ok('ザン: 狙われたら、かわして1回減る', a.members[0].dodge === 2 - hits && (hits === 0 || a.members[0].hp === a.members[0].hpMax)); }
{ const a = turn(toFoe(fire('Ham')), null); ok('ハム: 敵の番の後にカウンター・残り1回', last(a).ex.some((e) => e.k === 'counter' && e.v > 0) && a.members[0].counter[0].n === 1); }
{ let a = toFoe(fire('Spooky')); const h = () => a.members.reduce((n, m) => n + m.hp, 0), h0 = h(); a = turn(a, null); ok('スプーキー: 初めの1回は空振り・次は当たる', h() === h0 && last(a).ex.some((e) => e.k === 'miss')); a = toFoe(a); const h1 = h(); a = turn(a, null); ok('まどっていても、次の1回は当たる', h() < h1); }
{ const a = fire('Dreamy'), sh = a.members[1].sh, b = turn(toFoe(a), null, 0.1); ok('ドリーミィ: 守りが先に減る', sh === Math.round(a.members[1].hpMax * 0.3) && b.members.every((m, i) => m.hp === m.hpMax || m.sh === 0)); }
{ const a = fire('Undine', false, (st) => { st.members[2].hp = 0; st.members[1].hp = 10; }); ok('ウンディーネ: 倒れた仲間が起き、1番弱った仲間が満タン', a.members[2].hp === Math.round(a.members[2].hpMax * 0.5) && a.members[1].hp === a.members[1].hpMax); }
{ const a = fire('Iblis', false, (st) => { st.members[0].hp = 3; }); ok('イブリース: ライフを払っても倒れない', a.members[0].hp === 1); }
{ let s = fire('Floriel'), seen = []; for (let k = 0; k < 9 && s.bloom; k++) { const q = Q.beatQuestTurnNow(s); if (q.who === 'ally') s.members[q.i].guts = 100; s = turn(s, q.who === 'ally' ? s.members[q.i].techs[0] : null); seen.push(...(last(s).ex || [])); } const z = seen.find((e) => e.k === 'bloomed'); ok('フロリエル: 5輪で満開になり、与えた分の6割が返る', seen.filter((e) => e.k === 'bloom').length === 4 && z && z.v > 0 && !s.bloom); }
{ let s = fire('Mia'); const g = s.members[1].guts; s.members[0].guts = 100; s = turn(s, s.members[0].techs[0]); ok('ミーア: 仲間が技を撃つたびに全員のガッツ +8', s.members[1].guts === Math.min(100, g + 8 + (last(s).fx || []).includes('teamGuts') * 20)); }
{ let s = fire('Yggdrasil'); const n = () => Object.values(s.members[1].xb).length; ok('ユグドラシル: 全員に守りと回復', n() === 2); for (let r = 0; r < 3; r++) { const at = s.round; while (s.round === at) s = turn(s, Q.beatQuestTurnNow(s).who === 'foe' ? null : REST, 1); } ok('3ラウンドで切れる', n() === 0); }
{ const st = mk('Mocchi'); st.members[0].ab = { atkUp: { v: 0.1, t: 2 } }; const a = Q.beatQuestExFire(st, [0]); ok('EX の強化は、武器の強化とは別の入れ物', same(a.members[0].ab, st.members[0].ab) && a.members[0].xb.atk.v === 0.5); }

// 5. 真EX・前の決まり・かばって返す分
{ const st = start(10, setup(10)), want = st.members.map((m) => Object.values(m.wt).some((t) => Q.beatQuestWeaponFormsOf(m.sp).includes(t.form))); ok('得意な武器を1本でも持つと真EX', same(st.members.map((m) => m.xt), want)); }
{ // 単発は30残り、合体技は0。単発を撃つたびに次の合体技の一撃が +25%(3回まで)で、撃つと戻る。サポートには効かないが、数は戻る
  const hitC = Q.BEAT_QUEST_COMBOS.find((c) => c.sps.length === 2 && c.kind !== 'aid' && c.parts.some((x) => x[0] === 'hit') && c.parts.every((x) => x[0] !== 'cost')), aidC = Q.BEAT_QUEST_COMBOS.find((c) => c.sps.length === 2 && c.kind === 'aid');
  const st = (c, mood) => { const m = mk([...c.sps, ['Mocchi', 'Plant', 'Mia', 'Zan'].find((x) => !c.sps.includes(x))]); m.foe.hp = m.foe.hpMax = 1e7; m.members.forEach((x) => { x.x = 100; }); if (mood) m.xMood = mood; return m; }, cv = (mood) => last(Q.beatQuestExFire(st(hitC, mood), [0, 1])).cv, base = cv(0);
  ok('単発を撃つたびに、次の合体技の一撃が 25% ずつ大きくなる(3回まで)', base > 0 && [[1, 1.25], [2, 1.5], [3, 1.75], [9, 1.75]].every(([n, k]) => Math.abs(cv(n) / base - k) < 0.02));
  const a = Q.beatQuestExFire(st(hitC, 2), [0, 1]), b = Q.beatQuestExFire(st(aidC, 2), [0, 1]), c = Q.beatQuestExFire(st(hitC, 1), [0]);
  ok('合体技を撃つと、撃った子のゲージも上乗せの数も0に戻る', [a, b].every((x) => x.xMood === 0 && x.members[0].x === 0 && x.members[1].x === 0));
  ok('単発は、撃った子に30残り、上乗せの数が1つ増える', c.xMood === 2 && c.members[0].x === 30);
  ok('サポートの合体技は、上乗せがあってもダメージ0', !(last(b).cv > 0));
}
{ const s10 = setup(10), { arms, armWield, armSlots, ...old } = s10.equip, p = start(10, { ...s10, equip: old }), a = turn(p, p.members[p.queue[0].i]?.techs[0] || null); ok('新しい武器を渡さない戦いには、ゲージも EX も無い', p.members.every((m) => m.x === undefined && m.xb === undefined) && !Q.beatQuestExReady(p).length && !JSON.stringify(a).includes('"xb"')); }
{ const st = mk('Mocchi'); let s = toFoe(st); s.members.forEach((m, i) => { m.ac = i === 1 ? { v: 0.6, t: 2 } : null; }); s.foe.hp = 10; const d0 = s.dealt, a = turn(s, null, 0.1), c = last(a).cover || 0; ok('かばって返した分は、本当に減った分だけ数える', a.foe.hp >= 1 && a.dealt - d0 === 10 - a.foe.hp && (c === 0 || a.foe.hp === Math.max(1, 10 - Math.round(c * 0.2))), `${a.dealt - d0} ${a.foe.hp}`);
  s.foe.hp = 0; s.killed = true; const z = turn(s, null, 0.1); ok('敵のライフが0なら、返して1に戻さない', z.foe.hp === 0 && z.dealt === d0); }

// 6. くじの手で、31体を順に先頭へ置いて回す: 数が壊れない・必ず終わる
{ let seed = 11; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, bad = [], num = (v, max) => Number.isFinite(v) && v >= 0 && v <= max;
  ids.forEach((sp, k) => { let x = start(1 + (k % 10), setup(1 + (k % 10), false, sp)), n = 0; x.members.forEach((m) => { m.xt = k % 2 === 0; }); while (!x.over && n++ < 400) { if (rnd() < 0.2) x.members[0].x = 100; const go = Q.beatQuestExReady(x); if (go.length && rnd() < 0.7) x = Q.beatQuestExFire(x, go); if (x.over) break; const q = Q.beatQuestTurnNow(x), m = q.who === 'ally' && x.members[q.i], l = m ? m.techs.filter((id) => Q.beatQuestTechCost(Q.beatQuestTechById(m.sp, id, m)) <= m.guts) : []; x = turn(x, m ? l[Math.floor(rnd() * l.length)] || REST : null, 0.3 + rnd() * 0.7); if (!num(x.foe.hp, x.foe.hpMax) || !Number.isFinite(x.dealt) || x.members.some((y) => !num(y.hp, y.hpMax) || !num(y.guts, 100) || !num(y.x, 100) || !(y.sh >= 0))) { bad.push(`${sp} ${n}手`); break; } } if (!x.over) bad.push(`${sp} 終わらない`); });
  ok('31体を順に、くじの手で最後まで: 数が壊れず、必ず終わる', !bad.length, bad.slice(0, 4).join(' / ')); }
console.log(ng ? `\nNG ${ng} 件` : '\n全部 OK'); process.exit(ng ? 1 : 0);
