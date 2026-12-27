// 大事な保存(アイテム・ダイヤ・マスモンなど)が読めない時に、「無い」と間違えて上書きしないかを確かめる。
//   node tools/boot/save-unreadable-check.js
// 本番の 25-storage.jsx をそのまま切り出し、偽の localStorage で動かす。
const fs = require('fs');
const path = require('path');
const source = fs.readFileSync(path.join(__dirname, '..', '..', 'monster-hero', 'src', 'parts', '25-storage.jsx'), 'utf8');
const end = source.indexOf('const saveRhythmSettings =');
if (end < 0) { console.log('NG: 保存層を切り出せない'); process.exit(1); }
const layer = source.slice(0, end);
let failed = 0;
const check = (label, ok) => { console.log(`${ok ? 'OK' : 'NG'}: ${label}`); if (!ok) failed++; };
const open = (data, closed = () => false) => {
  const map = new Map(Object.entries(data)), events = [], faults = [];
  let cloudHeld = 0;
  const ls = {
    getItem: (k) => { if (closed(k)) throw new Error('closed'); return map.has(k) ? map.get(k) : null; },
    setItem: (k, v) => { if (closed(k)) throw new Error('closed'); map.set(k, String(v)); },
    removeItem: (k) => map.delete(k),
  };
  const api = new Function('window', 'CRASH_WATCH', 'cloudHoldAuto', 'CustomEvent', `${layer.replace('SAVE_READ_AGAIN_MS = 300', 'SAVE_READ_AGAIN_MS = 1')}
  return { storeGet, storeSet, unreadableSaveNames, startWithoutUnreadableSave, keepUnreadableSave, setStorageWriteBlocked, isStorageWriteBlocked, SAVE_MUST_READ };`)(
    { localStorage: ls, dispatchEvent: (e) => events.push(e.type) }, { fault: (w, e) => faults.push(e.message) }, () => { cloudHeld++; }, class { constructor(type) { this.type = type; } });
  return { ...api, map, events, faults, cloudHeld: () => cloudHeld };
};
(async () => {
  let s = open({ mh_gold: '500' });
  check('読めた時は、そのまま', await s.storeGet('mh_gold', 0) === 500 && !s.isStorageWriteBlocked());
  check('無い時は既定値。窓は出ない(はじめて遊ぶ人)', await s.storeGet('mh_owned_items', null) === null && await s.storeGet('mh_gifts', 'x') === 'x' && s.unreadableSaveNames().length === 0 && await s.storeSet('mh_gold', 1) && s.map.get('mh_gold') === '1');

  for (const key of Object.keys(s.SAVE_MUST_READ)) {
    s = open({ [key]: '{こわれた', mh_other: '1' });
    const value = await s.storeGet(key, 0);
    await s.storeSet(key, 0); await s.storeSet('mh_other', 2); s.setStorageWriteBlocked(false); await s.storeSet(key, 0);
    check(`${key}: 読めなければ、保存を止めて窓を出す(元の中身は残る)`, value === 0 && s.map.get(key) === '{こわれた' && s.map.get('mh_other') === '1' && s.unreadableSaveNames().join() === s.SAVE_MUST_READ[key] && s.events.length === 1 && s.faults.length === 1);
  }
  s = open({ mh_bgm_volume: '{こわれた' });
  check('ほかの設定は、今までどおり既定値で進む', await s.storeGet('mh_bgm_volume', 50) === 50 && !s.isStorageWriteBlocked());

  // 形が違う物も「読めない」。空っぽは「無い」と同じ
  for (const [key, raw] of [['mh_owned_items', '[1]'], ['mh_owned_items', '"x"'], ['mh_gold', '{"a":1}'], ['mh_masu_mons', '{"a":1}'], ['mh_gifts', '7']]) {
    s = open({ [key]: raw }); await s.storeGet(key, null); await s.storeSet(key, null);
    check(`形が違えば、上書きしないで窓を出す: ${key} ${raw}`, s.map.get(key) === raw && s.unreadableSaveNames().length === 1);
  }
  for (const [key, raw, next] of [['mh_owned_items', 'null', { a: 1 }], ['mh_owned_items', '[]', { a: 1 }], ['mh_gold', 'null', 5], ['mh_gold', '"12"', 5], ['mh_gifts', '[]', [1]]]) {
    s = open({ [key]: raw }); await s.storeGet(key, 0);
    check(`空っぽ・数の文字は、今までどおり書ける: ${key} ${raw}`, await s.storeSet(key, next) === true && s.map.get(key) === JSON.stringify(next) && s.unreadableSaveNames().length === 0);
  }
  // 遊んでいる途中に、端末の中身が読めなくなった時
  for (const raw of ['{', '[1]', '"x"']) {
    s = open({ mh_owned_items: '{"a":9,"b":2}' }); await s.storeGet('mh_owned_items', {});
    s.map.set('mh_owned_items', raw);
    const emptied = await s.storeSet('mh_owned_items', { a: 8 });
    const untouched = s.map.get('mh_owned_items') === raw;
    check(`途中で壊れた(${raw}): 控えを残してから、正しい中身で書き直す。品が欠けた中身では書かない`, emptied === false && untouched
      && await s.storeSet('mh_owned_items', { a: 8, b: 2 }) === true && s.map.get('mh_owned_items') === '{"a":8,"b":2}' && s.map.get('mh_corrupt_mh_owned_items_v1') === raw && s.unreadableSaveNames().length === 0);
  }
  s = open({ mh_owned_items: '{"a":9}' }); s.map.set('mh_owned_items', '{');
  check('1度も正しく読めていなければ、書かずに窓を出す', await s.storeSet('mh_owned_items', { a: 1 }) === false && s.map.get('mh_owned_items') === '{' && s.unreadableSaveNames().length === 1);
  let noStash = false;
  s = open({ mh_gold: '500' }, (k) => noStash && k.startsWith('mh_corrupt_')); await s.storeGet('mh_gold', 0); s.map.set('mh_gold', '{'); noStash = true;
  check('途中で壊れて、控えも残せない時は書かない', await s.storeSet('mh_gold', 499) === false && s.map.get('mh_gold') === '{');
  s = open({ mh_owned_items: '{"a":9}' }); await s.storeGet('mh_owned_items', {}); s.map.delete('mh_owned_items');
  check('端末から消えていた時は、手元の中身で書ける', await s.storeSet('mh_owned_items', { a: 8 }) === true && s.map.get('mh_owned_items') === '{"a":8}');

  let left = 3;
  s = open({ mh_gold: '500' }, (k) => k === 'mh_gold' && left-- > 0);
  check('いっときだけ読めない時は、読み直して元の値になる', await s.storeGet('mh_gold', 0) === 500 && s.unreadableSaveNames().length === 0);

  s = open({ mh_owned_items: '{あたらしい', mh_corrupt_mh_owned_items_v1: '{まえの' });
  await s.storeGet('mh_owned_items', {});
  check('このまま始める: 元の文字を控えてから、保存を戻す', await s.startWithoutUnreadableSave() === true && !s.isStorageWriteBlocked() && s.unreadableSaveNames().length === 0
    && s.map.get('mh_corrupt_mh_owned_items_v1') === '{まえの' && s.map.get('mh_corrupt_mh_owned_items_last_v1') === '{あたらしい' && s.cloudHeld() === 1);
  check('そのあとは、ふつうに保存できる', await s.storeSet('mh_owned_items', { a: 1 }) && s.map.get('mh_owned_items') === '{"a":1}' && (await s.storeGet('mh_owned_items', {})).a === 1);

  s = open({ mh_owned_items: '{こわれた' }); await s.storeGet('mh_owned_items', {});
  check('元の文字を残せた時だけ「残します」と言える', await s.keepUnreadableSave() === true && s.map.get('mh_corrupt_mh_owned_items_v1') === '{こわれた');
  let full = false;
  s = open({ mh_owned_items: '{こわれた', mh_corrupt_mh_owned_items_v1: '{まえの' }, (k) => full && k.endsWith('_last_v1')); await s.storeGet('mh_owned_items', {}); full = true;
  check('残せない時は「残します」と言わない', await s.keepUnreadableSave() === false);
  s = open({ mh_gold: '500' }, (k) => k === 'mh_gold'); await s.storeGet('mh_gold', 0);
  check('保存の場所が開かない時も「残します」と言わない', await s.keepUnreadableSave() === false);

  let shut = true;
  s = open({ mh_gold: '500' }, (k) => shut && k === 'mh_gold');
  await s.storeGet('mh_gold', 0); shut = false;
  check('もう読めるようになっていたら、始めずに開き直す', await s.startWithoutUnreadableSave() === false && s.isStorageWriteBlocked());
  shut = true; await s.startWithoutUnreadableSave(); shut = false;
  await s.storeSet('mh_gold', 3);
  check('始めたあとで元の保存が読めるようになったら、上書きせずにまた窓を出す', s.map.get('mh_gold') === '500' && s.isStorageWriteBlocked() && s.unreadableSaveNames().length === 1);
  process.exit(failed ? 1 : 0);
})();
