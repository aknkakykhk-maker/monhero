#!/usr/bin/env node
// 技を1つも覚えていない助手のマスモンに、初めから覚えている技だけを1回足す直し(56-assistant-life-masmon-train.jsx の amgtFillOnce)を、画面なしで確かめる(2026-12-23)。
//   node tools/assistant/assistant-masmon-learn-fill-check.js
//   ① 空の記録にだけ足す・ほかは1字も変えない ② 元の記録を写しに残す ③ 1回だけ ④ 技の表が無い・書けないときは何も変えず、印も付けない
//   ⑤ 冬眠中の写しも同じ ⑥ 全部の種類で、初めから覚えている技がある ⑦ 読み込んだあとの形でも、足した技が残る
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, 'monster-hero', p), 'utf8');
const all = read('src/parts/56-assistant-life-masmon-train.jsx');
const body = all.slice(0, all.indexOf('// ---------- 画面'));
const plan = read('src/parts/56-assistant-life-masmon-plan.jsx');
const sleep = read('src/parts/56-assistant-life-masmon-sleep.jsx');
const makeStore = plan.match(/^const amgpMakeStore = [\s\S]*?^  \} \}\);$/m)[0];
const sleepHead = sleep.slice(sleep.indexOf('const ASSISTANT_MASMON_SLEEP_KEY'), sleep.indexOf('const amgsCapOf'));
const techs = read('data/assistant-masmon-techs.js');
const TRAIN = 'mh_assistant_masmon_train_v1', SLEEP = 'mh_assistant_masmon_sleep_v1', FLAG = 'mh_assistant_masmon_learn_fill_v1', PRE = TRAIN + '_pre_learn_fill', SPRE = SLEEP + '_pre_learn_fill';
let ng = 0;
const check = (label, ok, info = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${label}${info && !ok ? ` — ${info}` : ''}`); if (!ok) ng++; };
const copy = (v) => JSON.parse(JSON.stringify(v));

// store … 端末の保存(文字列で持つ)。denied … 書けないキー
const boot = async (store, { table = true, on = true, denied = [] } = {}) => {
  const writes = [];
  const ctx = { console, Promise, setTimeout: () => 0, RELEASE_FLAGS: { assistantMasmonTrain: on, assistantMasmonSleep: true }, amgpOn: () => true, ALL_PLAYER_MONSTERS: { Golem: {}, Pixie: {}, Oboro: {} },
    storeGet: async (k, d) => (k in store ? JSON.parse(store[k]) : d),
    storeSet: async (k, v) => { if (denied.includes(k)) return false; writes.push(k); store[k] = JSON.stringify(v); return true; } };
  vm.createContext(ctx);
  vm.runInContext(`${table ? techs : ''}\n${body}\n${makeStore}\n${sleepHead}\nthis.T = { TECHS: typeof ASSISTANT_MASMON_TECHS === 'undefined' ? null : ASSISTANT_MASMON_TECHS, AMGT_STORE, AMGS_STORE, amgtTechsOf };`, ctx);
  // 起動と同じに、2つを同時に読み始める(冬眠を先に)
  await Promise.all([ctx.T.AMGS_STORE.load(), ctx.T.AMGT_STORE.load()]);
  return { T: ctx.T, writes };
};
const entry = (over) => ({ m: { guard: 7, dist: 6, swap: 9 }, learn: [], day: { d: 20800, n: 2 }, log: [{ s: 62400, k: 'eva', g: { dist: 1 } }], src: 'init_v1', ...over });
const starts = (T, mo) => T.amgtTechsOf(mo).filter((t) => t.learn && t.learn.start).map((t) => t.id);

(async () => {
  const { T: T0 } = await boot({ [FLAG]: 'true' });
  const empty = Object.keys(T0.TECHS.species).filter((mo) => !starts(T0, mo).length);
  check('⑥ どの種類にも、初めから覚えている技がある', Object.keys(T0.TECHS.species).length > 20 && !empty.length, empty.join(' '));
  const own = starts(T0, 'Pixie')[0], golem = starts(T0, 'Golem');

  const train = { v: 1, mons: {
    mua: { '1:Golem': entry(), '2:Pixie': entry({ m: { guard: 7, dist: 6, swap: 9, [own]: 40 }, learn: [own] }) },
    kiki: { '1:Golem': entry({ m: { guard: 7, dist: 6, swap: 9, [golem[0]]: 33 } }), '1:NoSuchMon': entry(), '2:Pixie': entry({ learn: 'こわれた' }), '3:Pixie': entry({ learn: ['知らない技'] }), '4:Pixie': entry({ m: null }), '5:Pixie': null, 'へんな鍵': entry() },
  }, br: { mua: { ab: { know: 31 }, xp: {}, src: 'init_v1' } }, ask: {}, ev: { mua: [{ s: 1, t: 'learn', x: 'x' }] }, at: { mua: [62400] }, ほかの項目: 5 };
  const row = (monster) => ({ monster, nick: 'x', lv: 5 });
  const beds = { v: 1, beds: [{ id: 'b1', aid: 'mua', slot: 2, src: 'sleep', row: row('Oboro'), g: null, t: entry(), c: null }, { id: 'b2', aid: 'mua', slot: 3, row: row('Pixie'), t: entry({ learn: [own] }) }, { id: 'b3', aid: 'mua', slot: 3, row: row('Pixie'), t: null }, 'こわれた'], seen: {}, seq: 3 };

  const store = { [TRAIN]: JSON.stringify(train), [SLEEP]: JSON.stringify(beds), mh_other: '1', mh_assistant_masmon_tech2_migrated_v1: 'true' };
  const one = await boot(store);
  const want = copy(train);
  want.mons.mua['1:Golem'].learn = golem; for (const id of golem) want.mons.mua['1:Golem'].m[id] = 6;
  want.mons.kiki['1:Golem'].learn = golem; want.mons.kiki['1:Golem'].m[golem[1]] = 6; // もう熟練がある技の値は変えない
  const wantBeds = copy(beds); const ob = starts(T0, 'Oboro'); wantBeds.beds[0].t.learn = ob; for (const id of ob) wantBeds.beds[0].t.m[id] = 6;
  const same = (a, b) => { try { require('assert').deepStrictEqual(JSON.parse(a), copy(b)); return true; } catch (e) { return false; } };
  check('① 空の記録にだけ、初めから覚えている技が入る。ほかは変わらない', same(store[TRAIN], want), store[TRAIN]);
  check('⑤ 冬眠中の写しも、空の物にだけ入る', same(store[SLEEP], wantBeds), store[SLEEP]);
  check('② 元の記録が写しに残る', store[PRE] === JSON.stringify(train) && store[SPRE] === JSON.stringify(beds));
  check('③ 印が付き、ほかのキーは書かない', store[FLAG] === 'true' && store.mh_other === '1' && [...new Set(one.writes)].sort().join() === [TRAIN, SLEEP, PRE, SPRE, FLAG].sort().join(), one.writes.join(' '));
  check('③ 印は最後に付く', one.writes[one.writes.length - 1] === FLAG, one.writes.join(' '));
  check('⑦ 読み込んだあとの形にも、足した技が入っている(修行・冬眠)', one.T.AMGT_STORE.state.mons.mua['1:Golem'].learn.join() === golem.join() && one.T.AMGS_STORE.state.beds.find((b) => b.id === 'b1').t.learn.join() === ob.join());

  const before = JSON.stringify(store); const two = await boot(store);
  check('③ もう1度開いても、何も書かない', JSON.stringify(store) === before && !two.writes.length, two.writes.join(' '));
  store[TRAIN] = JSON.stringify(train); const marked = await boot(store);
  check('③ 印があれば、空の記録があっても動かない', store[TRAIN] === JSON.stringify(train) && !marked.writes.length);

  const fresh = () => ({ [TRAIN]: JSON.stringify(train), [SLEEP]: JSON.stringify(beds), mh_assistant_masmon_tech2_migrated_v1: 'true' });
  const noTable = fresh(); await boot(noTable, { table: false });
  check('④ 技の表が無いときは、何も変えず印も付けない', JSON.stringify(noTable) === JSON.stringify(fresh()));
  await boot(noTable);
  check('④ 次に表がある状態で開けば、そこで入る', same(noTable[TRAIN], want) && noTable[FLAG] === 'true');
  const off = fresh(); await boot(off, { on: false });
  check('④ 修行の公開の印が切なら動かない', JSON.stringify(off) === JSON.stringify(fresh()));
  for (const [key, label] of [[PRE, '写し'], [TRAIN, '修行の記録']]) {
    const s = fresh(); await boot(s, { denied: [key] });
    check(`④ ${label}を書けないときは、元の記録のまま・印も付けない`, s[TRAIN] === JSON.stringify(train) && !(FLAG in s));
  }
  const half = fresh(); await boot(half, { denied: [SLEEP] });
  check('④ 冬眠だけ書けないときは印を付けず、次に開いたとき続きをやる', !(FLAG in half) && half[SLEEP] === JSON.stringify(beds));
  await boot(half);
  check('④ 続きでそろう(修行に二重に足さない・写しは最初の物のまま)', same(half[TRAIN], want) && same(half[SLEEP], wantBeds) && half[PRE] === JSON.stringify(train) && half[FLAG] === 'true');
  const none = {}; const n = await boot(none);
  check('③ 記録が無い人には、印のほかに何も作らない', Object.keys(none).filter((k) => !/tech2/.test(k)).join() === FLAG, Object.keys(none).join(' ') + n.writes.join(' '));
  console.log(ng ? `\n${ng} 件 NG` : '\nすべてOK');
  process.exit(ng ? 1 : 0);
})();
