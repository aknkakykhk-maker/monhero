// まとめて保存する部品(saveStoredValuesOrRollback)を、本物の保存(25-storage.jsx)と一緒に動かして確かめる(2026-12-27)。ブラウザは使わない。
//   node tools/masu/save-together-full-check.js
//   ① 空きが足りている時: 書く順・書く回数・書く中身は、1つずつ storeSet を呼ぶのと同じ
//   ② どんな空きの大きさでも、端末に残るのは「全部前のまま」か「全部新しい」のどちらか。返す値(true / false)もそのとおり
//   ③ 保存できる空きの大きさは、1つずつ storeSet を呼んで全部書ける大きさと同じ(この部品のせいで断らない)
//   ④ 終わった後に、ためし書きのキーが残らない。無かったキーは無いまま
//   ⑤ 保存できなかった後も、読み直した値・メモリの控えは前のまま。空いたら同じ保存が通る
//   ⑥ 別の画面が書いた中身を、戻す時に上書きしない / 保存を止めている間は何も書かない
//   空きの数え方は2通り(1文字ずつ・日本語の入った文字列は倍)で試す
const vm = require('vm');
const { installGiftSave } = require('../assistant/gift-save-shared');
let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${d === '' ? '' : ` — ${d}`}`); if (!ok) failed++; };
const disk = new Map(), box = { limit: Infinity, wide: false, log: [], onSet: null };
const size = (t) => (box.wide && /[^\u0000-\u00ff]/.test(t) ? t.length * 2 : t.length);
const total = () => [...disk].reduce((n, [k, v]) => n + size(k) + size(v), 0);
const localStorage = {
  getItem: (k) => (disk.has(k) ? disk.get(k) : null), removeItem: (k) => { disk.delete(k); },
  setItem: (k, v) => {
    const now = disk.has(k) ? size(k) + size(disk.get(k)) : 0;
    if (total() - now + size(k) + size(String(v)) > box.limit) throw Object.assign(new Error('full'), { name: 'QuotaExceededError' });
    disk.set(k, String(v)); if (k.startsWith('mh_')) { box.log.push(`${k}=${v}`); if (box.onSet) box.onSet(k); }
  },
};
const ctx = vm.createContext({ console, JSON, Object, Array, Set, Map, Promise, Number, String, Math, Date, Error, Boolean, Infinity,
  window: { localStorage, addEventListener() {}, dispatchEvent() {} }, CustomEvent: function () {} });
installGiftSave(ctx, { storage: true });
const R = (c) => vm.runInContext(c, ctx);
const items = { rainbow_psyche: 9, hero_proof: 9, peer_gift: 9, memo: 'x'.repeat(300) };
const mons = (xp) => Array.from({ length: 20 }, (_, i) => ({ id: `m${i}`, name: i % 3 ? `m${i}` : 'もっち', xp }));
const CASES = {
  '買い物(ダイヤと道具)': [['mh_gold', 1000000, 900000], ['mh_owned_items', items, { ...items, peer_gift: 10 }]],
  '買い物(初めての円盤石)': [['mh_gold', 1000000, 1], ['mh_unlocked_monsters', ['a', 'b'], ['a', 'b', 'new_monster']]],
  'ビートP交換所': [['mh_rhythm_event_points_v1', 1240, 40], ['mh_gold', 5, 5], ['mh_owned_items', items, { ...items, peer_tea: 1 }]],
  'ギフトの受け取り': [['mh_gifts', [{ id: 'g1', title: 'おみやげ', claimedAt: null }], [{ id: 'g1', title: 'おみやげ', claimedAt: '2026-12-26T00:00:00.000Z' }]], ['mh_gold', 1, 1000001], ['mh_owned_items', items, { ...items, a: 1 }]],
  '強化(マスモンと持ち物)': [['mh_masu_mons', mons(99999), mons(100000)], ['mh_owned_items', items, { ...items, rainbow_psyche: 8 }]],
  '初めて使うキー': [['mh_new_a', null, { a: 'x'.repeat(60) }], ['mh_owned_items', { ...items, peer_gift: 10 }, items]],
  '日本語が初めて入る': [['mh_a', { t: 'x'.repeat(200) }, { t: `${'x'.repeat(200)}もち` }], ['mh_b', [1], [1, 2, 3]], ['mh_owned_items', items, { ...items, rainbow_psyche: 10 }]],
};
const reset = (list) => {
  Object.assign(box, { limit: Infinity, onSet: null }); disk.clear(); disk.set('mh_other', '"そのまま"');
  for (const [k, b] of list) if (b !== null) disk.set(k, JSON.stringify(b));
  R('for (const k of Object.keys(_memStore)) delete _memStore[k]; for (const k of Object.keys(_lastSeenRaw)) delete _lastSeenRaw[k]; _storageFailedKeys.clear(); _storageWriteBlocked = false; _otherTabAhead = false; _otherTabCheckNeeded = false;');
  box.log = []; ctx.__e = list.map(([key, before, next]) => ({ key, before, next }));
};
const save = (setter = 'storeSet') => R(`saveStoredValuesOrRollback(__e, storeGet, ${setter})`);
const one = (list, room) => { reset(list); box.limit = total() + room; return R('(async () => { const r = []; for (const e of __e) r.push(await storeSet(e.key, e.next, false)); return r.every(x => x === true); })()'); };
(async () => {
  for (const wide of [false, true]) for (const [name, list] of Object.entries(CASES)) {
    box.wide = wide; const tag = `${name}・${wide ? '倍で数える' : '1文字ずつ'}`;
    reset(list); await R('(async () => { for (const e of __e) await storeSet(e.key, e.next, false); })()'); const plain = JSON.stringify([box.log, [...disk]]);
    reset(list); const before = JSON.stringify([...disk].sort()); const ok = await save(); const after = JSON.stringify([...disk].sort());
    check(`① ${tag}: 空きがある時は、書く順・回数・中身が今までと同じ`, ok === true && JSON.stringify([box.log, [...disk]]) === plain);
    let part = 0, wrong = 0, differ = 0, left = 0, mem = 0, passed = 0;
    for (const setter of ['storeSet', 'msxSetOrThrow']) for (let room = 0; room < 700; room += 1) {
      const could = await one(list, room);
      reset(list); box.limit = total() + room; const r = await save(setter), now = JSON.stringify([...disk].sort());
      if (now !== before && now !== after) part += 1;
      if (r !== (now === after)) wrong += 1;
      if (r !== could) differ += 1;
      if ([...disk.keys()].some(k => !k.startsWith('mh_'))) left += 1;
      if (r) passed += 1; else {
        const got = await R('Promise.all(__e.map(e => storeGet(e.key, null)))');
        if (JSON.stringify(got) !== JSON.stringify(list.map(([, b]) => b))) mem += 1;
        box.limit = Infinity; if (await save(setter) !== true || JSON.stringify([...disk].sort()) !== after) mem += 1;
      }
    }
    check(`② ${tag}: 端末に残るのは全部前のままか全部新しいか。返す値も合う`, !part && !wrong && passed > 0 && passed < 1400, `${part}/${wrong}`);
    check(`③ ${tag}: 保存できる空きの大きさは今までと同じ`, !differ, String(differ));
    check(`④⑤ ${tag}: 余分なキーが残らない・読み直しても前のまま・空いたら通る`, !left && !mem, `${left}/${mem}`);
  }
  { // ⑥
    const list = CASES['強化(マスモンと持ち物)'];
    reset(list); let other = false;
    // 書いた直後に、別の画面が持ち物を書いた(端末の中身だけが変わる)
    box.onSet = (k) => { if (k === 'mh_owned_items' && !other) { other = true; disk.set('mh_owned_items', '{"from":"other"}'); disk.set('mh_masu_mons', '[]'); } };
    const snap = R('snapshotStoredRaw(__e)'); ctx.__s = snap; localStorage.setItem('mh_owned_items', JSON.stringify(list[1][2])); box.onSet = null;
    R('restoreStoredRaw(__s, __e)');
    check('⑥ 別の画面が書いた中身は、戻す時に上書きしない', disk.get('mh_owned_items') === '{"from":"other"}' && disk.get('mh_masu_mons') === '[]');
    // 部品を通しても同じ。持ち物を書いた直後に別の画面が書き、読み戻しが食い違って戻す
    reset(list); box.onSet = (k) => { if (k === 'mh_owned_items') { box.onSet = null; disk.set('mh_owned_items', '{"from":"other"}'); } }; const r1 = await save();
    check('⑥ 部品を通した時も、別の画面が書いた中身は残り、自分の分だけ戻る', r1 === false && disk.get('mh_owned_items') === '{"from":"other"}' && disk.get('mh_masu_mons') === JSON.stringify(list[0][1]));
    // 初めて使うキーが書けなかった後に、書き直しが来ても、空の値を作らない
    const fresh = CASES['初めて使うキー']; reset(fresh); box.limit = total() + 20; const r2 = await save(); box.limit = Infinity; const again = await R('retryFailedStorageWrites()');
    check('⑤ 初めて使うキーが書けなかった後: 書き直しても無いまま。読むと既定値が返り、印も消える', r2 === false && again === true && !disk.has('mh_new_a') && JSON.stringify(await R("storeGet('mh_new_a', [])")) === '[]' && R('_storageFailedKeys.size') === 0);
    reset(list); R('setStorageWriteBlocked(true)'); const b0 = JSON.stringify([...disk]); const r = await save();
    check('⑥ 保存を止めている間は、何も書かず false', r === false && JSON.stringify([...disk]) === b0); R('setStorageWriteBlocked(false)');
  }
  console.log(failed ? `NG ${failed}件` : 'すべてOK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
