#!/usr/bin/env node
// 武器の熟練の、戦いの中の働き(39-beat-quest-jukuren-fight.jsx)を、本体の戦いの計算で確かめる。公開の印は読む時だけ入れる。保存・通信なし。
//   node tools/mode/beat-quest-jukuren-fight-check.js
// 守る事: 渡した状態を書き換えない・数が壊れない・全部 JSON になる / 表の文どおりに働く / 同じ種類が2体の時、敵に付く物は大きい方1つだけ / 港のボスの守りを飛び越えない / 総合力には常時の分だけ入る / 選べない技は出ない
'use strict';
const assert = require('node:assert/strict'), R = require('node:path').resolve(__dirname, '../..');
require('./beat-quest-port-world').use({ text: [['39-beat-quest-jukuren.jsx', /const BEAT_QUEST_JUKUREN_ON = false/, 'const BEAT_QUEST_JUKUREN_ON = true']] }); process.env.BQ_ALL31 = '1';
const { Q, seedOf, key, fight, begin, field, equipment } = require('./beat-quest-port-run'), { fixed, levelOf } = require('./beat-quest-port-teams');
const KINDS = Object.keys(Q.BEAT_QUEST_JUKUREN_KINDS), HOOKS = Q.BEAT_QUEST_JUKUREN_HOOKS, json = (x) => JSON.parse(JSON.stringify(x)), eq = (a, b, m) => assert.deepEqual(json(a), json(b), m), wonOf = (lv) => (lv >= 100 ? 100 : lv >= 50 ? 50 : lv >= 30 ? 30 : 0);
// forms … 隊員ごとの持つ武器 / lv … 隊員ごとの { 種類: 熟練 Lv. }
const squad = (no, team, forms, lv, techs = {}) => {
  const s = fixed(no, 3, 0, 'story', team, levelOf(no)), items = [], exp = {}, won = {};
  s.party.members.forEach((m, i) => { s.armWield[key(m)] = [0, 1, 2, 3].map((j) => (forms[i][j] ? (items.push({ uid: `j${i}-${j}`, form: forms[i][j], tier: 4, rarity: 'U', plus: 8, dup: 1 }), `j${i}-${j}`) : null)); exp[key(m)] = Object.fromEntries(Object.entries(lv[i] || {}).map(([f, n]) => [f, Q.beatQuestJukurenTotal(n)])); won[key(m)] = Object.fromEntries(Object.entries(lv[i] || {}).map(([f, n]) => [f, wonOf(n)])); if (techs[i]) s.party.techs[key(m)] = techs[i]; });
  s.arms = Q.beatQuestNormalizeArms({ items, gifts: [] }); return Object.assign(s, { jukuren: Q.beatQuestNormalizeJukuren({ v: 1, exp, won }), jukurenOk: true });
};
const go = (s, no = 12, mode = 'story') => begin(s, { mode, no, seed: seedOf(3, no, 5) }), perf = (rate = 0.8, mJ = 10, more = {}) => ({ rate, crit: false, marv: rate - 0.2, mJ, nJ: 24, done: true, ...more });
const at = (b, who, i) => { const c = json(b); c.queue = [{ who, i }, ...c.queue.filter((q) => !(q.who === who && q.i === i))]; return c; }, solid = (b) => { const c = json(b); c.foe.hpMax = c.foe.hp = 1e7; return c; };
const act = (b, i, id, p = perf()) => Q.beatQuestTurnApply(at(b, 'ally', i), p, id), foe = (b, p = perf(0.3)) => Q.beatQuestTurnApply(at(b, 'foe', 0), p, null), last = (b) => b.log.at(-1);
const S = (b, k, i = 0) => b.jk.find((o) => o.k === k && o.i === i).S, M = (b, k, i = 0) => b.jk.find((o) => o.k === k && o.i === i).M;
const CAN = (k) => Object.keys(Q.BEAT_QUEST_ARM_CAN).find((sp) => Q.BEAT_QUEST_ARM_CAN[sp].includes(k) && !['Golem', 'Zan'].includes(sp));
const solo = (k, lv, techs, no) => { const sp = CAN(k), mates = ['Golem', 'Zan'], s = squad(no || 12, [sp, ...mates], [[k], ['axe'], ['scythe']].map((f, i) => (i ? [Q.BEAT_QUEST_ARM_CAN[mates[i - 1]].find((x) => x !== k && !['bell', 'flute', 'fan', 'tome', 'flag', 'baton'].includes(x))] : f)), [{ [k]: lv }], techs ? { 0: techs } : {}); return s; };
// 敵の次の技が1体を狙う・全体に当たる戦い
const facing = (make, target) => { for (let no = 11; no < 30; no++) { const b = solid(go(make(no), no)); for (let n = 0; n < 4; n++) { b.foe.acts = n; if (b.foe.port) b.foe.port.acts = n; if (Q.beatQuestTechTarget(Q.beatQuestFoeTechNow(b)) === target) return b; } } throw Error(target); };
const tests = {
  '表の数の名前は全部、働きの中で使っている。使っている名前は全部、表にある'() {
    for (const k of KINDS) {
      const H = HOOKS[k]; assert(H && H.mul && H.grow.length === 2, k); const src = Object.values(H).map((f) => (Array.isArray(f) ? f.join(';') : String(f))).join('\n'), p = Object.keys(Q.beatQuestJukurenP(k, 100, 100)), word = p.filter((x) => !/^\d+$/.test(x)), used = new Set([...src.matchAll(/\bp\.([a-z]\w*)/gi)].map((m) => m[1])), nums = new Set([...src.matchAll(/p\[(\d+)\]/g)].map((m) => m[1]));
      for (const x of used) assert(word.includes(x), `${k}: ${x} が表に無い`); for (const x of word) assert(used.has(x) || (x === 'lowg' && /bqjLowGuard/.test(src)) || (k === 'cannon' && x === 'c'), `${k}: ${x} を使っていない`);
      if (!word.length) for (const x of p) assert(nums.has(x), `${k}: Lv.${x} を使っていない`);
      for (const r of Q.beatQuestJukurenRows(k).filter((r) => r.sys === 'sodachi' && !r.all)) assert(/熟練値 \+\d+%/.test(r.say), `${k} ${r.name}`);
    }
  },
  '24種類: 育ちの始まりから Lv.250 まで、数が壊れない・全部 JSON になる'() {
    for (const k of KINDS) for (const lv of [1, 26, 35, 68, 100, 250]) {
      const s = solo(k, lv, [`jk:${k}:${lv >= 100 ? 5 : lv >= 50 ? 4 : lv >= 30 ? 3 : lv >= 15 ? 2 : 1}`, 'wa:j0-0']); let n = 0;
      fight(s, { mode: 'story', no: 12, seed: seedOf(lv, 12, 5), rate: 0.75, ex: true, vary: true, observe: (b) => { eq(b.jk.find((o) => o.i === 0).k, k); }, trace: (a, b) => { n++; for (const m of b.members) assert(Number.isFinite(m.hp) && m.hp >= 0 && m.hp <= m.hpMax && Number.isFinite(m.guts) && m.guts >= 0, `${k} Lv.${lv}`); assert(Number.isFinite(b.foe.hp) && b.foe.hp >= 0 && Number.isFinite(b.dealt)); assert(!/null/.test(JSON.stringify(b.jk)), `${k} Lv.${lv} ${JSON.stringify(b.jk)}`); eq(b.jk, json(b.jk)); } }); assert(n > 3, k);
    }
  },
  '試しに回しても、もとの戦いは変わらない(予測と同じ呼び方)'() { for (const k of KINDS) { const b = solid(go(solo(k, 100))), t = JSON.stringify(b); act(b, 0, 'wa:j0-0'); foe(b); assert.equal(JSON.stringify(b), t, k); } },
  '刀: 剣気が満ちた次の刀の技は必ずクリティカル。Lv.30 の試練に勝つまでは5つのまま'() {
    for (const [lv, need] of [[1, 5], [30, 4], [50, 3]]) { let b = solid(go(solo('katana', lv))); S(b, 'katana').ki = need - 1; assert(!last(act(b, 0, 'wa:j0-0', perf(0.6, 0))).crit, `${lv}`); S(b, 'katana').ki = need; b = act(b, 0, 'wa:j0-0', perf(0.6, 0)); assert(last(b).crit, `${lv}`); assert.equal(S(b, 'katana').ki, 0); }
    const s = solo('katana', 40); s.jukuren.won = {}; const b = solid(go(s)); S(b, 'katana').ki = 4; assert(!last(act(b, 0, 'wa:j0-0', perf(0.6, 0))).crit);
  },
  '手甲: いちばん弱った仲間の4割を、半分にして受ける。反撃のダメージは出ない'() {
    const b = facing((no) => solo('gauntlet', 34, null, no), 'one'); let seen = 0;
    for (let r = 1; r < 40; r++) { const c = json(b); c.round = r; c.members[1].hp = Math.round(c.members[1].hpMax * 0.3); const d = foe(c), L = last(d); if (L.aim !== 1) continue; seen++; const plain = json(c); S(plain, 'gauntlet'); plain.jk = []; const P = last(foe(plain)).vs; assert(Math.abs(L.vs[1] - P[1] * 0.6) <= 2 && Math.abs(L.vs[0] - P[1] * 0.2) <= 2, `${L.vs} / ${P}`); assert.equal(d.dealt, c.dealt); assert(M(d, 'gauntlet')[1].gb > 0); assert.equal(S(d, 'gauntlet').u, 1); } assert(seen > 0);
  },
  '槍: Lv.46 は最初のラウンドに仲間が全員、敵より先。Lv.30 は先手の後、敵の番が最後になる'() {
    eq(go(solo('spear', 46)).queue.at(-1).who, 'foe'); const b = solid(go(solo('spear', 30))); b.queue = [{ who: 'ally', i: 0 }, { who: 'foe', i: 0 }, { who: 'ally', i: 1 }, { who: 'ally', i: 2 }]; eq(Q.beatQuestTurnApply(b, perf(), 'wa:j0-0').queue.map((q) => q.who), ['ally', 'ally', 'foe']);
  },
  '大槌: 足止めが7つで敵の番が1回休み。途中の足止めは次の戦いへ残る'() {
    const b = solid(go(solo('hammer', 30))); S(b, 'hammer').c = 6; b.queue = [{ who: 'ally', i: 0 }, { who: 'ally', i: 1 }, { who: 'foe', i: 0 }]; const d = Q.beatQuestTurnApply(b, perf(), 'wa:j0-0'); assert(!d.queue.some((q) => q.who === 'foe')); assert.equal(S(d, 'hammer').c, 0);
    const e = json(b); e.queue = [{ who: 'ally', i: 0 }]; e.round = 2; const f = Q.beatQuestTurnApply(e, perf(), 'wa:j0-0'); assert.equal(f.round, 3); assert(!f.queue.some((q) => q.who === 'foe'), '敵の番がもう無ければ、次のラウンドを休む');
  },
  '旗: 1戦に1回だけ、倒れる仲間がライフ1で耐える'() {
    const b = solid(go(solo('flag', 100))); for (const k of ['atk', 'pow', 'wise']) b.foe[k] = 1e5; b.members.forEach((m) => { m.hp = m.hpMax; }); let d = b, kept = 0; for (let r = 0; r < 6 && !d.over; r++) { const was = d.members.map((m) => m.hp); d = foe({ ...d, round: d.round }); d.members.forEach((m, i) => { if (was[i] > 1 && m.hp === 1) kept++; }); } assert.equal(kept, 1);
  },
  '扇: Lv.30 は必ず元気な仲間が狙われる。Lv.100 は全体攻撃を1体で受ける'() {
    let one = 0, all = 0; const B = ['one', 'all'].map((t) => facing((no) => solo('fan', 100, null, no), t)); for (let r = 1; r < 30; r++) { const c = json(B[r % 2]); c.round = r; S(c, 'fan').zl = 1; c.members[0].hp = 9; c.members[1].hp = 9; const L = last(foe(c)); if (L.k !== 'foe') continue; if (L.target === 'all') { all++; eq(L.vs.map((v) => v > 0), [false, false, true]); } else { one++; assert.equal(L.aim, 2); } } assert(one > 5 && all > 5, `${one}/${all}`);
  },
  '斧: 倒れても、ひびは残る。ほかの種類は、持ち主が倒れたら止まる'() {
    const dmg = (k, n, dead) => { const b = solid(go(solo(k, 100))); Object.assign(S(b, k), n); if (dead) b.members[0].hp = 0; const c = act(b, 1, 'wa:j1-0', perf(0.8, 0)); return last(c).v; }; assert(dmg('axe', { cr: 10 }, true) > dmg('axe', { cr: 0 }, true)); assert.equal(dmg('flag', { za: 5 }, true), dmg('flag', { za: 1 }, true)); assert(dmg('flag', { za: 5 }) > dmg('flag', { za: 1 }));
  },
  '同じ種類が2体: 敵に付く物のダメージと、受けるダメージの軽さは、大きい方1つだけ'() {
    for (const [k, n] of [['axe', { cr: 10 }], ['hammer', { c: 5 }], ['claw', { wd: 6 }], ['whip', { rp: 4 }]]) {
      const sps = Object.keys(Q.BEAT_QUEST_ARM_CAN).filter((sp) => Q.BEAT_QUEST_ARM_CAN[sp].includes(k)).slice(0, 2), third = ['Zan', 'Eiki', 'Undine'].find((x) => !sps.includes(x)), f3 = Q.BEAT_QUEST_ARM_CAN[third].find((x) => x !== k && !['bell', 'flute', 'fan', 'tome', 'flag', 'baton'].includes(x));
      const two = (both) => { const b = solid(go(squad(12, [...sps, third], [[k], [k], [f3]], [{ [k]: 100 }, { [k]: 100 }]))); Object.assign(S(b, k, 0), n); if (both) Object.assign(S(b, k, 1), n); return b; }; assert.equal(last(act(two(true), 2, 'wa:j2-0', perf(0.8, 0))).v, last(act(two(false), 2, 'wa:j2-0', perf(0.8, 0))).v, k); eq(last(foe(two(true))).vs[2], last(foe(two(false))).vs[2], k);
      if (k === 'claw') { const pain = (b) => { Object.assign(S(b, k, 0), { zb: 300 }); if (S(b, k, 1).wd) Object.assign(S(b, k, 1), { zb: 200 }); b.queue = [{ who: 'ally', i: 2 }]; return last(Q.beatQuestTurnApply(b, perf(0.8, 0), 'wa:j2-0')).jk.filter((x) => x.k === k).map((x) => x.v); }; eq(pain(two(true)), pain(two(false))); }
    }
  },
  'ラウンドの終わりの痛みで倒した時は、次のラウンドへ進まずに勝ちになる。港のボスの守りは飛び越えない'() {
    const b = go(solo('claw', 100)); Object.assign(S(b, 'claw'), { wd: 6, zb: 4000 }); b.foe.hp = 300; b.queue = [{ who: 'ally', i: 1 }]; b.members[1].pow = b.members[1].wise = b.members[1].atk = 1; const d = Q.beatQuestTurnApply(b, 0, Q.BEAT_QUEST_REST_ID); assert.equal(d.over, 'win'); assert.equal(d.round, b.round); assert(d.killed); assert(S(d, 'claw').pain);
  },
  '次の戦いへ残る物だけが残る。全部の数は、戦いの始めに作り直す'() {
    const want = { katana: { ki: 2 }, gauntlet: { u: 4 }, axe: { cr: 8 }, hammer: { c: 3 }, scythe: { za: 5 }, flag: { za: 4 }, tome: { za: 6 } }, got = { katana: 'ki 2', gauntlet: 'u 4', axe: 'cr 4', hammer: 'c 3', scythe: 'za 5', flag: 'za 2', tome: 'za 3' };
    for (const [k, v] of Object.entries(want)) { const s = solo(k, 100), b = go(s); Object.assign(S(b, k), v, { zw: 0.5, fin: 1 }); b.over = 'win'; b.foe.hp = 0; const { advance } = require('./beat-quest-port-run'), n = advance(s, b), [name, num] = got[k].split(' '); assert.equal(S(n, k)[name], Number(num), k); assert(!S(n, k).zw && !S(n, k).fin); }
  },
  'いつも効く分: 持っていない種類の分も能力に足す。総合力は能力の分だけ上がり、熟練の技では上がらない'() {
    const a = go(solo('katana', 1)), s = solo('katana', 1); s.jukuren.exp[key(s.party.members[0])] = { spear: 0 }; s.jukuren.exp[key(s.party.members[0])].spear = Q.beatQuestJukurenTotal(37); const b = go(s), d = (k) => b.members[0][k] - a.members[0][k]; eq([d('pow'), d('wise'), d('speed'), d('hpMax'), d('tough')], [17, 17, 6, 0, 0]); assert(Q.beatQuestForceOf(b.members[0]) > Q.beatQuestForceOf(a.members[0]));
    const t = solo('katana', 15, ['jk:katana:2', 'wa:j0-0']), u = solo('katana', 15); assert(go(t).members[0].wt['jk:katana:2']); assert.equal(Q.beatQuestForceOf(go(t).members[0]), Q.beatQuestForceOf(go(u).members[0]));
  },
  '熟練の技: 技セットに選んだ物だけ・覚えたランクだけ。持っていない種類は、Lv.30 の試練の後だけ'() {
    const sp = CAN('katana'), T = (lv, techs, won) => { const s = squad(12, [sp, 'Golem', 'Zan'], [['greatsword'], ['hammer'], ['scythe']], [{ katana: lv }], { 0: techs }); if (won !== undefined) s.jukuren.won = { [sp]: { katana: won } }; return go(s).members[0]; };
    assert(!('jk:katana:3' in T(40, ['jk:katana:3', 'wa:j0-0'], 0).wt)); const m = T(40, ['jk:katana:3', 'wa:j0-0']); assert(m.wt['jk:katana:3']); assert(m.techs.includes('jk:katana:3') || !Q.BEAT_QUEST_ARM_TRIAL[sp]); assert(!('jk:katana:4' in T(40, ['jk:katana:4', 'wa:j0-0']).wt));
    const s = squad(12, ['Mocchi', 'Golem', 'Zan'], [['sword'], ['hammer'], ['scythe']], [{ axe: 30 }], { 0: ['jk:axe:3', 'wa:j0-0'] }), b = solid(go(s)); eq(b.members[0].techs, ['jk:axe:3', 'wa:j0-0']); assert(b.jk.find((o) => o.k === 'axe' && o.i === 0).bare); const d = act(b, 0, 'jk:axe:3'); assert(last(d).v > 0); eq([S(d, 'axe').cr || 0, S(d, 'axe').zj], [0, 0.05], '技の効果だけが動く');
  },
  '技セット: 覚えた熟練の技が枠の外に並び、付ける・外すが戦いの技と同じになる。武器の技を全部外しても残る'() {
    const s = squad(12, ['Mocchi', 'Golem', 'Zan'], [['stick', 'bell'], ['hammer'], ['scythe']], [{ stick: 50, bell: 16 }]), k = key(s.party.members[0]), set = () => Q.beatQuestArmTechSet(s.party, { ...equipment(s), jukuren: s.jukuren }, 0), put = (id) => { const n = Q.beatQuestArmTechPick(set(), s.party.techs[k], id, true); assert(n && n.length, id); s.party.techs = { ...s.party.techs, [k]: n }; };
    eq(set().rest.filter((t) => t.jkt).map((t) => t.id), ['jk:stick:4', 'jk:stick:3', 'jk:stick:2', 'jk:bell:2', 'jk:stick:1', 'jk:bell:1']); const was = set().list.map((t) => t.id);
    put('jk:stick:4'); assert(set().list.some((t) => t.id === 'jk:stick:4')); assert(!set().rest.some((t) => t.id === 'jk:stick:4')); eq(go(s).members[0].techs, set().list.map((t) => t.id));
    for (const id of was) if (set().list.some((t) => t.id === id) && set().list.length > 1) put(id); eq(set().list.map((t) => t.id), ['jk:stick:4'], '熟練の技だけにできる'); assert(s.party.techs[k].every((id) => id.length <= 24), '保存の形(24字まで)'); put('jk:bell:1'); eq(go(s).members[0].techs, ['jk:stick:4', 'jk:bell:1']);
  },
  '熟練の技の動き: 体験版の39組は、同じ武器の技の同じランクの動きを借りる。自分の動きを作ったランク5は、その動き'() {
    const made = ['月割り一文字', '超ガッチョ千発', '目玉はき流星群', '終狼氷刃', '餓狼月食', 'もんた祭り大花火', 'もっさま山くずし', '瞬間移動なめ回し', '大目玉熱視線'], own = (sp, f, r) => (r === 5 && made.includes(Q.BEAT_QUEST_JUKUREN_NAMES[sp][f][4]) ? Q.BEAT_QUEST_JUKUREN_NAMES[sp][f][4] : ''); for (const n of made) assert(Object.values(Q.BEAT_QUEST_BOUT_OWN).some((v) => v[1].includes(n)), n);
    for (const sp of ['Mocchi', 'Tiger', 'Suezo']) for (const f of Q.BEAT_QUEST_ARM_CAN[sp]) for (let r = 1; r <= 5; r++) assert.equal(Q.beatQuestJukurenLike(sp, `jk:${f}:${r}`), own(sp, f, r) || Q.BEAT_QUEST_ARM_TRIAL[sp][`${f}1`][1 + Math.min(4, r)][0], `${sp} ${f} ${r}`); assert.equal(Q.beatQuestJukurenLike('Mocchi', 'wa:j0-0'), '');
  },
  'たまる物の印: 0から最大までの数だけを出し、戦いを進めても形が崩れない'() {
    const none = KINDS.filter((k) => !Q.BEAT_QUEST_JUKUREN_METER[k]); eq(none.sort(), ['baton', 'fan', 'greatsword', 'spear']);
    for (const k of KINDS) for (const lv of [1, 30, 100]) { let b = solid(go(solo(k, lv))); for (let n = 0; n < 24 && !b.over; n++) { const now = Q.beatQuestTurnNow(b); b = Q.beatQuestTurnApply(b, perf(0.9, 24, {}), now.who === 'ally' ? b.members[now.i].techs[0] : null); b.members.forEach((m) => { if (m.hp > 0) { m.hp = m.hpMax; m.guts = 99; } }); for (const x of Q.beatQuestJukurenMeters(b, 0)) assert(x.text || (Number.isInteger(x.n) && Number.isInteger(x.max) && x.n >= 0 && x.n <= x.max), `${k} ${lv} ${JSON.stringify(x)}`); for (const c of Q.beatQuestJukurenChase(b.log.at(-1))) assert(c.v > 0 && c.word !== '追い打ち', `${k} の追い打ちの名前`); } }
  },
  '試練72: 始まり・勝ち負け・終わりまで進み、経験値も熟練値も動かない。勝った時だけ、その試練を1つ書く'() {
    for (const k of KINDS) for (const lv of [30, 50, 100]) {
      const sp = CAN(k), s = squad(12, [sp, ...['Tiger', 'Suezo', 'Mocchi'].filter((x) => x !== sp).slice(0, 2)], [[k], ['sword'], ['claw']].map((f, i) => (i ? [Q.BEAT_QUEST_ARM_CAN[['Tiger', 'Suezo', 'Mocchi'].filter((x) => x !== sp)[i - 1]].find((x) => x !== k)] : f)), [{ [k]: lv }]); s.jukuren.won = lv > 30 ? { [sp]: { [k]: lv === 100 ? 50 : 30 } } : {};
      assert.equal(Q.beatQuestShirenWhy(s, sp, k), '', k); assert(Q.beatQuestShirenGoal(k, lv) > 0 && Q.beatQuestShirenRounds(k, lv) > 0); let b = Q.beatQuestShirenBattle(s, sp, k, 9), n = 0; eq(b, json(b)); assert(b.members[0].techs.length > 0 && b.members[0].techs.every((id) => b.members[0].wt[id].form === k), `${k} 使える武器`);
      while (!b.over && n++ < 300) { const now = Q.beatQuestTurnNow(b), m = now.who === 'ally' && b.members[now.i], t = m && m.techs.find((id) => Q.beatQuestTechCost(Q.beatQuestTechById(m.sp, id, m)) <= m.guts && !Q.beatQuestTechLocked(b, m, Q.beatQuestTechById(m.sp, id, m))); b = Q.beatQuestTurnApply(b, !m || t ? perf(0.95, 24, { allMarv: true }) : 0, m ? t || Q.BEAT_QUEST_REST_ID : null); } assert(b.over, `${k} ${lv}`);
      const e = Q.beatQuestRunSettle(b); assert(e.run.ended && !e.run.exp && !e.run.jk && !e.run.drop.length); const p = Q.beatQuestShirenResolve({ ...s, jukurenOk: true }, e); eq(Object.keys(p).sort(), b.over === 'win' ? ['battle', 'jukuren'] : ['battle']); if (b.over === 'win') { assert.equal(p.jukuren.won[sp][k], lv); eq(p.jukuren.exp, s.jukuren.exp); assert(!('jukuren' in Q.beatQuestShirenResolve({ ...s, jukuren: p.jukuren }, e)), '2度は書かない'); }
    }
    const s = solo('katana', 29); assert(Q.beatQuestShirenWhy(s, key(s.party.members[0]), 'katana')); assert.equal(Q.beatQuestShirenBattle(s, key(s.party.members[0]), 'katana', 1), null);
  },
};
let bad = 0; for (const [name, fn] of Object.entries(tests)) { try { fn(); console.log('OK  ' + name); } catch (e) { bad++; console.log('NG  ' + name + '\n    ' + (e.stack || String(e)).split('\n').slice(0, 7).join('\n    ').slice(0, 900)); } } console.log(bad ? `NG: ${bad}件` : `全部OK(${Object.keys(tests).length}件)`); process.exitCode = bad ? 1 : 0;
