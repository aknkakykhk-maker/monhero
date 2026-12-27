// 持ち物(mh_owned_items)の保存の見張りと、減った時の記録(mh_item_log_v1)を確かめる。
//   node tools/boot/item-write-guard-check.js
// 本番の 25-storage.jsx をそのまま切り出し、偽の localStorage で動かす。
const fs = require('fs');
const path = require('path');
const PARTS = path.join(__dirname, '..', '..', 'monster-hero', 'src', 'parts');
const source = fs.readFileSync(path.join(PARTS, '25-storage.jsx'), 'utf8');
const end = source.indexOf('const saveRhythmSettings =');
if (end < 0) { console.log('NG: 保存層を切り出せない'); process.exit(1); }
const layer = source.slice(0, end);
const ITEMS = 'mh_owned_items', LOG = 'mh_item_log_v1';
let failed = 0;
const check = (label, ok) => { console.log(`${ok ? 'OK' : 'NG'}: ${label}`); if (!ok) failed++; };
const fakeStorage = () => {
  const map = new Map(); let used = 0, quota = Infinity;
  const size = (k) => (map.has(k) ? k.length + map.get(k).length : 0); // 本物と同じく、キーの名前の長さも数える
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem(k, v) {
      const text = String(v), next = used - size(k) + k.length + text.length;
      if (next > quota) { const e = new Error('full'); e.name = 'QuotaExceededError'; throw e; }
      used = next; map.set(k, text);
    },
    removeItem(k) { used -= size(k); map.delete(k); },
    leave(free) { quota = used + free; },
  };
};
const open = (ls) => {
  const faults = [];
  const api = new Function('window', 'CRASH_WATCH', `${layer}
  return { storeSet, storeGet, getStorageHealth, retryFailedStorageWrites, ownedItemsWriteProblem };`)({ localStorage: ls },
    { fault: (where, e) => faults.push(`${where} ${e.message}`), spot: () => ({ screen: 'HOME', ver: 'test' }) });
  // 記録は取引が終わってから書かれるので、書いたら1回待つ
  const storeSet = async (...a) => { const ok = await api.storeSet(...a); await new Promise((done) => setTimeout(done, 0)); return ok; };
  return { ...api, storeSet, raw: api.storeSet, faults, items: () => JSON.parse(ls.getItem(ITEMS)), log: () => JSON.parse(ls.getItem(LOG) || '[]') };
};
(async () => {
  let ls = fakeStorage(), s = open(ls);
  check('はじめての保存・足す保存は書ける', await s.storeSet(ITEMS, {}) && await s.storeSet(ITEMS, { a: 3, b: 1 }) && s.items().a === 3);
  check('増えただけなら記録しない', s.log().length === 0);
  check('最後の1個を使って0にできる', await s.storeSet(ITEMS, { a: 3, b: 0 }) && s.items().b === 0);
  const first = s.log()[0];
  check('減った時は、品・前後の数・画面・版が残る', first && first.item === 'b' && first.from === 1 && first.to === 0 && first.screen === 'HOME' && first.ver === 'test' && Object.keys(first).length === 6);
  for (const [name, value] of [['空', {}], ['配列', []], ['null', null], ['数でない値', { a: NaN, b: 0 }], ['値が無い', { a: undefined, b: 0 }], ['品の項目が無い', { b: 5 }]]) {
    check(`上書きしない: ${name}`, await s.storeSet(ITEMS, value) === false && s.items().a === 3 && !!s.ownedItemsWriteProblem(value));
  }
  check('「保存できていない」として数え、印を残す', s.getStorageHealth().failures > 0 && s.faults.length > 0);
  check('見回りの書き直しで、止めた中身は書かれない', await s.retryFailedStorageWrites() && s.items().a === 3 && s.getStorageHealth().failures === 0);
  check('もともと0の品は、項目が無くても書ける', await s.storeSet(ITEMS, { a: 3 }));
  check('はじめての品を足した取引を、元へ戻せる', await s.storeSet(ITEMS, { a: 3, c: 1 }) && await s.storeSet(ITEMS, { a: 3 }) && !('c' in s.items()));
  const logged = s.log().length;
  await s.raw(ITEMS, { a: 1 }); check('取引の途中では、記録を書かない', s.log().length === logged);
  await s.storeSet(ITEMS, { a: 3 }); check('元へ戻した取引は、減ったと記録しない', s.log().length === logged);
  for (let n = 60; n > 0; n--) await s.storeSet(ITEMS, { ...s.items(), ...Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`item${i}`, n])) });
  check('記録は全部で120件まで・新しい順', s.log().length === 120 && s.log()[0].to === 1);
  for (let n = 40; n > 0; n--) await s.storeSet(ITEMS, { ...s.items(), a: n });
  check('記録は品ごとに10件まで(1つの品が、ほかの品の記録を押し出さない)', s.log().filter((e) => e.item === 'a').length === 10 && s.log().some((e) => e.item === 'item0'));
  const before = ls.getItem(LOG).length;
  ls.leave(5);
  check('いっぱいの端末では、記録を減らして本物の保存を書く', await s.storeSet('mh_gold_test', 'x'.repeat(before - 2000)) && ls.getItem(LOG).length < before && s.log().length === 10);
  ls.leave(0);
  check('それでも入らなければ、今までどおり false', await s.storeSet('mh_big_test', 'x'.repeat(9000)) === false);

  // 空きがわずかな端末: 記録が無い時に書ける保存は、記録があっても書ける。開き直しても同じ
  const stopped = [];
  for (let free = 20; free <= 1300; free += 4) {
    ls = fakeStorage(); ls.setItem(ITEMS, '{"a":50,"b":7}'); ls.setItem('mh_gold', '1000'); ls.leave(free); s = open(ls);
    for (let n = 49; n > 34; n--) {
      if (n % 5 === 0) s = open(ls);
      if (!(await s.storeSet(ITEMS, { a: n, b: 7 })) || !(await s.storeSet('mh_gold', 1000 + n)) || s.items().a !== n) { stopped.push(free); break; }
    }
  }
  check(`空きがわずかでも、記録のせいで保存が止まらない${stopped.length ? `(止まった空き: ${stopped.slice(0, 6).join('・')} など${stopped.length}通り)` : ''}`, stopped.length === 0);
  // 前の版が残した少ない記録で、もう空きが無い端末
  ls = fakeStorage(); ls.setItem(ITEMS, '{"a":50}'); ls.setItem(LOG, JSON.stringify([{ at: 1, item: 'a', from: 51, to: 50, screen: 'HOME', ver: 'test' }])); ls.leave(6); s = open(ls);
  check('少ない記録しか無くても、記録を消して保存を書く', await s.storeSet(ITEMS, { a: 49 }) && await s.storeSet('mh_gold', 5) && s.items().a === 49);

  ls = fakeStorage(); ls.setItem(ITEMS, '{"a":null,"b":2}'); s = open(ls);
  check('前から壊れていた値があっても、ほかの品は保存できる', await s.storeSet(ITEMS, { a: null, b: 1 }) && s.items().b === 1);
  ls = fakeStorage(); ls.setItem(LOG, '{こわれた'); ls.setItem(ITEMS, '{"a":2}'); s = open(ls);
  check('記録が壊れていても、持ち物は保存できる', await s.storeSet(ITEMS, { a: 1 }) && s.items().a === 1 && s.log().length === 1);

  // 買い物・ギフト・取引が使う、まとめて保存する口。持ち物が止まったら、ダイヤもギフトも元のまま
  const wallet = fs.readFileSync(path.join(PARTS, '11-masu-progression.jsx'), 'utf8');
  const from = wallet.indexOf('const saveStoredValuesOrRollback ='), to = wallet.indexOf('const saveTranscendFruitPair =', from);
  ls = fakeStorage(); ls.setItem(ITEMS, '{"a":5,"b":2}'); ls.setItem('mh_gold', '100'); ls.setItem('mh_gifts', '[1]');
  const kept = [ITEMS, 'mh_gold', 'mh_gifts'].map((k) => ls.getItem(k)).join();
  const pay = new Function('window', `${layer}\n${wallet.slice(from, to)}\nreturn (list) => saveStoredValuesOrRollback(list, storeGet, storeSet);`)({ localStorage: ls });
  for (const [name, bad] of [['先', 0], ['後', 2]]) {
    const list = [{ key: 'mh_gold', before: 100, next: 40 }, { key: 'mh_gifts', before: [1], next: [] }];
    list.splice(bad, 0, { key: ITEMS, before: {}, next: { a: 1 } });
    check(`持ち物が止まったら、ほかの保存も元のまま(持ち物が${name})`, await pay(list) === false && [ITEMS, 'mh_gold', 'mh_gifts'].map((k) => ls.getItem(k)).join() === kept);
  }
  check('正しい中身なら、まとめて保存できる', await pay([{ key: 'mh_gold', before: 100, next: 40 }, { key: ITEMS, before: { a: 5, b: 2 }, next: { a: 5, b: 3 } }]) === true && ls.getItem('mh_gold') === '40');

  // 品の項目を消して書く所が増えていないか(消すと、見張りが正しい消費まで止める)
  const deletes = fs.readdirSync(PARTS).filter((f) => f.endsWith('.jsx')).flatMap((f) => fs.readFileSync(path.join(PARTS, f), 'utf8').split('\n')
    .filter((line) => /delete\s+\w*[iI]tems\w*\[/.test(line) && !/=== 0 && !\(k in beforeItems\)/.test(line)).map((line) => `${f} ${line.trim().slice(0, 100)}`));
  check(`持ち物の品の項目を消す所が無い${deletes.length ? `(${deletes.join(' / ')})` : ''}`, deletes.length === 0);
  process.exit(failed ? 1 : 0);
})();
