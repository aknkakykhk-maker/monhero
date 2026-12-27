// 助手への贈り物(2人へ・1人へ・家具)で、持ち物の減りと、友情・仲良し度・今日贈った印が、いつもそろって保存されるかを確かめる(2026-12-26)。ブラウザは使わない。
//   node tools/assistant/gift-save-together-check.js
//   ① 贈れた時: 品物が1つ減り、友情・仲良し度・今日贈った印が入る。端末の保存と画面の数が同じ
//   ② 書ける量を0文字から少しずつ増やして全部試す: 端末の保存は「全部が前のまま」か「全部が贈った後」のどちらかだけ
//   ③ どれか1つの保存だけ書けない時: 全部が前のまま。画面の数も前のまま・演出なし・「保存できませんでした」の文
//   ④ 続けて2回呼んでも1回ぶん(2人へ→家具の続けても、終わるまで次を受けない)
//   ⑤ 窓を2つ開いて、もう1つの窓が先に持ち物を書いていたら、何も書かない(古い中身で上書きしない)
//   ⑥ 書く順: 1回の処理の中で続けて書き終わる(間に待ちが無いので、途中で画面を閉じても片方だけにならない)
//   ⑦ 保存を待つ間に別の所で持ち物が変わっても、その分は消えない
// 保存の部品(25-storage)・まとめ書き・60-app の贈る口は、本体から切り出した本物を動かす。
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const babel = require('@babel/core');
const { installGiftSave } = require('./gift-save-shared');
const root = path.resolve(__dirname, '..', '..');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

