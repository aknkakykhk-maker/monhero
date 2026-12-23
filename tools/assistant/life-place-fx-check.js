#!/usr/bin/env node
// 神殿・マーケットへ行く多さと、中庭・図書室の効き目(2026-12-22 社長・総点検665・667)を画面なしで確かめる。
//   ① お参り・買い物: 1人1日0.25〜0.6回・深夜は行かない・予定表には出ない・場所と言葉の表にある
//   ② 中庭: その助手のマスモン全員のストレス −5・0より下がらない / 図書室: 1体のいちばん低い技の熟練 +1・100で止まる
//   ③ 助手1人1日2回まで・同じ回で二重に効かない・朝4時で戻る ④ 保存は新しいキーだけ・壊れた値は空 ⑤ 印が偽なら何もしない
'use strict';
const fs = require('fs'); const path = require('path'); const vm = require('vm'); const babel = require('@babel/core');
const root = path.resolve(__dirname, '..', '..'); const read = (p) => fs.readFileSync(path.join(root, p), 'utf8'); const P = 'monster-hero/src/parts/';
let ng = 0; const check = (label, ok, info = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${label}${info ? ` — ${info}` : ''}`); if (!ok) ng++; };
const IDS = ['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin'];
const jsx = (s) => babel.transformSync(s, { presets: [require.resolve('@babel/preset-react')], babelrc: false, configFile: false }).code;

// ① 行く多さ
{
  const ctx = vm.createContext({ console, setTimeout: () => 0, React: {}, RELEASE_FLAGS: {}, storeGet: async (k, d) => d, storeSet() {} });
  for (const f of [P + '56-assistant-life.jsx', P + '56-assistant-life-plan.jsx']) vm.runInContext(jsx(read(f)), ctx);
  const G = (e) => vm.runInContext(e, ctx); const decide = G('assistantLifeDecide');
  const days = 250, n = { temple: 0, market: 0 }; let late = 0;
  for (let d = 0; d < days; d++) { let prev = null;
    for (let j = 0; j < 12; j++) { const L = decide({ abs: 240000 + d * 12 + j, members: IDS, prev, salt: `t${d % 25}` }); prev = L;
      for (const w of [...L.groups.flatMap(g => g.ids.map(() => g)), ...Object.values(L.solo)]) if (w.place in n) { n[w.place]++; if (L.slot === 'late') late++; } } }
  const rate = Object.fromEntries(Object.entries(n).map(([k, v]) => [k, v / days / IDS.length]));
  check('① 1人1日の回数は 0.25〜0.6 回(社長「ふつう」=0.4回ほど)', Object.values(rate).every(r => r >= 0.25 && r <= 0.6), JSON.stringify(rate));
  check('① 深夜はほとんど行かない(全体の1%まで)', late <= (n.temple + n.market) * 0.01, String(late));
  check('① 予定表では選べない(たまたま会える得)', !G('ASSISTANT_LIFE_PLAN_PLACES').includes('temple') && !G('ASSISTANT_LIFE_PLAN_PLACES').includes('market'));
  check('① 場所の言葉がある', G('ASSISTANT_LIFE_PLACES').temple === '神殿' && G('ASSISTANT_LIFE_PLACES').market === 'マーケット');
}

const cut = (f, mark) => { const s = read(P + f); const i = mark ? s.indexOf(mark) : s.length; if (i < 0) throw new Error(`${f}: ${mark}`); return s.slice(0, i); };
const lifeSlots = read(P + '56-assistant-life.jsx').match(/^const ASSISTANT_LIFE_SLOTS = [\s\S]*?^\]\);/m)[0];
const rngLine = read(P + '56-assistant-life-masmon.jsx').match(/^const assistantMasmonRng = .*$/m)[0];
const ROWS = [{ slot: 1, monster: 'Golem', nick: 'ごろべえ', lv: 25, grow: '攻撃型' }, { slot: 2, monster: 'Pixie', nick: 'ぴく', lv: 12, grow: '攻撃型' }];
const make = ({ on = true, saved = {} } = {}) => {
  const diary = []; const writes = [];
  const ctx = { console, Promise, setTimeout: () => 0, RELEASE_FLAGS: { assistantMasmonGrow: true, assistantMasmonTrain: true, assistantMasmonCheer: true },
    ASSISTANT_MASMON_STORE: { loaded: true, load: async () => {}, state: { seed: 's' } }, assistantMasmonRowsOf: (st, id) => (id === 'kiki' ? ROWS : []), ALL_PLAYER_MONSTERS: { Golem: {}, Pixie: {} },
    assistantLifeBodyOn: () => on, assistantLifeName: (id) => id, assistantLifeDiaryAdd: (t) => { diary.push(t); }, assistantLifeDayKey: (now) => new Date(now + 5 * 3600000).toISOString().slice(0, 10),
    storeSet: (k, v) => { writes.push(k); saved[k] = JSON.parse(JSON.stringify(v)); }, storeGet: async (k, d) => (k in saved ? saved[k] : d) };
  vm.createContext(ctx);
  vm.runInContext([rngLine, "const assistantMasmonGrowKind = (g) => String(g || '').split('(')[0];", read('monster-hero/data/assistant-masmon-techs.js'), lifeSlots, cut('56-assistant-life-masmon-grow.jsx', '// ---------- 画面'),
    cut('56-assistant-life-masmon-train.jsx', '// ---------- 画面'), cut('56-assistant-life-masmon-cheer.jsx', '// ---------- 👀 修行を見る'), cut('56-assistant-life-masmon-place.jsx'),
    'this.T = { AMG_STORE, AMGT_STORE, ASSISTANT_LIFE_PLACE_FX_STORE, normalizeAssistantLifePlaceFx, assistantLifePlaceFxOnSlot, amgCatchUp, amgSlotOf, normalizeAssistantMasmonGrow };'].join('\n'), ctx);
  return { ctx, T: ctx.T, saved, diary, writes };
};
const NOW = Date.UTC(2026, 11, 22, 3, 30); // 12:30 JST
const go = (T, place, abs, now = NOW, ids = ['kiki']) => T.assistantLifePlaceFxOnSlot({ abs, groups: ids.length > 1 ? [{ ids, place }] : [], solo: ids.length === 1 ? { [ids[0]]: { place } } : {} }, { abs }, now);
(async () => {
  const seedGrow = async (T, str) => { await T.AMG_STORE.load(); const st = T.amgCatchUp(T.normalizeAssistantMasmonGrow(null), 'kiki', ROWS, 's', T.amgSlotOf(NOW)); for (const [i, e] of Object.values(st.mons.kiki).entries()) e.str = str[i]; T.AMG_STORE.set(st); };
  const strOf = (T) => Object.values(T.AMG_STORE.state.mons.kiki).map(e => e.str).join(',');
  {
    const { T, saved, diary, writes } = make(); await seedGrow(T, [40, 3]); const before = JSON.parse(JSON.stringify(T.AMG_STORE.state));
    await go(T, 'garden', 100); check('② 中庭: 全員のストレス −5・0より下がらない', strOf(T) === '35,0', strOf(T));
    for (const e of Object.values(before.mons.kiki)) e.str = 0; const after = JSON.parse(JSON.stringify(T.AMG_STORE.state)); for (const e of Object.values(after.mons.kiki)) e.str = 0;
    check('② 中庭: ストレスのほかは変わらない', JSON.stringify(before) === JSON.stringify(after));
    await go(T, 'garden', 100); check('③ 同じ回で二重に効かない', strOf(T) === '35,0', strOf(T));
    await go(T, 'garden', 101); await go(T, 'garden', 102); check('③ 1日2回まで', strOf(T) === '30,0', strOf(T));
    await go(T, 'garden', 110, NOW + 86400000); check('③ 次の日はまた効く', strOf(T) === '25,0', strOf(T));
    check('② 今日あったことに残る', diary.length === 3 && /中庭で.*ストレス −5/.test(diary[0]), diary[0]);
    // 除く2つは、育成を読み込んだ時に1度だけ書く移行の印(場所の効き目とは別・SAVE_DATA.md)
    check('④ 保存は新しいキーと、いまある育成のキーだけ', [...new Set(writes)].filter(k => !['mh_assistant_masmon_tech2_migrated_v1', 'mh_assistant_masmon_learn_fill_v1'].includes(k)).sort().join() === 'mh_assistant_life_place_fx_v1,mh_assistant_masmon_grow_v1', [...new Set(writes)].join());
    const again = make({ saved }); await seedGrow(again.T, [40, 40]); await go(again.T, 'garden', 110, NOW + 86400000); check('③ 開き直しても同じ回は二重に効かない', strOf(again.T) === '40,40', strOf(again.T));
  }
  {
    const { T, diary } = make(); await seedGrow(T, [0, 0]); await go(T, 'library', 200);
    const me = T.AMGT_STORE.state.mons.kiki; const keys = Object.keys(me); const m1 = { ...me['1:Golem'].m }; const learn = me['1:Golem'].learn;
    await go(T, 'library', 201); const m2 = T.AMGT_STORE.state.mons.kiki['1:Golem'].m; const diff = learn.filter(id => m1[id] !== m2[id]);
    check('② 図書室: 1体の、いちばん低い技が +1', keys.length === 1 && diff.length === 1 && m2[diff[0]] - (m1[diff[0]] || 0) === 1 && learn.every(id => (m1[id] || 0) >= (m1[diff[0]] || 0)), diff.join());
    await go(T, 'library', 202); check('③ 図書室も1日2回まで', JSON.stringify(T.AMGT_STORE.state.mons.kiki['1:Golem'].m) === JSON.stringify(m2) && diary.length === 2, diary.join(' / '));
    for (const id of learn) m2[id] = 100; await go(T, 'library', 220, NOW + 86400000);
    check('② 熟練は100で止まる', learn.every(id => T.AMGT_STORE.state.mons.kiki['1:Golem'].m[id] === 100) && diary.length === 2);
  }
  { // ⑦ 育成の値がまだ無いマスモン(ミハリ2の指摘): 先に値を作ってから効かせる。作れなければ修行の入れ物も回の印も作らない
    const full = make(); await seedGrow(full.T, [0, 0]); await go(full.T, 'library', 400); const want = JSON.stringify(full.T.AMGT_STORE.state.mons.kiki['1:Golem'].m);
    const late = make(); await go(late.T, 'library', 400); const got = late.T.AMGT_STORE.state.mons.kiki;
    check('⑦ 値が無いときは先に作り、熟練は Lv どおりの初めの値から', !!got && JSON.stringify(got['1:Golem'].m) === want, `${got && JSON.stringify(got['1:Golem'].m)} / ${want}`);
    for (const place of ['library', 'garden']) { const no = make(); no.ctx.ASSISTANT_MASMON_STORE.state.seed = ''; await go(no.T, place, 400);
      check(`⑦ 値を作れないときは何も書かない・回も数えない(${place})`, !no.T.AMGT_STORE.state.mons.kiki && !no.saved.mh_assistant_life_place_fx_v1); }
    const has = make(); await seedGrow(has.T, [40, 40]); let ticks = 0; has.ctx.__tick = () => { ticks++; }; vm.runInContext('const __t = amgCatchUp; AMG_STORE.set = ((f) => function (n) { __tick(); return f.call(this, n); })(AMG_STORE.set);', has.ctx); await go(has.T, 'garden', 401);
    check('⑦ 値があるときは、ストレスを書く1回だけ(育成を余分に進めない)', ticks === 1, String(ticks));
    const both = make(); await seedGrow(both.T, [40, 40]); await Promise.all([go(both.T, 'garden', 402), go(both.T, 'garden', 402)]); check('⑦ 同時に2回呼ばれても1回だけ', strOf(both.T) === '35,35', strOf(both.T)); }
  {
    const { T, writes } = make({ on: false }); await seedGrow(T, [40, 40]); await go(T, 'garden', 300); check('⑤ 印が偽なら何もしない', strOf(T) === '40,40' && !writes.length);
    const o = make(); await seedGrow(o.T, [40, 40]); await go(o.T, 'cafe', 300); check('② ほかの場所では何も起きない', strOf(o.T) === '40,40' && !o.writes.length);
    const N = o.T.normalizeAssistantLifePlaceFx; check('④ 無い・壊れた保存は空', [null, 1, 'x', [], { s: 5 }, { day: 3, s: { 'BAD!': {}, kiki: 'x' } }].every(v => JSON.stringify(N(v).s) === '{}'));
  }
  // ⑥ 仲良し度の札は1枚だけ: 道具・家具はこの口が出す・ほか(神殿・応援)は 60-app が出すので重ねない(+30 が「+60」と出ていた)
  { const src = read(P + '56-assistant-life-gifts.jsx'); const i = src.indexOf('const assistantLifeAddBondWithFx = '); const code = src.slice(i, src.indexOf('\n};', i) + 3);
    const run = (act) => { let p = 0, fx = 0; const f = Function('assistantPeerPlayerBondAdder', 'assistantLifeBondPointsOf', 'growthFxAssistantBond', `${code}\nreturn assistantLifeAddBondWithFx;`)((w, k, n) => { p += n; }, () => p, () => { fx++; }); f('mua', act, 30); return `${p}/${fx}`; };
    check('⑥ 点は1度だけ入り、札は道具・家具のときだけここで出す', run('lifeGift') === '30/1' && run('lifeFurn') === '30/1' && run('lifeTemple') === '30/0' && run('lifeCheer') === '30/0'); }
  console.log(ng ? `\nNG ${ng}件` : '\nすべて OK'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
