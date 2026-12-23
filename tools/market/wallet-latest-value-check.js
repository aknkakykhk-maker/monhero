// ダイヤ・ブリーダー経験値・ブリーダーP・持ち物の数が、どの入口でも「足した分だけ増え、払った分だけ減る」ことを見張る。
//
//   node tools/market/wallet-latest-value-check.js            … いまの編集元
//   node tools/market/wallet-latest-value-check.js <60-app>   … 別の版の 60-app.jsx で同じことを試す(直す前と後の比べ)
//
// ① 書き方: 数を保存する・変える関数の中では、画面に見せる値(gold など)を読まない。必ず控え(goldRef など)から読む
// ② 動かす: 本物の関数を取り出し、数が変わったあとに「前に作られた関数」が走る形で、増減が合うかを見る
// ③ 保存: 書けなかったキーがあるあいだは「保存できていない」と数え、ほかの小さい保存では消えない
// ④ 魂格の引き継ぎ: 超越していない主へは引き継げない
'use strict';
const fs = require('fs');
const path = require('path');
const { parse } = require('@babel/parser');
const traverse = require('@babel/traverse').default;
const { PARTS_DIR, loadDyeModule } = require('../harness');
const APP = process.argv[2] || path.join(PARTS_DIR, '60-app.jsx');
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${detail === '' ? '' : ' — ' + detail}`); };
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

const source = fs.readFileSync(APP, 'utf8');
const ast = parse(source, { sourceType: 'script', plugins: ['jsx'], errorRecovery: true });

// ---- ① 書き方 ----
const NAMES = ['gold', 'breederXp', 'breederPoints', 'ownedItems'];
const WRITES = new Set(['storeSet', 'saveStoredValuesOrRollback', 'saveMarketBalances', 'saveTranscendFruitPair', 'setGold', 'setBreederXp', 'setBreederPoints', 'setOwnedItems']);
const writers = new Set(); // その関数自身の中で(中の関数は別に数える)数を保存する・変える関数
const functions = new Map();
const bad = [];
traverse(ast, { CallExpression(p) { if (WRITES.has(p.node.callee.name)) { const f = p.scope.getFunctionParent(); if (f) writers.add(f.block); } } });
traverse(ast, {
  VariableDeclarator(p) {
    const { id, init } = p.node;
    if (id.type === 'Identifier' && init && /Function/.test(init.type) && !functions.has(id.name)) functions.set(id.name, source.slice(init.start, init.end));
    if (id.type !== 'ArrayPattern' || !id.elements[0] || !NAMES.includes(id.elements[0].name)) return;
    const name = id.elements[0].name, binding = p.scope.getBinding(name), app = p.scope.getFunctionParent();
    if (!/^set/.test(id.elements[1] && id.elements[1].name)) return;
    for (const ref of binding.referencePaths) {
      for (let f = ref.scope.getFunctionParent(); f && f !== app; f = f.parent && f.parent.getFunctionParent()) {
        if (!writers.has(f.block)) continue;
        // 部品へ見せるためだけに渡す所(属性の値がその名前そのもの)は数えない
        if (ref.parentPath.isJSXExpressionContainer() && ref.parentPath.parentPath.isJSXAttribute()) break;
        bad.push(`${ref.node.loc.start.line}行 ${name}`); break;
      }
    }
  },
});
console.log('① 書き方');
check('数を保存する・変える関数は、画面の値ではなく控えから読む', bad.length === 0, bad.length ? `${bad.length}か所: ${bad.slice(0, 8).join('・')}` : '');

// ---- ② 動かす ----
const game = loadDyeModule();
const START = { gold: 1000000, breederXp: 5000, breederPoints: 10, ownedItems: { dye_mock: 3, hero_proof: 40, rainbow_psyche: 100000 } };
const SETTER = { setGold: 'gold', setBreederXp: 'breederXp', setBreederPoints: 'breederPoints', setOwnedItems: 'ownedItems', setMasuMons: 'masuMons' };
const REFS = { goldRef: 'gold', breederXpRef: 'breederXp', breederPointsRef: 'breederPoints', ownedItemsRef: 'ownedItems', masuMonsRef: 'masuMons' };
const KEYS = { gold: 'mh_gold', breederXp: 'mh_breeder_xp', breederPoints: 'mh_breeder_points', ownedItems: 'mh_owned_items', masuMons: 'mh_masu_mons' };
const world = (over = {}, masuMons = []) => {
  const state = { ...clone(START), masuMons: clone(masuMons), ...clone(over) };
  const refs = Object.fromEntries(Object.entries(REFS).map(([r, k]) => [r, { current: state[k] }]));
  const store = Object.fromEntries(Object.entries(KEYS).map(([k, key]) => [key, clone(state[k])]));
  const calls = [];
  const w = { state, refs, store, calls, failKeys: new Set() };
  // 画面を描き直した(控えが画面の値にそろう)。前に作られた関数の中の値は変わらない
  w.render = () => { for (const [r, k] of Object.entries(REFS)) refs[r].current = state[k]; };
  // その時点の画面の値を抱えた関数を作る
  w.make = (name, extra = {}) => {
    const code = functions.get(name);
    if (!code) throw new Error(`${name} が見つかりません`);
    const env = { ...Object.fromEntries(Object.keys(KEYS).map((k) => [k, state[k]])), ...refs,
      storeGet: async (k, d) => (k in store ? clone(store[k]) : d),
      storeSet: async (k, v) => { if (w.failKeys.has(k)) return false; store[k] = clone(v); return true; }, ...extra };
    for (const [fn, k] of Object.entries(SETTER)) env[fn] = (v) => { state[k] = typeof v === 'function' ? v(state[k]) : v; if (KEYS[k] !== 'mh_masu_mons') refs[Object.keys(REFS).find((r) => REFS[r] === k)].current = state[k]; };
    const idle = (n) => (...a) => { calls.push([n, ...a]); };
    const proxy = new Proxy(env, { has: (t, k) => typeof k === 'string' && k !== 'undefined' && !(k in globalThis && !(k in t)),
      get: (t, k) => (k === Symbol.unscopables ? undefined : k in t ? t[k] : k in game ? game[k] : /Ref$/.test(k) ? (t[k] = { current: null }) : (t[k] = idle(k))) });
    return new Function('env', `with(env){return (${code});}`)(proxy);
  };
  return w;
};
const LOOP_ENV = { RHYTHM_PLAY_RUN_LOOP_SCALE: 1, runMode: 'quick', difficulty: 'normal', slots: [], monsterRosterIds: [], quickClearCounts: {},
  runRewardMultipliers: () => ({ scoreMult: 1, goldMult: 1, xpMult: 1 }), quickLoopRewardMultipliers: () => ({ goldMult: 1, xpMult: 1 }),
  applyQuickXpPolicy: (v) => v, applyQuickDiamondPolicy: (v) => v, applyQuickPsychePolicy: () => 0, clearPsycheReward: () => 0, heroProofShardClearReward: () => 0,
  xpForWavesClearedInMode: () => 224, goldForWavesClearedInMode: () => 2249, bondXpForWavesClearedInMode: () => 0, buildRunBondAwards: () => [], xmasBattleBonusRateAt: () => 1,
  autoRepeatRef: { current: false }, quickRunProgressRef: { current: null }, quickRewardPolicyRunRef: { current: null }, clearCountKey: () => 'x', isQuickMode: () => true, waveHistory: [] };
const saved = (w) => [w.store.mh_gold, w.store.mh_breeder_xp].join('/');

(async () => {
  console.log('② 動かす');
  // 裏の周回のごほうび
  {
    const w = world(); const run = w.make('awardRhythmPlayRunLoops', LOOP_ENV);
    const a = await run(1, 1, { recordQuickClear: false }); w.render(); await run(1, 1, { recordQuickClear: false });
    check('周回のごほうびを続けて2回: 2回ぶん増える', w.store.mh_gold === START.gold + 2 * a.gold && w.store.mh_breeder_xp === START.breederXp + 2 * a.xp && a.gold > 0, saved(w));
  }
  // ほかの入口で増えたあとの、ランのごほうび
  {
    const w = world();
    const late = w.make('awardRhythmPlayRunLoops', LOOP_ENV);
    const run = w.make('awardRunRewards', { ...LOOP_ENV, rewardsAwardedRef: { current: false }, wave: 5, breederLevel: { level: 1 }, mainHero: null, awardProRunQuickLoops: async () => late(1, 1, { recordQuickClear: false }) });
    const gift = { id: 'g1', status: 'unclaimed', createdAt: 1, rewards: [{ type: 'diamond', amount: 11000500 }] };
    w.store.mh_gifts = [gift];
    const claim = w.make('claimGiftIds', { gifts: [gift], giftClaimingRef: { current: false }, missionClaimingRef: { current: false }, ownedProfileFramesRef: { current: [] }, runGiftWrite: (f) => f(),
      normalizeOwnedProfileFrames: () => [], normalizeRhythmEventPoints: (v) => Number(v) || 0, pruneGiftHistory: (g) => g, summarizeClaimedGiftRewards: () => [], RHYTHM_EVENT_POINTS_KEY: 'mh_rhythm_event_points', PROFILE_FRAME_OWNED_KEY: 'mh_profile_frame_owned_v1',
      buildGiftClaim: (g, b) => ({ ok: true, balances: { ...b, gold: b.gold + g.rewards[0].amount }, gift: { ...g, status: 'claimed' } }) });
    const got = await claim(['g1']); w.render();
    check('ギフトのダイヤが入る', !!got && w.store.mh_gold === START.gold + 11000500, w.store.mh_gold);
    await run(4);
    check('ギフトの分・ランの分・周回の分が全部残る',
      w.store.mh_gold === START.gold + 11000500 + 2249 * 2 && w.store.mh_breeder_xp === START.breederXp + 224 * 2, saved(w));
  }
  // 個人杯の出し入れ
  {
    const w = world(); const cup = w.make('cardCupMainItems', { giftClaimingRef: { current: false }, normalizeRhythmEventPoints: (v) => Number(v) || 0, RHYTHM_EVENT_POINTS_KEY: 'mh_rhythm_event_points',
      cardCupItemOf: (i) => ({ main: true, owned: i === 'diamond' ? undefined : i }) });
    for (let i = 0; i < 3; i++) { await cup([{ item: 'diamond', amount: -300000 }]); w.render(); await cup([{ item: 'diamond', amount: 300000 }]); w.render(); }
    check('個人杯の出し入れ: 増減の合計が合う', w.store.mh_gold === START.gold, w.store.mh_gold);
    await cup([{ item: 'hero_proof', amount: -5 }]); w.render(); await cup([{ item: 'hero_proof', amount: 5 }]); w.render();
    await cup([{ item: 'hero_proof', amount: 2 }]); await cup([{ item: 'diamond', amount: 100 }]); await cup([{ item: 'diamond', amount: 100 }]);
    check('個人杯の出し入れを続けたとき: 全部の分が合う', w.store.mh_owned_items.hero_proof === 42 && w.store.mh_gold === START.gold + 200, `${w.store.mh_owned_items.hero_proof}・${w.store.mh_gold}`);
    check('足りないときは何も変えない', (await cup([{ item: 'diamond', amount: -9e9 }])) === false && w.store.mh_gold === START.gold + 200);
  }
  // 神殿・マーケット: ほかで増えたあとに、前に作られた関数で払っても、払った分だけ減る
  {
    const masu = { id: 'm1', baseId: Object.keys(game.ALL_PLAYER_MONSTERS || {})[0], name: 'テスト', bondXp: 1e12, levelCap: 30, rebirthCount: 0 };
    const cost = { ok: true, nextMasu: masu, nextPsyche: 99999, count: 1, total: 1 };
    const fee = 70000;
    const pay = ({ gold }) => ({ ...cost, nextGold: gold - fee });
    const cases = [
      ['限界突破', 'executeMasuBreakthrough', { rebirthSelectedId: 'm1', rebirthProcessingRef: { current: false }, buildMasuBreakthrough: pay }],
      ['超越', 'executeMasuTranscendence', { transcendSelectedId: 'm1', transcendProcessingRef: { current: false }, buildMasuTranscendence: pay, prefersReducedMotion: () => true }],
      ['魂格進化', 'executeMasuSoulRankEvolution', { soulRankSelectedId: 'm1', soulRankProcessingRef: { current: false }, buildMasuSoulRankEvolution: (a) => ({ ...pay(a), next: {}, nextOwnedItems: a.ownedItems }), prefersReducedMotion: () => true }],
      ['お布施', 'executeMasuOffering', { offeringProcessingRef: { current: false }, buildMasuOffering: (a) => ({ ...pay(a), nextOwnedItems: a.ownedItems, reincarnations: 0, breakthroughs: 0 }), Audio_: { se: { levelUp() {} } } }, { masuId: 'm1' }],
      ['転生', 'executeMasuReincarnation', { reincarnateSelectedId: 'm1', reincarnateProcessingRef: { current: false }, buildMasuReincarnationBatch: pay }],
      ['まとめて転生', 'executeMasuReincarnationBulk', { reincarnateProcessingRef: { current: false }, buildMasuReincarnationMulti: (a) => ({ ...pay(a), nextMasuMons: a.masuMons, done: [{ result: { nextMasu: masu } }] }) }, ['m1']],
      ['再生', 'executeMasuRegeneration', { regenerationSelectedId: masu.baseId, regenerationUsed: true, REGENERATION_COST: fee, regenerationProcessingRef: { current: false }, buildRegeneratedMasu: () => masu }],
      ['マーケット', 'buyMarketItem', { marketPurchaseProcessingRef: { current: false }, isMarketItemOwned: () => false, buildMarketItemPurchase: (a) => ({ ok: true, currency: 'diamond', gold: a.gold - fee, ownedItems: a.ownedItems }) }, { id: 'x', type: 'item' }],
    ];
    const wrong = [];
    const timers = globalThis.setTimeout; globalThis.setTimeout = () => 0; // 演出の終わりを待たない
    for (const [label, fn, env, arg] of cases) {
      const w = world({}, [masu]); const act = w.make(fn, env);
      w.state.gold = START.gold + 500000; w.store.mh_gold = w.state.gold; w.render();
      try { await act(arg); } catch (e) { wrong.push(`${label}: ${e.message}`); continue; }
      if (w.store.mh_gold !== START.gold + 500000 - fee || w.state.gold !== w.store.mh_gold) wrong.push(`${label}: ${w.store.mh_gold}`);
    }
    globalThis.setTimeout = timers;
    check(`払う入口${cases.length}つ: あとから増えた分は残り、払った分だけ減る`, wrong.length === 0, wrong.join(' / '));
  }
  // 魂格を引き継ぐ合体で払った物が、画面の数にも入る
  {
    const base = Object.keys(game.ALL_PLAYER_MONSTERS || {})[0];
    const main = { id: 'a', baseId: base, name: '主', bondXp: 0, levelCap: 500, rebirthCount: 35, transcended: true, soulRankStage: 0 };
    const sub = { ...main, id: 'b', name: '副', soulRankStage: 1, levelCap: 600 };
    const w = world({ gold: 90000000 }, [main, sub]);
    const fuse = w.make('executeMasuFusion', { fusionProcessingRef: { current: false }, fusionSubIds: ['b'], fusionMainId: 'a', fusionInheritSoulRank: true, fusionInheritUniqueIds: [], fusionInheritSkillKeys: {}, lockedMasuIds: [] });
    const done = await fuse(false); w.render();
    const left = w.store.mh_owned_items.hero_proof;
    check('魂格を引き継ぐ合体: 払った勇者の証が、画面でも保存でも減ったまま', !!done && left < 40 && w.refs.ownedItemsRef.current.hero_proof === left, `${left}・${w.refs.ownedItemsRef.current.hero_proof}`);
  }
  // 助手のマスモンのチケット・染色
  {
    const w = world({}, [{ id: 'm1', baseId: 'x' }]);
    const env = { _resolveColorTarget: () => true, monsterHasBeforeForm: () => false, Audio_: { se: { tap() {} } } };
    await w.make('useDyeItem', env)('m1', ['red']);
    check('染色: 色が保存でき、1個だけ減る', w.store.mh_owned_items.dye_mock === 2 && !!w.store.mh_masu_mons[0].colors);
    w.failKeys.add('mh_masu_mons'); await w.make('useDyeItem', env)('m1', ['blue']);
    check('染色: 色を保存できないときは減らず、知らせが出る', w.store.mh_owned_items.dye_mock === 2 && w.state.ownedItems.dye_mock === 2 && w.calls.some((c) => c[0] === 'showStorageSaveFailed'));
    const spend = /ASSISTANT_LIFE_LINKS\.ticketSpend=\(itemId\)=>\{([\s\S]*?)\n    \};/.exec(source);
    check('助手のマスモンのチケットは、1回に1枚だけ減らす', !!spend && !/setOwnedItems\(prev/.test(spend[1]));
  }
  // 数の入れ物そのもの
  {
    const code = fs.readFileSync(path.join(PARTS_DIR, '25-storage.jsx'), 'utf8');
    const hook = /const useWalletValue = ([\s\S]*?\n\});/.exec(code)[0];
    let shown = null;
    const use = new Function('useState', 'useRef', `${hook}; return useWalletValue;`)((v) => { shown = v; return [v, (n) => { shown = n; }]; }, (v) => ({ current: v }));
    const [, set, ref] = use(5);
    set((v) => v + 1); set((v) => v + 1); set(ref.current + 10);
    check('変える口を通ると、描き直しを待たずに控えが進む', ref.current === 17 && shown === 17);

    // ---- ③ 保存 ----
    console.log('③ 保存');
    const storage = (room) => {
      const data = {}; const size = () => Object.entries(data).reduce((n, [k, v]) => n + k.length + v.length, 0);
      const box = { room, data };
      box.localStorage = { getItem: (k) => (k in data ? data[k] : null), removeItem: (k) => { delete data[k]; }, setItem: (k, v) => { const old = data[k]; delete data[k]; if (size() + k.length + String(v).length > box.room) { if (old !== undefined) data[k] = old; const e = new Error('full'); e.name = 'QuotaExceededError'; throw e; } data[k] = String(v); } };
      const from = code.indexOf('const storeGet'), start = from < 0 ? 0 : 0, end = code.indexOf('// ===== 数の入れ物');
      box.api = new Function('window', 'localStorage', `${game.__storageHead || ''}${code.slice(start, end)}; return { storeSet, getStorageHealth, probeStorageWritable, retryFailedStorageWrites };`)({ localStorage: box.localStorage }, box.localStorage);
      return box;
    };
    const box = storage(200);
    const big = await box.api.storeSet('mh_masu_mons', 'x'.repeat(500));
    const small = await box.api.storeSet('mh_owned_items', { a: 1 });
    check('大きい保存が入らず、小さい保存が入ったとき、「保存できていない」のまま', big === false && small === true && box.api.getStorageHealth().failures > 0, `failures=${box.api.getStorageHealth().failures}`);
    box.room = 5000;
    const again = await box.api.retryFailedStorageWrites();
    check('空きができたら、書けなかった分を書き直してから直ったとみなす', again === true && box.api.getStorageHealth().failures === 0 && box.data.mh_masu_mons.length > 500);
  }
  // ---- ④ 魂格 ----
  console.log('④ 魂格の引き継ぎ');
  {
    const base = Object.keys(game.ALL_PLAYER_MONSTERS || {})[0];
    const sub = { id: 's', baseId: base, transcended: true, rebirthCount: 35, levelCap: 600, soulRankStage: 1, bondXp: 0 };
    const plan = (main) => game.buildFusionSoulRankInheritancePlan({ main: { id: 'm', baseId: base, bondXp: 0, ...main }, subs: [sub], inherit: true, gold: 9e9, ownedItems: { hero_proof: 999 } });
    const young = plan({ levelCap: 30 }), grown = plan({ levelCap: 500, rebirthCount: 35, transcended: true });
    check('超越していない主へは引き継げず、費用も魂格も動かない', young.eligible === false && young.needsTranscend === true && young.diamondCost === 0 && young.nextMasu.soulRankStage === 0);
    check('超越済みの主へは今までどおり引き継げる', grown.eligible === true && grown.ok === true && grown.nextMasu.soulRankStage === 1 && grown.nextMasu.levelCap === 600);
  }
  const ng = results.filter((x) => !x).length;
  console.log(ng ? `NG: ${ng}件` : `OK: ${results.length}件`);
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error('NG:', e); process.exit(1); });
