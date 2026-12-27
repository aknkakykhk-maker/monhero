// ticket-mix.js <種>: 券・種・育ちを乱暴に混ぜて、数が合うかを見る(PARTS_DIR=<写し>/monster-hero/src/parts・MS=回す長さ)
//   rhythm-buddy-ticket-save-check.js の前半を写して作った。部品の切り出しが変わったら、前半を写し直す。わざと壊した版でも回し、食い違いが出る事を先に見る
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
const PARTS = process.env.PARTS_DIR;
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


let sd=+process.argv[2]||1; const rnd=()=>(sd=(sd*1103515245+12345)>>>0)/2**32, ri=(n)=>Math.floor(rnd()*n);
(async()=>{
  const need = (lv)=>boot()(`Array.from({ length: ${lv-1} }, (_, i) => rhythmBuddyNeedExp(i + 1)).reduce((a, b) => a + b, 0)`);
  const n35=need(35), n65=need(65);
  const liveX=(n,who='mua')=>`rhythmAssistSessionSaveGrowth((st) => { const r = rhythmAssistSessionApplyLive(st, '${who}', { round: 'r${n}', songId: 's${n%7}', diffId: 'HARD', durationMs: 120000, teamRank: 'S', dayKey: 'd', nowMs: 1, score: 1, maxScore: 1000000 }); return r.next ? r : null; }, '${who}', refundBuddyTicket)`;
  const T0=Date.now(); const bad={}; const hit=(k,d)=>{ (bad[k]=bad[k]||[]).push(d); }; let trials=0, heldN=0, lostBump=0, bumpN=0;
  while(Date.now()-T0<+(process.env.MS||40000)){
    trials++; const sd0=sd;
    // 育ち・節目(35の手前 or 64) と、席をゆずる・部屋を出る・種を、空きを揺らしながら乱暴に混ぜる
    seed(10); disk.set('mh_owned_items', JSON.stringify({session_ticket:10,[SEED]:3,memo:5}));
    const start=rnd()<.5?n35-1:n65-1; const given0=start>=n65-1?[35]:[]; const want=start>=n65-1?2:1;
    disk.set(SESSION, JSON.stringify({mons:{mua:{exp:start,rewarded:given0}}}));
    let run=boot(); await run(USED_UP); await run('RHYTHM_ASSIST_SESSION_STORE.load()');
    let calls=0,round=1,seedsUsed=0; const paidIds=[]; let flip=true;
    const jitter=async()=>{ while(flip){ await null; await null; if(rnd()<.3) box.limit = rnd()<.4?Infinity: total()+ri(400)-20; await new Promise(r=>setImmediate(r)); } };
    const j=jitter();
    for(let k=0;k<6;k++){
      const ps=[]; const m=1+ri(3);
      for(let q=0;q<m;q++){ const x=ri(6);
        if(x===0){ const id='c'+(calls++); ps.push(run(PAY(id)).then(r=>{ if(r==='ticket') paidIds.push(id); else if(r!=='save'&&r!=='') hit('pay?',r); })); }
        else if(x===1&&paidIds.length){ const id=paidIds[ri(paidIds.length)]; ps.push(run(`rhythmBuddySettle('${id}','${rnd()<.5?'end':'bump'}',refundBuddyTicket)`)); }
        else if(x===2){ ps.push(run(`useBuddyTraitSeed('m1', RHYTHM_BUDDY_TRAIT_IDS[${ri(8)}])`).then(r=>{ if(r===true) seedsUsed++; })); }
        else if(x===3){ ps.push(run('rhythmBuddySettleLeft(refundBuddyTicket)')); }
        else { const n=rnd()<.3?Math.max(1,round-1):round++; ps.push(run(liveX(n)).then(r=>{ if(r.held) heldN++; })); if(rnd()<.3) ps.push(run(liveX(n))); }
      }
      await Promise.all(ps);
      // 端末: 券と印はいつもそろう(画面と同じ物が書けている時)
      const s=JSON.parse(disk.get(SESSION)).mons.mua; void s;
      if(rnd()<.2){ // 書けない分を残したまま閉じる → 開き直し
        run=boot(); await run('RHYTHM_ASSIST_SESSION_STORE.load()'); await run('RHYTHM_BUDDY_STORE.load()'); await run('rhythmBuddySettleLeftoversOnce(refundBuddyTicket)'); }
    }
    flip=false; await j; box.limit=Infinity; await run('retryFailedStorageWrites()');
    await run('rhythmBuddySettleLeft(refundBuddyTicket)');
    // 控えを全部「部屋を出た」で返す → 券は 10 + 節目
    const left=run('RHYTHM_BUDDY_STORE.get().calls.map(x=>x.id)'); for(const id of left) await run(`rhythmBuddySettle('${id}','end',refundBuddyTicket)`);
    await run(liveX(9001)); await run(liveX(9002));
    const d=onDisk(); const mon=JSON.parse(disk.get(SESSION)).mons.mua; const it=JSON.parse(disk.get('mh_owned_items'));
    const lvWant=start>=n65-1?[35,65]:[35];
    if(d.t!==10+want) hit(d.t>10+want?'券が多い':'券が足りない',{sd0,t:d.t,want:10+want,mon:mon.rewarded});
    if(JSON.stringify(mon.rewarded)!==JSON.stringify(lvWant)) hit('印',{sd0,r:mon.rewarded});
    if(it[SEED]!==3-seedsUsed) hit('種',{sd0,s:it[SEED],seedsUsed});
    if(it.memo!==5) hit('memo',sd0);
    if(run(TICKETS)!==d.t) hit('画面と端末',sd0);
  }
  console.log('回数',trials,'次へ回した',heldN, Object.fromEntries(Object.entries(bad).map(([k,v])=>[k,[v.length,...v.slice(0,3)]])));
})().catch(e=>{console.error(e);process.exit(1)});
