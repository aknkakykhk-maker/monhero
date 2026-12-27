#!/usr/bin/env node
// セッション券・無料の回数と、呼んだ控え・カードのごほうびの回数が、いつもひとまとまりで保存されるかを確かめる(2026-12-27)。ブラウザは使わない。
//
//   node tools/mode/rhythm-buddy-ticket-save-check.js
//
// 本物の部品(25 の保存・11 のまとめて保存・33 と 80 の控え・60 の券の出し入れ・96 のごほうび)を切り出して動かす。
//   ① 呼ぶ(無料・券) ② 返す(部屋を出た・席をゆずった・前の起動の残り) ③ カードのごほうびをふやす
//     … 端末に残るのは「全部前のまま」か「全部新しい」のどちらか。戻り値・画面の枚数・読み直した値もそのとおり
//   ④ 書けなかったあと、書けるようになれば同じ操作が1回分だけ通る。書けずに返せなかった分は、画面を開き直すと1回だけ返る
//   ⑤ 続けて2回呼ばれても、減る券は控えの数と同じ。途中でほかの持ち物が変わっても消えない
//   ⑧ 性格の種を使う(性格と種の数)・⑨ セッションLv の節目の券(育ち・渡した印・券)も同じ。節目の券は、書けなければ次に一緒に遊んだときに1回だけ届く
//   ⑥ 券が無いこと(false)と、書けなかったこと('save')を分ける
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const PARTS = path.join(__dirname, '..', '..', 'monster-hero', 'src', 'parts');
const read = (f) => fs.readFileSync(path.join(PARTS, f), 'utf8');
const cut = (f, from, to) => { const s = read(f), a = s.indexOf(from), b = s.indexOf(to, a); if (a < 0 || b < 0) throw new Error(`${f} から切り出せない: ${from}`); return s.slice(a, b); };
let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${d && !ok ? ` — ${d}` : ''}`); if (!ok) failed++; };
const CODE = [
  cut('25-storage.jsx', 'const _memStore', '// ===== 数の入れ物'),
  cut('11-masu-progression.jsx', 'const ownedItemCount', '// ===== 超越の実'),
  cut('11-masu-progression.jsx', 'const saveStoredValuesOrRollback', 'const saveTranscendFruitPair'),
  'const msxStorageAsk = () => {};',
  cut('56-monhero-success-store.jsx', 'const msxSetOrThrow', 'const msxSaveRunNow'),
  read('33-rhythm-buddy.jsx'),
  read('33-rhythm-assistant-session.jsx'),
  cut('80-screen-rhythm-buddy.jsx', 'const rhythmBuddySaveTogether', 'const useRhythmBuddyRefundNote'),
  cut('80-screen-rhythm-assistant-session.jsx', 'const RHYTHM_ASSIST_SESSION_STORE', 'const useRhythmAssistSessionState'),
  cut('80-screen-rhythm-assistant-session.jsx', 'const rhythmAssistSessionSaveGrowth', '// 結果画面で、呼んだ助手を育てる'),
  cut('80-screen-rhythm-buddy.jsx', '// 呼んだ1回を払う: ', 'const useRhythmBuddyState'),
  "const cardTodayJst = () => '2026-12-27';",
  cut('96-card-tactics.jsx', 'const CARD_AUTO_REWARD_KEY', '// 券でふやせないわけ'),
  // 60 の useWalletValue の代わり(変える口を通ると控えも進む)。shown は画面の値
  "const useRef = (v) => ({ current: v }); let shown = JSON.parse(window.localStorage.getItem('mh_owned_items')) || {}; const ownedItemsRef = { current: shown };",
  "const setOwnedItems = (v) => { shown = typeof v === 'function' ? v(ownedItemsRef.current) : v; ownedItemsRef.current = shown; };",
  cut('60-app.jsx', 'const buddyItemQueueRef', '// 助手どうしの差し入れ'),
  cut('60-app.jsx', 'const refundBuddyTicket =', 'const [trainingSelectedId'),
  'let ngText = "", used = 0; const showStorageSaveFailed = (t) => { ngText = t; }; const saveMissionProgress = () => { used += 1; };',
  cut('60-app.jsx', 'const useBuddyTraitSeed =', '// 使ったセッション券を1枚返す'),
].join('\n');
const SCRIPT = new vm.Script(CODE);

const disk = new Map(), box = { limit: Infinity };
const total = () => [...disk].reduce((n, [k, v]) => n + k.length + v.length, 0);
const localStorage = {
  getItem: (k) => (disk.has(k) ? disk.get(k) : null), removeItem: (k) => { disk.delete(k); },
  setItem: (k, v) => {
    const now = disk.has(k) ? k.length + disk.get(k).length : 0;
    if (total() - now + k.length + v.length > box.limit) throw Object.assign(new Error('full'), { name: 'QuotaExceededError' });
    disk.set(k, v);
  },
};
// 1回の起動。端末の中身は起動をまたいで残る
const boot = () => {
  const ctx = vm.createContext({ console, setTimeout, clearTimeout, window: { localStorage, addEventListener() {}, dispatchEvent() {} }, CustomEvent: function () {}, document: { addEventListener() {}, visibilityState: 'visible' } });
  SCRIPT.runInContext(ctx);
  return (c) => vm.runInContext(c, ctx);
};
const KEY = 'mh_rhythm_buddy_v1', SESSION = 'mh_rhythm_assistant_session_v1', SEED = 'buddy_trait_seed', CARD = 'mh_card_auto_reward_v1';
const TICKETS = "ownedItemCount(shown, RHYTHM_BUDDY_TICKET_ITEM_ID)";
const PAY = (id, use = 'consumeBuddyTicket') => `rhythmBuddyPay({ id: '${id}', masuId: 'm_${id}', at: 1, load: RHYTHM_BUDDY_LOAD_ID }, rhythmBuddyDayKey(Date.now()), ${use})`;
const USED_UP = "RHYTHM_BUDDY_STORE.update((st) => ({ ...st, day: rhythmBuddyDayKey(Date.now()), used: RHYTHM_BUDDY_FREE_PER_DAY }))";
const onDisk = () => { const b = JSON.parse(disk.get(KEY) || 'null') || {}; const it = JSON.parse(disk.get('mh_owned_items')), mu = (JSON.parse(disk.get(SESSION) || 'null') || { mons: {} }).mons.mua || {}; return { t: it.session_ticket, seed: it[SEED] || 0, trait: ((b.mons || {}).m1 || {}).trait || '', exp: mu.exp || 0, given: (mu.rewarded || []).join(), calls: (b.calls || []).length, used: b.used || 0 }; };
const seed = (tickets) => { box.limit = Infinity; disk.clear(); disk.set('mh_owned_items', JSON.stringify({ session_ticket: tickets, [SEED]: 1, memo: 5 })); disk.set('mh_other', '"そのまま"'); };
const now = () => JSON.stringify([...disk].filter(([k, v]) => !(v === 'null')).sort());

// 保存の通る・通らないを変えながら、同じ操作を試す
//   prep … 操作の前の用意(起動ごと) / act … 操作(式) / done … 通ったときの戻り値の見分け
const sweep = async (name, { tickets = 10, prep, act, done, ng, rooms = 330 }) => {
  seed(tickets); let run = boot(); if (prep) await prep(run);
  const base = [...disk]; const reset = () => { box.limit = Infinity; disk.clear(); base.forEach(([k, v]) => disk.set(k, v)); };
  const setup = async () => { reset(); if (act.sameBoot) { seed(tickets); run = boot(); await prep(run); } else run = boot(); };
  await setup(); const before = onDisk(), beforeCard = disk.get(CARD); const okResult = await run(act.code);
  const after = onDisk(), afterCard = disk.get(CARD);
  check(`${name}: ふだんは通る`, done(okResult) && JSON.stringify([before, beforeCard]) !== JSON.stringify([after, afterCard]), JSON.stringify({ okResult, before, after }));
  let half = 0, lie = 0, shown = 0, again = 0, ngs = 0, oks = 0;
  for (let room = 0; room < rooms; room += 1) {
    await setup(); const b0 = now(); box.limit = total() + room;
    const r = await run(act.code); const d = onDisk(), c = disk.get(CARD);
    const isNew = JSON.stringify([d, c]) === JSON.stringify([after, afterCard]), isOld = now() === b0;
    if (!isNew && !isOld) half += 1;
    if (done(r) !== isNew || (!done(r) && !ng(r))) lie += 1;
    if (run(TICKETS) !== d.t || run('RHYTHM_BUDDY_STORE.get().calls.length') !== d.calls || run('RHYTHM_BUDDY_STORE.get().used') !== (run('RHYTHM_BUDDY_STORE.get().day') ? d.used : 0)) shown += 1;
    if (done(r)) { oks += 1; continue; }
    ngs += 1; box.limit = Infinity; await run('retryFailedStorageWrites()');
    if (now() !== b0) again += 1; // やめた分が、あとの書き直しで入ってしまわない
    if (!done(await run(act.retry || act.code)) || JSON.stringify([onDisk(), disk.get(CARD)]) !== JSON.stringify([after, afterCard])) again += 1;
  }
  check(`${name}: 通る時と通らない時の両方を試した`, ngs > 0 && oks > 0, `${ngs}/${oks}`);
  check(`${name}: 端末に残るのは全部前のままか全部新しいか`, half === 0, String(half));
  check(`${name}: 戻り値がそのとおり(書けなければ 'save')`, lie === 0, String(lie));
  check(`${name}: 画面の枚数・回数も端末と同じ`, shown === 0, String(shown));
  check(`${name}: 書けなかったあと、書けるようになれば1回分だけ通る`, again === 0, String(again));
};

(async () => {
  const save = (r) => r === 'save';
  await sweep('① 無料で呼ぶ', { act: { code: `RHYTHM_BUDDY_STORE.load().then(() => ${PAY('a')})` }, done: (r) => r === 'free', ng: save });
  await sweep('① 券で呼ぶ', { prep: (run) => run(USED_UP), act: { code: `RHYTHM_BUDDY_STORE.load().then(() => ${PAY('a')})` }, done: (r) => r === 'ticket', ng: save });
  const paid = async (run) => { await run(USED_UP); await run(PAY('a')); };
  for (const how of ['end', 'bump']) await sweep(`② 券を返す(${how === 'end' ? '部屋を出た' : '席をゆずった'})`, { prep: paid, act: { code: `RHYTHM_BUDDY_STORE.load().then(() => rhythmBuddySettle('a', '${how}', refundBuddyTicket))` }, done: (r) => r === 'ticket', ng: save, rooms: 60 });
  await sweep('② 無料を返す', { prep: (run) => run(PAY('a')), act: { code: "RHYTHM_BUDDY_STORE.load().then(() => rhythmBuddySettle('a', 'end', refundBuddyTicket))" }, done: (r) => r === 'free', ng: save, rooms: 60 });
  await sweep('② 前の起動の残りを返す(券2枚)', { tickets: 11, prep: async (run) => { await paid(run); await run(PAY('b')); },
    act: { code: 'RHYTHM_BUDDY_STORE.load().then(() => rhythmBuddySettleLeftoversOnce(refundBuddyTicket)).then(() => rhythmBuddyLeftoversDone)' }, done: (r) => r === true, ng: (r) => r === false, rooms: 60 });
  await sweep('③ カードのごほうびを3回ふやす', { act: { code: 'cardAutoRewardAddExtra({ consume: consumeBuddyTicket, count: 3 }).then((r) => r.ok || r.why)' }, done: (r) => r === true, ng: save, rooms: 150 });
  await sweep('③ カードのごほうびを2回ふやす(今日の記録がある)', { prep: async (run) => { await run(`storeSet('${CARD}', { v: 1, day: '2026-12-27', n: 3 })`); }, act: { code: 'cardAutoRewardAddExtra({ consume: consumeBuddyTicket, count: 2 }).then((r) => r.ok || r.why)' }, done: (r) => r === true, ng: save, rooms: 80 });

  { // ④ 返せなかった分は、同じ起動で画面を開き直すと1回だけ返る
    seed(10); const run = boot(); await run(USED_UP); await run(PAY('a')); box.limit = total();
    const r = await run("rhythmBuddySettle('a', 'end', refundBuddyTicket)"); const mid = onDisk();
    await run('rhythmBuddySettleLeftoversOnce(refundBuddyTicket)'); const still = onDisk(); const quiet = run("RHYTHM_BUDDY_REFUND_NOTE.get()") === null;
    box.limit = Infinity; await run('rhythmBuddySettleLeftoversOnce(refundBuddyTicket)'); const back = onDisk();
    await run('rhythmBuddySettleLeftoversOnce(refundBuddyTicket)'); const twice = onDisk();
    check('④ 書けないあいだは控えも券も前のまま・「返しました」と出さない', r === 'save' && mid.t === 9 && mid.calls === 1 && still.t === 9 && still.calls === 1 && quiet, JSON.stringify({ r, mid, still, quiet }));
    check('④ 書けるようになって画面を開き直すと、1回だけ返る', back.t === 10 && back.calls === 0 && twice.t === 10 && run("RHYTHM_BUDDY_REFUND_NOTE.get().tickets") === 1, JSON.stringify({ back, twice }));
    const next = boot(); await next('rhythmBuddySettleLeftoversOnce(refundBuddyTicket)');
    check('④ 起動し直しても、二重に返らない', onDisk().t === 10);
  }
  { // ⑤
    seed(3); const run = boot(); await run(USED_UP);
    const rs = await run(`Promise.all([${['a', 'b', 'c', 'd'].map((x) => PAY(x)).join(',')}])`);
    check('⑤ 券3枚で4つ重ねて呼ぶと、3つだけ通り、券0枚・控え3つ', rs.join() === 'ticket,ticket,ticket,' && onDisk().t === 0 && onDisk().calls === 3 && run(TICKETS) === 0, `${rs.join()} ${JSON.stringify(onDisk())}`);
    seed(5); const run2 = boot(); await run2(USED_UP);
    const p = run2(PAY('a')); let mixed = false;
    for (let i = 0; i < 40 && !mixed; i += 1) { await null; if (disk.get('mh_owned_items').includes('"session_ticket":4')) { mixed = true; run2('setOwnedItems({ ...ownedItemsRef.current, memo: 6 })'); } }
    await p; const it = JSON.parse(disk.get('mh_owned_items'));
    check('⑤ 書いているあいだに変わったほかの持ち物が消えない', mixed && it.memo === 6 && run2('shown.memo') === 6 && it.session_ticket === run2(TICKETS), JSON.stringify(it));
    await run2('Promise.all([refundBuddyTicket(2), consumeBuddyTicket()])');
    check('⑤ 節目でもらう券と、使う券が重なっても数が合う', onDisk().t === it.session_ticket + 1 && run2(TICKETS) === onDisk().t, JSON.stringify(onDisk()));
  }
  await sweep('⑧ 性格の種を使う', { act: { code: "RHYTHM_BUDDY_STORE.load().then(() => useBuddyTraitSeed('m1', RHYTHM_BUDDY_TRAIT_IDS[3]))" }, done: (r) => r === true, ng: (r) => r === false, rooms: 700 });
  { // ⑧ 続けて2回押しても1個だけ・無ければ使えない
    seed(1); const run = boot(); const rs = await run("Promise.all([useBuddyTraitSeed('m1', RHYTHM_BUDDY_TRAIT_IDS[3]), useBuddyTraitSeed('m1', RHYTHM_BUDDY_TRAIT_IDS[4])])");
    check('⑧ 種1個で続けて2回使うと1回だけ通り、使った数も1回', rs.join() === 'true,false' && onDisk().seed === 0 && onDisk().trait === run('RHYTHM_BUDDY_TRAIT_IDS[3]') && run('used') === 1, JSON.stringify([rs, onDisk()]));
    seed(1); const run2 = boot(); box.limit = total(); await run2("useBuddyTraitSeed('m1', RHYTHM_BUDDY_TRAIT_IDS[3])");
    check('⑧ 書けなければ、種は減らず・使った数も数えず・知らせを出す', onDisk().seed === 1 && onDisk().trait === '' && run2('used') === 0 && /性格の種は減っていません/.test(run2('ngText')) && run2("RHYTHM_BUDDY_STORE.get().mons.m1") === undefined);
  }
  { // ⑨ Lv.35 の手前から1曲
    const need = boot()('Array.from({ length: 34 }, (_, i) => rhythmBuddyNeedExp(i + 1)).reduce((a, b) => a + b, 0)') - 1;
    const live = (n) => `rhythmAssistSessionSaveGrowth((st) => { const r = rhythmAssistSessionApplyLive(st, 'mua', { round: 'r${n}', songId: 's', diffId: 'HARD', durationMs: 120000, teamRank: 'S', dayKey: 'd', nowMs: 1, score: 1, maxScore: 1000000 }); return r.next ? r : null; }, 'mua', refundBuddyTicket)`;
    const start = (t) => { seed(t); disk.set(SESSION, JSON.stringify({ mons: { mua: { exp: need } } })); };
    let half = 0, screen = 0, late = 0, twice = 0, oks = 0, ngs = 0;
    for (let room = 0; room < 1000; room += 1) {
      start(9); const run = boot(); await run('RHYTHM_ASSIST_SESSION_STORE.load()'); box.limit = total() + room;
      const r = await run(live(1)), d = onDisk();
      if ((d.t === 10) !== (d.given === '35')) half += 1;
      if (run(TICKETS) !== d.t || r.outcome.tickets !== d.t - 9 || r.held !== (d.t === 9) || run("RHYTHM_ASSIST_SESSION_STORE.get().mons.mua.exp") <= need) screen += 1;
      if (d.t === 10) oks += 1; else ngs += 1;
      box.limit = Infinity; const again = room % 2 ? boot() : run; // 半分は、起動し直してから次の曲
      await again(live(1)); await again(live(2)); if (onDisk().t !== 10 || onDisk().given !== '35') late += 1;
      await again(live(3)); await again(live(2)); if (onDisk().t !== 10) twice += 1;
    }
    check('⑨ 節目の券と渡した印は、いつも両方そろうか両方前のまま', half === 0 && oks > 0 && ngs > 0, `${half} ${oks}/${ngs}`);
    check('⑨ 画面の枚数・「セッション券+」の表示もそのとおり。育ちはその場で進む', screen === 0, String(screen));
    check('⑨ 届かなかった分は、次に一緒に遊ぶと1回だけ届く(二重に届かない)', late === 0 && twice === 0, `${late}/${twice}`);
  }
  { // ② 1曲始まったあとに席をゆずった分が返せなかった → 控えが書けるようになれば、起動し直しても返る。「空きを作る」のあとはその場で返る
    const begin = async () => { seed(9); const run = boot(); await run(USED_UP); await run(PAY('a')); await run("RHYTHM_BUDDY_STORE.update((st) => rhythmBuddyMarkStarted(st, 'a'))"); box.limit = total(); const r = await run("rhythmBuddySettle('a', 'bump', refundBuddyTicket)"); box.limit = Infinity; return { run, r }; };
    const a = await begin(); await a.run('retryFailedStorageWrites()'); await a.run('rhythmBuddySettleLeft(refundBuddyTicket)');
    check('② 席をゆずった分は、空きを作ったあとにその場で返る', a.r === 'save' && onDisk().t === 9 && onDisk().calls === 0, JSON.stringify(onDisk()));
    const b = await begin(); await b.run('retryFailedStorageWrites()'); const next = boot(); await next('rhythmBuddySettleLeftoversOnce(refundBuddyTicket)');
    check('② 席をゆずった分は、起動し直しても返る(1曲始まっていても)', onDisk().t === 9 && onDisk().calls === 0, JSON.stringify(onDisk()));
  }
  { // ⑥
    seed(0); const run = boot(); await run(USED_UP);
    check('⑥ 券が無いときは空(払えない)で、何も変わらない', (await run(PAY('a'))) === '' && (await run('consumeBuddyTicket()')) === false && onDisk().calls === 0);
    check('⑥ カードも、券が足りないときは noTicket', (await run('cardAutoRewardAddExtra({ consume: consumeBuddyTicket, count: 1 }).then((r) => r.why)')) === 'noTicket' && !disk.has(CARD));
  }
  const multi = read('77-screen-rhythm-multi.jsx'), app = read('60-app.jsx');
  check('⑦ 呼ぶ2か所(マスモン・助手)とも rhythmBuddyPay で払い、書けなければ赤い知らせを出して呼ばない',
    (multi.match(/await rhythmBuddyPay\(call, day, onUseBuddyTicket\);\s*if \(paid === 'save'\) \{ buddySaveNg\(RHYTHM_BUDDY_PAY_NG_TEXT\); return 'save'; \}/g) || []).length === 2 && /onBuddySaveFailed=\{showStorageSaveFailed\}/.test(app));
  check('⑦ 節目の券は refundBuddyTicket で受け取り、「空きを作る」のあとに返せなかった分を返す', /onTickets=\{onRefundBuddyTicket\} onTicketsHeld=\{buddySaveNg\}/.test(multi) && /setStorageTrouble\(null\); void rhythmBuddySettleLeft\(refundBuddyTicket\);/.test(app));
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
