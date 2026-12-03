#!/usr/bin/env node
// おまかせ育成の回数・券の保存(56-monsuc-omakase.jsx)の検査。保存は手元の入れ物で真似る(ブラウザを開かない)。
//   ① 使うと無料が先・なければ券。使った印 pending が残る
//   ② 育てている途中で閉じた(結果の保存が無い)1回は、次に開いたとき1回だけ戻る。もう一度開いても二重に戻らない(ミハリ #8623)
//   ③ 結果が保存済み・終わった育成にある・同じ画面でいま育てている間は戻さない(閉じてすぐ開き直したら戻る)
//   ④ 始められなかったときの戻し(msxOmaUndo)は、済んだあとや戻したあとには効かない
//   ⑤ 券は 5000ビートPで、ビートPと券を一緒に保存する
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const PARTS = path.join(__dirname, '..', '..', 'monster-hero', 'src', 'parts');
const ai = fs.readFileSync(path.join(PARTS, '56-monsuc-omakase-ai.jsx'), 'utf8');
const ui = fs.readFileSync(path.join(PARTS, '56-monsuc-omakase.jsx'), 'utf8');
const plain = ui.slice(0, ui.indexOf('const MSX_OMA_CSS')); // 画面より前は JSX の無い計算と保存だけ

let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

const make = (shared) => {
  const store = shared || {}; let now = Date.UTC(2026, 11, 3, 3, 0, 0);
  const RealDate = Date;
  class FakeDate extends RealDate { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } }
  const ctx = vm.createContext({
    JSON, Math, Object, Array, Number, String, Boolean, Set, Promise, Date: FakeDate,
    storeGet: async (k, d) => (k in store ? JSON.parse(JSON.stringify(store[k])) : d),
    storeSet: async (k, v) => { store[k] = JSON.parse(JSON.stringify(v)); return true; },
    jstDayKey4: () => new RealDate(now + 5 * 3600000).toISOString().slice(0, 10),
    MSX_KEYS: { run: 'mh_monsuc_run_v1' }, msxRunGoneList: async () => (store.mh_monsuc_run_gone_v1 || []),
    RHYTHM_EVENT_POINTS_KEY: 'mh_rhythm_event_points_v1', loadRhythmEventPoints: async () => store.mh_rhythm_event_points_v1 || 0,
    saveStoredValuesOrRollback: async (rows) => { rows.forEach((r) => { store[r.key] = JSON.parse(JSON.stringify(r.next)); }); return true; },
    monsucShopOpen: () => true,
  });
  vm.runInContext(`${ai}\n${plain}\nglobalThis.__o = { msxOmaUse, msxOmaSettle, msxOmaDone, msxOmaUndo, msxOmaRead, msxOmaLeft, msxOmaTicketBuy, MSX_OMA_TICKET_OFFER, MSX_OMA_KEY };`, ctx);
  return { o: ctx.__o, store, tick: (ms) => { now += ms; } };
};
make.reopen = (store) => make(store); // 同じ保存のまま、画面だけ開き直す

(async () => {
  // ①②
  {
    const { o, store, tick } = make();
    const u = await o.msxOmaUse({ policy: 'atk', plan: {} }, 'r1');
    let s = await o.msxOmaRead();
    check('使うと無料の1回が減り、使った印が残る', u.ok && u.via === 'free' && s.used === 1 && s.pending && s.pending.runId === 'r1');
    s = await o.msxOmaSettle();
    check('同じ画面でいま育てている1回は戻さない', s.used === 1 && !!s.pending);
    const { o: re } = make.reopen(store); // 閉じてすぐ(30秒以内)開き直した画面
    s = await re.msxOmaSettle();
    check('閉じてすぐ開き直しても、結果が保存されていない1回は戻る', s.used === 0 && !s.pending, JSON.stringify({ used: s.used, pending: s.pending }));
    s = await o.msxOmaSettle();
    check('もう一度開いても二重に戻らない', s.used === 0 && !s.pending);
    check('戻ったので今日の無料がまた使える', o.msxOmaLeft(s).free === 1);
    // 券で使って閉じた
    store[o.MSX_OMA_KEY] = { ...store[o.MSX_OMA_KEY], used: 1, tickets: 2 };
    const u2 = await o.msxOmaUse(null, 'r2');
    check('無料を使ったあとは券を使う', u2.ok && u2.via === 'ticket' && (await o.msxOmaRead()).tickets === 1);
    s = await make.reopen(store).o.msxOmaSettle();
    check('券で使って閉じた1回は、券が戻る', s.tickets === 2 && s.used === 1 && !s.pending);
  }
  // ③
  {
    const { o, store, tick } = make();
    await o.msxOmaUse(null, 'r3'); store.mh_monsuc_run_v1 = { id: 'r3' };
    let s = await make.reopen(store).o.msxOmaSettle();
    check('結果が保存済みなら戻さない(印だけ消す)', s.used === 1 && !s.pending);
    await o.msxOmaUse(null, 'r4'); delete store.mh_monsuc_run_v1; store.mh_monsuc_run_gone_v1 = ['r4'];
    s = await make.reopen(store).o.msxOmaSettle();
    check('引退などで終わった育成なら戻さない', !s.pending && s.tickets === 0 && s.used === 1);
    const u = await o.msxOmaUse(null, 'r5');
    check('無料も券も無ければ使えない', !u.ok && u.reason === 'none');
  }
  // ④
  {
    const { o } = make();
    const u = await o.msxOmaUse(null, 'r6'); await o.msxOmaDone('r6'); await o.msxOmaUndo(u);
    let s = await o.msxOmaRead();
    check('済んだあとの msxOmaUndo では戻らない', s.used === 1 && !s.pending);
    const { o: o2 } = make();
    const u2 = await o2.msxOmaUse(null, 'r7'); await o2.msxOmaUndo(u2); await o2.msxOmaUndo(u2);
    s = await o2.msxOmaRead();
    check('始められなかったときは1回だけ戻る(2回呼んでも1回)', s.used === 0 && !s.pending);
  }
  // ⑤
  {
    const { o, store } = make();
    check('券の値段は 5000ビートP', o.MSX_OMA_TICKET_OFFER.cost === 5000);
    store.mh_rhythm_event_points_v1 = 12000;
    const r = await o.msxOmaTicketBuy(2);
    check('2枚で 10000ビートP 減り、券が2枚増える', r.ok && store.mh_rhythm_event_points_v1 === 2000 && store[o.MSX_OMA_KEY].tickets === 2, JSON.stringify(r));
    const r2 = await o.msxOmaTicketBuy(1);
    check('ビートPが足りなければ交換しない', !r2.ok && r2.reason === 'points' && store.mh_rhythm_event_points_v1 === 2000);
  }
  console.log(failed ? `NG ${failed} 件` : 'おまかせ育成の回数・券の保存 OK');
  process.exit(failed ? 1 : 0);
})();