// 端末の保存のまね。limit … 書ける文字の合計 / denied … 書けないキー
const disk = new Map();
const box = { limit: Infinity, denied: null, order: [] };
const total = () => [...disk].reduce((n, [k, v]) => n + k.length + v.length, 0);
const localStorage = {
  getItem: (k) => (disk.has(k) ? disk.get(k) : null), removeItem: (k) => { disk.delete(k); },
  setItem: (k, v) => {
    const now = disk.has(k) ? k.length + disk.get(k).length : 0;
    if (k === box.denied || total() - now + k.length + String(v).length > box.limit) { const e = new Error('full'); e.name = 'QuotaExceededError'; throw e; }
    disk.set(k, String(v)); if (k.startsWith('mh_')) box.order.push(k);
  },
};
const DAY = '2026-12-26';
const fx = [];
const ctx = vm.createContext({
  console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Promise, RegExp, Infinity, Error, Boolean,
  React: { useState: () => [null, () => {}], useEffect: () => {}, useRef: () => ({}), useCallback: (f) => f }, useRef: (v) => ({ current: v }),
  window: { localStorage, addEventListener: () => {}, dispatchEvent: () => {} }, CustomEvent: function () {}, __fx: fx, __day: () => DAY,
  RELEASE_FLAGS: { assistantPeer: true, assistantLife: true, assistantLifeSolo: true, assistantLifeFurniture: true },
});
const load = (rel) => {
  const src = fs.readFileSync(path.join(root, rel), 'utf8');
  vm.runInContext(rel.endsWith('.jsx') ? babel.transformSync(src, { presets: [require.resolve('@babel/preset-react')], babelrc: false, configFile: false }).code : src, ctx);
};
const G = (expr) => vm.runInContext(expr, ctx);
const part = (f) => fs.readFileSync(path.join(root, 'monster-hero/src/parts', f), 'utf8');
const cut = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); if (a < 0 || b < 0) throw new Error(`切り出せない: ${from}`); return src.slice(a, b); };
load('monster-hero/data/assistants.js');
{
  const items = fs.readFileSync(path.join(root, 'monster-hero/data/breeder.js'), 'utf8').match(/\{ id:'(peer|furn)_[a-z]+'[\s\S]*?desc:"[^"]*" \}/g) || [];
  G(`var BREEDER_MARKET_ITEMS = [${items.join(',')}]; var RHYTHM_EVENT_POINT_SHOP_OFFERS = [];
    var assistantBubbleDayKey = () => __day(); var assistantPeerDayKey = () => __day(); var jstDayKey4 = () => __day(); var assistantById = (id) => ASSISTANTS.find(a => a.id === id);
    var growthFxPeerItem = () => __fx.push('peer'); var growthFxAssistantBond = () => __fx.push('bond'); var growthFxPush = () => __fx.push('push');`);
}
installGiftSave(ctx, { storage: true });
load('monster-hero/src/parts/56-assistant-peer.jsx');
load('monster-hero/src/parts/56-assistant-life.jsx');
load('monster-hero/src/parts/56-assistant-life-gifts.jsx');
{ // 60-app の贈る口と、仲良し度の計算(本物)
  const p17 = part('17-release-changelog-login-missions.jsx'), app = part('60-app.jsx');
  G(cut(part('11-masu-progression.jsx'), 'const ownedItemCount', '\n') + '\n' + cut(p17, 'const loginBonusPeriodKey', '\n') + '\n' + cut(p17, 'const normalizeAssistantId ', '// 呼び方の上書きも') + cut(p17, 'const ASSISTANT_BOND_EMPTY', 'const assistantBondLevelOf')
    + `\nvar ownedItemsRef = { current: {} }, assistantBondsRef = { current: {} }, assistantPartnerRef = { current: null }, rhythmEventStorySeenRef = { current: null }, __missions = 0;
    var assistantPartnerAllowed = () => true, useEffect = (f) => f();
    var setOwnedItems = (v) => { ownedItemsRef.current = v; }; var saveMissionProgress = () => { __missions += 1; };
    var addBond = (id, action, amount = null) => { const r = gainAssistantBond(assistantBondsRef.current[id], action, Date.now(), amount); if (!r.changed) return; assistantBondsRef.current = { ...assistantBondsRef.current, [id]: r.state }; storeSet(assistantBondKeyFor(id), r.state, false); };
    assistantPeerSetPlayerBondAdder(addBond);\n`
    + cut(app, 'const assistantGiftBusyRef = useRef', '// 🏥 特別な治療') + cut(app, 'const giveAssistantLifeSolo', '\n  };') + '\n  };\n'
    + cut(app, "useEffect(() => { if (typeof assistantPeerSetPlayerBondPlanner", '}); }, []);') + '}); }, []);');
}
G('assistantLifeSetBondPointsReader(id => (assistantBondsRef.current[id] || {}).points || 0)');

const WHO = ['mua', 'kiki'];
const BONDS = { mua: G("assistantBondKeyFor('mua')"), kiki: G("assistantBondKeyFor('kiki')") };
const GIFTS = {
  '2人へ': { item: 'peer_gift', run: `useAssistantPeerItem('gift', ['mua', 'kiki'])` },
  '2人へ(チェキ)': { item: 'peer_cheki', run: `useAssistantPeerItem('cheki', ['mua', 'kiki'])` },
  '1人へ': { item: 'peer_cake', run: `giveAssistantLifeSolo('mua', 'cake')` },
  '家具': { item: 'furn_plant', run: `giveAssistantLifeFurn('kiki', 'plant')` },
};
const ALL_KEYS = ['mh_owned_items', 'mh_assistant_peer_bond_v1', 'mh_assistant_peer_bond_day_v1', 'mh_assistant_peer_gift_v1', 'mh_assistant_life_gift_day_v1', 'mh_assistant_life_solo_gift_v1', 'mh_assistant_life_likes_v1', 'mh_assistant_life_cheki_v1', 'mh_assistant_life_room_v1', ...Object.values(BONDS)];
// 端末の保存を始めの形にして、画面を開き直した所から始める。seed … 前に遊んでいた記録がある端末(無しは、初めて贈る端末)
const reset = async (seed) => {
  disk.clear(); fx.length = 0; Object.assign(box, { limit: Infinity, denied: null, order: [] });
  const put = (k, v) => disk.set(k, JSON.stringify(v));
  put('mh_owned_items', { peer_gift: 10, peer_cheki: 10, peer_cake: 10, furn_plant: 10, rainbow_psyche: 3 });
  if (seed) {
    put('mh_assistant_peer_bond_v1', { 'kiki-mua': 95 }); put('mh_assistant_peer_bond_day_v1', { day: '2026-12-25', got: { 'kiki-mua': { talk: 3 } } });
    for (const who of WHO) put(BONDS[who], { points: 990, day: '2026-12-25', daily: { tap: 5 }, dailyTotal: 5 });
  }
  G(`for (const k of Object.keys(_memStore)) delete _memStore[k]; _storageFailedKeys.clear(); _otherTabAhead = false; _storageWriteBlocked = false; _otherTabCheckNeeded = false; for (const k of Object.keys(_lastSeenRaw)) delete _lastSeenRaw[k];
    ASSISTANT_PEER_STORE.state = { ...ASSISTANT_PEER_STORE.state, loaded: false }; ASSISTANT_PEER_STORE.loading = null; ASSISTANT_LIFE_GIFT_STORE.loaded = false; ASSISTANT_LIFE_GIFT_STORE.loading = null; assistantGiftBusyRef.current = false; __missions = 0;`);
  await G(`(async () => { ownedItemsRef.current = await storeGet('mh_owned_items', {}); assistantBondsRef.current = { mua: normalizeAssistantBond(await storeGet('${BONDS.mua}', null)), kiki: normalizeAssistantBond(await storeGet('${BONDS.kiki}', null)) }; await ASSISTANT_PEER_STORE.load(); await ASSISTANT_LIFE_GIFT_STORE.load(); await ASSISTANT_LIFE_STORE.load(); })()`);
  box.order = [];
};
const run = (code) => G(`(async () => ${code})()`);
const settle = () => new Promise(r => setImmediate(r));
// 意味で見くらべる(品物・友情・仲良し度・贈った印・部屋)。from … 'disk' は開き直した時に読む形・'mem' は画面の数
const raw = (k) => (disk.has(k) ? JSON.parse(disk.get(k)) : null);
const pick = (o, p, s, bond) => JSON.stringify({ items: o, pair: p.bond['kiki-mua'] || 0, peerGift: p.gift && p.gift.day === DAY ? [p.gift.gift, p.gift.token] : null, day: s.day.day === DAY ? s.day.used : {}, solo: s.solo.day === DAY ? s.solo.used : {}, known: s.likes.known, cheki: s.cheki, got: Object.fromEntries(WHO.map(w => [w, ((s.room || {})[w] || { got: {} }).got])), bond });
const onDisk = () => pick(raw('mh_owned_items'), { bond: raw('mh_assistant_peer_bond_v1') || {}, gift: raw('mh_assistant_peer_gift_v1') },
  { day: G('normalizeAssistantLifeGiftDay')(raw('mh_assistant_life_gift_day_v1')), solo: G('normalizeAssistantLifeGiftDay')(raw('mh_assistant_life_solo_gift_v1')), likes: G('normalizeAssistantLifeGiftLikes')(raw('mh_assistant_life_likes_v1')), cheki: raw('mh_assistant_life_cheki_v1') || {}, room: raw('mh_assistant_life_room_v1') || {} },
  WHO.map(w => (raw(BONDS[w]) || { points: 0 }).points));
const inMem = () => pick(G('ownedItemsRef.current'), G('ASSISTANT_PEER_STORE.state'), G('ASSISTANT_LIFE_GIFT_STORE.state'), WHO.map(w => G('assistantBondsRef.current')[w].points));

(async () => {
  const after = {}, before = {};
  for (const seed of [true, false]) for (const [name, g] of Object.entries(GIFTS)) {
    const tag = `${name}・${seed ? '記録あり' : '初めて'}`;
    await reset(seed);
    const b = before[tag] = onDisk();
    const p = run(g.run); await p;
    const order = box.order.slice(0, box.order.lastIndexOf('mh_owned_items') + 1); await settle();
    const a = after[tag] = onDisk(), A = JSON.parse(a), B = JSON.parse(b);
    check(`① ${tag}: 品物が1つ減り、仲良し度・印が入る。端末と画面の数が同じ`, A.items[g.item] === 9 && A.bond.some((v, i) => v > B.bond[i]) && a === inMem() && G('__missions') === 1
      && (name.startsWith('2人') ? A.pair > B.pair && Object.keys(A.day).length === 1 : name === '1人へ' ? Object.keys(A.solo).length === 1 && A.pair === B.pair : !!A.got.kiki.plant), a.slice(0, 160));
    check(`⑥ ${tag}: 持ち物は、ほかの分の後に書く`, order.length > 2 && order.filter(k => k === 'mh_owned_items').length === 1, order.join(' '));
    // ② 書ける量を少しずつ増やす
    await reset(seed); const used = total();
    let halves = [], olds = 0, news = 0, memNg = 0, fxNg = 0;
    for (let room = 0; room <= 70000; room += room < 1100 ? 1 : 17) { // 空きを試す部品は4096文字から(大きい保存のある端末では多め)
      await reset(seed); box.limit = used + room;
      const talk = await run(g.run); const d = onDisk(), m = inMem(), shown = fx.length; await settle();
      if (d === b) { olds += 1; if (m !== b || talk) memNg += 1; if (shown || G('__missions')) fxNg += 1; if (!/^保存できませんでした。.+は減っていません$/.test(G('__askText')) || G(`assistantGiftFailText('品', 'x')`) !== '') fxNg += 1; G(`__askText = ''`); }
      else if (d === a) { news += 1; if (m !== a) memNg += 1; if (news > 60) break; }
      else halves.push(room);
    }
    check(`② ${tag}: いっぱいの端末で、片方だけの保存が1度も無い`, !halves.length && olds > 20 && news > 20, `前のまま ${olds}・贈れた ${news}・片方だけ ${halves.length}${halves.length ? `(空き ${halves.slice(0, 5).join(',')}文字)` : ''}`);
    check(`② ${tag}: 画面の数も端末と同じ。贈れなかった時は演出なし・保存できなかった文`, !memNg && !fxNg, `${memNg}/${fxNg}`);
    // ③ 1つの保存だけ書けない
    const ng = [];
    let tried = 0;
    for (const key of ALL_KEYS.filter(k => order.includes(k))) {
      await reset(seed); box.denied = key; tried += 1;
      const talk = await run(g.run); box.denied = null;
      if (talk || onDisk() !== b || inMem() !== b || fx.length || G('__missions') || !G('__asked')) ng.push(key);
    }
    check(`③ ${tag}: どれか1つだけ書けなくても、全部が前のまま`, tried >= 4 && !ng.length, ng.length ? ng.join(' ') : `${tried}通り`);
    await reset(seed); box.denied = BONDS[name === '家具' ? 'kiki' : 'mua']; await run(g.run); box.denied = null;
    await run(g.run); await settle();
    check(`③ ${tag}: 書けるようになってから贈り直すと、1回ぶんだけ入る`, onDisk() === a && inMem() === a);
    // ④ 続けて2回
    await reset(seed);
    const two = await run(`(await Promise.all([${g.run}, ${g.run}])).map(x => !!x)`); await settle();
    check(`④ ${tag}: 続けて2回呼んでも1回ぶん`, two[1] === false && onDisk() === a && inMem() === a);
    // ⑤ 窓が2つ
    await reset(seed); G(`checkOtherTab()`);
    const other = { ...raw('mh_owned_items'), [g.item]: 4 }; disk.set('mh_owned_items', JSON.stringify(other)); const w0 = JSON.stringify([...disk]);
    const t5 = await run(g.run); await settle();
    check(`⑤ ${tag}: もう1つの窓が先に進んでいたら、何も書かない`, !t5 && G(`assistantGiftFailText('品', 'x')`) === '保存できませんでした。品は減っていません' && JSON.stringify([...disk]) === w0 && !fx.length && G('isOtherTabAhead()') === true);
    // ⑦ 途中で別の所の持ち物が変わる
    const lost = [];
    for (let n = 0; n < 60; n += 1) {
      await reset(seed); const q = run(g.run);
      for (let i = 0; i < n; i += 1) await null;
      G(`setOwnedItems({ ...ownedItemsRef.current, rainbow_psyche: 8 }); storeSet('mh_owned_items', ownedItemsRef.current, false);`);
      const talk = await q; await settle();
      const o = raw('mh_owned_items'), M = JSON.parse(inMem()), D = JSON.parse(onDisk());
      if (o.rainbow_psyche !== 8 || o[g.item] !== (D.bond.some((v, i) => v > B.bond[i]) ? 9 : 10) || JSON.stringify(D) !== JSON.stringify(M) || (o[g.item] === 9) !== !!(talk || D.bond.some((v, i) => v > B.bond[i]))) lost.push(n);
    }
    check(`⑦ ${tag}: 贈る途中で別の持ち物が増えても、どちらも残る`, !lost.length, lost.join(','));
  }
  await reset(true);
  const mix = await run(`(await Promise.all([useAssistantPeerItem('gift', ['mua', 'kiki']), giveAssistantLifeFurn('kiki', 'plant'), giveAssistantLifeSolo('mua', 'cake')])).map(x => !!x)`);
  check('④ 2人へ・家具・1人へを同時に呼んでも、受けるのは先の1つだけ', JSON.stringify(mix) === '[true,false,false]' && raw('mh_owned_items').furn_plant === 10 && raw('mh_owned_items').peer_cake === 10);
  console.log(failed ? `\nNG ${failed}件` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
