// モンサクの引退。実際の保存処理を隔離したメモリと模擬のランキング送信口で検査する。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (part) => fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts/56-monhero-success-' + part + '.jsx'), 'utf8');
const retire = read('r3-store');
const store = read('store');
const book = require('../../monster-hero/data/monhero-success-record');
const cut = (s, a, b) => {
  const start = s.indexOf(a), end = s.indexOf(b, start + 1);
  assert.ok(start >= 0 && end > start, '切り出せません ' + a);
  return s.slice(start, end);
};
const code = cut(retire, '// ---- 保存(足すだけ) ----', '// ゲームオーバー: 保存枠には入れない')
  + cut(retire, 'const msxR3RankRow =', '// ---- 称号・アシスト能力')
  + cut(retire, '// 育成の記録帳に1件', '// ---- 台詞')
  + cut(store, 'const msxIsObj =', '// 途中の育成。core')
  + cut(store, 'const MSX_ITEM_IDS =', '// 技表の第2版');

const META = 'mh_monsuc_meta_v1', BOX = 'mh_monsuc_box_v1', B4 = 'mh_monsuc_record_beta4_v2', B4OLD = 'mh_monsuc_record_beta4_v1'; // v1 と meta.beta4 は、取り下げた版10の控え
function makeStore() {
  const db = {}, fail = new Set(), calls = [], window = {};
  const MSX_KEYS = { meta: META, box: BOX };
  const MSX_BOX_CAP0 = 100, MSX_BOX_CAP_MAX = 100;
  const storeGet = async (key, fallback) => structuredClone(db[key] ?? fallback);
  const storeSet = async (key, data) => {
    if (fail.has(key)) return false;
    db[key] = structuredClone(data);
    return true;
  };
  const msxR3T = () => ({ record: book });
  const msxR3Grade = (p) => ({ label: 'C' });
  const monsucRankSubmit = ({ run, runId }) => calls.push([runId, run.rankBeta]);
  // eslint-disable-next-line no-eval
  const api = eval(code + '; ({ msxR3Retire, msxR3ReadBook, msxNormMeta })');
  const finish = (id, rankBeta, power, extra = {}) => {
    const s = { species: 'Mocchi', stats: { life: 1 }, techs: [], titles: ['test'], aid: 'mua', rankBeta, wonNow: ['cup' + rankBeta], over: 'done', ...extra };
    return api.msxR3Retire({ id, nick: id, s }, s, { power, rank: 'C', sum: 2000 }, [], false);
  };
  return { db, fail, calls, finish, ...api };
}

async function check() {
  {
    const rows = [], window = { MONSUC_RANK_SEND: row => rows.push(row) };
    const msxR3Grade = () => ({ label: 'C' });
    // eslint-disable-next-line no-eval
    const send = eval(code + '; msxR3RankSend');
    for (const s of [{ rankBeta: 4, v: 4 }, { rankInvalid: 1, v: 3 }, { v: 3 }, {}]) await send({ id: 'old' }, s, {}, false);
    assert.deepEqual(rows.map(row => row.engine_version), [3, 1]); // 旧式の送信口に版の異なる記録を渡さない
  }
  const { db, calls, finish, msxR3ReadBook, msxNormMeta } = makeStore();
  const older = { id: 'older', rank: 'C', power: 6500, species: 'Mocchi' };
  db[META] = { retired: 200, best: { Mocchi: older }, best3: [older], wonCups: ['old'], extra: 1 };
  db[book.KEY] = book.parse({ total: 250, list: Array.from({ length: 200 }, (_, i) => ({ ...older, id: 'old-' + i })) });
  const original = structuredClone(db);
  const res = await finish('new', 4, 6000);
  assert.equal(res.best3.place, 0);
  assert.deepEqual(res.best3.prev, []);
  assert.equal(db[META].beta4v11.best.Mocchi.power, 6000);
  assert.equal(db[B4].list[0].best, true);
  assert.equal(db[BOX].mons[0].rankBeta, 4);
  assert.deepEqual(db[book.KEY], original[book.KEY]); // 旧版の200件目もそのまま
  assert.deepEqual(db[META].best, original[META].best);
  assert.deepEqual(db[META].best3, original[META].best3);
  assert.equal(db[META].extra, 1);
  const newMeta = structuredClone(db[META].beta4v11);
  const newBook = structuredClone(db[B4]);
  db[META] = msxNormMeta(db[META]); // 編成変更などの読み直し
  for (const v of [undefined, 1, 2, 3]) await finish('old' + v, v, v === 3 ? 6900 : 6100);
  assert.deepEqual(db[META].beta4v11, newMeta);
  assert.deepEqual(db[B4], newBook);
  assert.equal(db[META].best.Mocchi.id, 'old3');
  assert.equal(db[book.KEY].total, 254);
  assert.equal(db[book.KEY].list.length, 200);
  assert.ok(db[BOX].mons.slice(1).every(m => m.rankBeta === undefined));
  for (const p of [6200, 6700, 6400, 6300]) await finish('b4-' + p, 4, p);
  assert.equal(db[META].retired, 209);
  assert.equal(db[BOX].mons.length, 9);
  assert.equal(calls.length, 9);
  assert.ok(['old', 'cup3', 'cup4'].every(k => db[META].wonCups.includes(k)));
  const beforeView = structuredClone(db);
  const old = await msxR3ReadBook(false), next = await msxR3ReadBook(true);
  assert.deepEqual(old.best3.map(e => e.power), [6900, 6500, 6100]);
  assert.deepEqual(next.best3.map(e => e.power), [6700, 6400, 6300]);
  assert.deepEqual(next.list.map(e => e.best), [false, false, true, true, true]);
  assert.equal(next.total, 5);
  assert.deepEqual(db, beforeView);
  for (const key of [META, BOX, B4]) {
    const t = makeStore();
    t.db[META] = { beta4v11: { best: null, best3: '壊れた記録', extra: true } };
    t.fail.add(key);
    assert.equal((await t.finish('retry', 4, 6000)).ok, false);
    assert.equal(t.calls.length, 0);
    t.fail.clear();
    assert.equal((await t.finish('retry', 4, 6000)).ok, true);
    assert.equal((await t.finish('retry', 4, 6000)).already, true);
    assert.equal(t.db[META].retired, 1);
    assert.equal(t.db[META].beta4v11.best3.length, 1);
    assert.equal(t.db[META].beta4v11.extra, true);
    assert.equal(t.db[BOX].mons.length, 1);
    assert.equal(t.db[B4].total, 1);
    assert.equal(t.db[book.KEY], undefined);
    assert.deepEqual(t.calls, [['retry', 4]]);
  }
  // 取り下げた最初のβ4(版10。読み直したあとは rankInvalid)は、どの版の自己ベストも変えない。引退と記録帳は残る
  for (const [n, extra] of [['v10', { v: 10 }], ['inv', { v: 11, rankInvalid: 1 }]]) {
    const t = makeStore();
    t.db[META] = { best: { Mocchi: older }, best3: [older], beta4: { best: {}, best3: [], keep: 1 }, beta4v11: { best: {}, best3: [], keep: 2 } };
    const before = structuredClone(t.db[META]);
    const r = await t.finish(n, 4, 9000, extra);
    assert.equal(r.ok, true); assert.equal(r.best3, null);
    for (const k of ['best', 'best3', 'beta4', 'beta4v11']) assert.deepEqual(t.db[META][k], before[k]);
    assert.equal(t.db[META].retired, 1); assert.equal(t.db[BOX].mons.length, 1); assert.equal(t.db[B4OLD].total, 1); assert.equal(t.db[B4], undefined); // 控えの方へ
  }
  // 前から版10の記録がある端末(2026-12-21 に約95分だけ出た時の形): 新しいβ4のベスト3・種別最高・記録帳に出さず、更新も止めず、控えは1つも変えない
  {
    const t = makeStore(); const v10 = { id: 'v10-old', rank: 'S', power: 99999, species: 'Mocchi' };
    t.db[META] = { best: {}, best3: [], beta4: { best: { Mocchi: v10 }, best3: [v10] } };
    t.db[B4OLD] = book.parse({ total: 1, list: [v10] }); const kept = structuredClone([t.db[META].beta4, t.db[B4OLD]]);
    const empty = await t.msxR3ReadBook(true); assert.equal(empty.total, 0); assert.deepEqual(empty.best3, []); assert.equal(empty.list.length, 0);
    const r = await t.finish('new11', 4, 6000, { v: 11 }); assert.equal(r.best3.place, 0); assert.deepEqual(r.best3.prev, []);
    const now = await t.msxR3ReadBook(true); assert.equal(now.total, 1); assert.deepEqual(now.best3.map(e => e.id), ['new11']); assert.equal(now.list[0].best, true);
    assert.equal(t.db[META].beta4v11.best.Mocchi.id, 'new11'); assert.deepEqual([t.db[META].beta4, t.db[B4OLD]], kept);
  }
  console.log('OK モンサクβ4の記録帳・ベスト3・種別最高、旧200件との分離、共通の解放、保存失敗時の再試行');
}
check().catch(e => { console.error(e); process.exitCode = 1; });
