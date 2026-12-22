require('../shared-serve'); // :8899 が無ければ立てる
// ダイヤ・ブリーダー経験値・持ち物の数が、本物のゲームの中で「前の数 + もらった分 - 払った分 = 後の数」になるかを見る。
//
//   node tools/market/wallet-screens-browser-check.js
//
// ゲームをそのまま開き、画面のボタンと同じ処理を走らせる。どの入口でも
//   ・続けて素早く押したとき(2回同時に呼ぶ) ・ほかの入口で数が変わったあとに、前の画面が持っていた処理が走ったとき
// を混ぜ、画面の数・保存の数・開き直したあとの数の3つを比べる。
// 配る JS に1行だけ足し(配信の途中で差し込む。ファイルは変えない)、画面の中の処理を名前で呼べるようにしている。
const path = require('path');
const { chromium } = require('playwright');
const { eventStorySeed } = require('../boot/quiet-boot-seed');
const URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${detail === '' ? '' : ' — ' + detail}`); };

const SEED = { gold: 50000000, xp: 5000, items: { rainbow_psyche: 200000, hero_proof: 100, skip_ticket_jo: 5, dye_mock: 3, training_ticket: 4 } };
(async () => {
  const browser = await chromium.launch(require('fs').existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  let hooked = 0;
  await context.route(/\/(game\/60-app|game-system\.compiled)\.js/, async (route) => {
    const res = await route.fetch(); const body = await res.text();
    const mark = /const claimGiftIds\s*=\s*async/;
    if (mark.test(body)) hooked++;
    await route.fulfill({ response: res, body: body.replace(mark, (m) => `window.__APP=(code)=>eval(code);${m}`) });
  });
  await context.route(/supabase\.co/, (r) => r.abort());
  await page.addInitScript((seed) => {
    if (localStorage.getItem('mh_gold')) return; // 開き直したときは仕込まない
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    const masu = (id, baseId, more) => ({ id, baseId, name: id, bondXp: 5e7, colors: [], levelCap: 30, rebirthCount: 0, distAptPoints: 0, distApt: ['C', 'C', 'C', 'C'], statPoints: { hp: 0, atk: 0, def: 0, guts: 0 }, uniqueSkillLevels: { own: 0 }, inheritedUniques: [], fusionHistory: [], createdAt: 1, ...more });
    for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_masu_level_cap_migrated_v1', 'mh_masu_level_cap_compensation_notice_seen_v1']) put(k, true);
    put('mh_breeder_name', '所持数の確かめ'); put('mh_breeder_icon', 'Mocchi');
    put('mh_gold', seed.gold); put('mh_breeder_xp', seed.xp); put('mh_owned_items', seed.items);
    put('mh_masu_mons', [masu('a', 'Mocchi'), masu('b', 'Suezo'), masu('c', 'Golem', { levelCap: 400, rebirthCount: 35 }), masu('d', 'Mocchi', { levelCap: 400, rebirthCount: 35 }), masu('e', 'Suezo'),
      masu('f', 'Golem', { levelCap: 500, rebirthCount: 35, transcended: true, bondXp: 1e12 }), masu('g', 'Mocchi', { levelCap: 600, rebirthCount: 35, transcended: true, soulRankStage: 1 }), masu('h', 'Suezo', { levelCap: 500, rebirthCount: 35, transcended: true })]);
    const later = new Date(Date.now() + 9e8).toISOString(), now = new Date().toISOString();
    put('mh_gifts', [1, 2, 3].map((n) => ({ id: `t${n}`, title: '確かめ', createdAt: now, expiresAt: later, claimedAt: null, rewards: [{ type: 'diamond', amount: 11000500 }, { type: 'breederXp', amount: 300 }] })));
  }, SEED);
  await page.addInitScript(eventStorySeed({ except: ['login_bonus'] }));
  const boot = async () => {
    await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await page.waitForFunction(() => !!document.querySelector('button[aria-label="トップ画面へ進む"]'), null, { timeout: 40000 });
    await page.evaluate(() => document.querySelector('button[aria-label="トップ画面へ進む"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
    await page.waitForFunction(() => window.__APP && window.__APP('dataLoaded') && window.__APP('gameState') === 'HOME', null, { timeout: 40000 });
    await page.waitForTimeout(1500);
  };
  const app = (code) => page.evaluate((c) => window.__APP(c), code);
  // body は (g) => … の文字列。g(名前) はいまの画面が持っている処理や値、old は op の前に取っておいた物
  const op = (body) => page.evaluate((c) => (0, eval)(`(async()=>{const g=(n)=>window.__APP(n),wait=(ms)=>new Promise(r=>setTimeout(r,ms));${c}})()`), body);
  const wallet = () => page.evaluate(() => { const r = (k) => JSON.parse(localStorage.getItem(k)); return { shown: { gold: window.__APP('gold'), xp: window.__APP('breederXp'), items: window.__APP('ownedItems') }, saved: { gold: r('mh_gold'), xp: r('mh_breeder_xp'), items: r('mh_owned_items') } }; });
  const sorted = (o) => JSON.stringify(Object.entries(o).filter(([, v]) => v).sort());
  const same = (w) => w.shown.gold === w.saved.gold && w.shown.xp === w.saved.xp && sorted(w.shown.items) === sorted(w.saved.items);
  // body は動いたぶんの見込み { gold, xp, items:{} } を返す
  const flow = async (name, body) => {
    const before = await wallet();
    let want;
    try { want = await op(body); } catch (e) { check(name, false, String(e.message).slice(0, 200)); return; }
    await page.waitForTimeout(500);
    const after = await wallet();
    const items = { ...before.saved.items }; for (const [k, v] of Object.entries((want && want.items) || {})) items[k] = (items[k] || 0) + v;
    const gold = after.saved.gold - before.saved.gold, xp = after.saved.xp - before.saved.xp;
    const ok = !!want && gold === (want.gold || 0) && xp === (want.xp || 0) && sorted(items) === sorted(after.saved.items) && same(after) && (want.gold || want.xp || Object.keys(want.items || {}).length > 0);
    check(name, ok, ok ? `ダイヤ ${gold >= 0 ? '+' : ''}${gold.toLocaleString()}・経験値 +${xp}` : JSON.stringify({ 見込み: want, 動いた数: { gold, xp }, 画面と保存が同じ: same(after), 持ち物: sorted(items) === sorted(after.saved.items) ? '同じ' : [sorted(items), sorted(after.saved.items)] }).slice(0, 900));
  };
  try {
    await boot();
    check('画面の中の処理を呼べる', hooked >= 1);
    const REWARD = `const sum=(gifts)=>{const o={gold:0,xp:0,items:{}};const b={gold:0,breederPoints:0,ownedItems:{},breederXp:0,ownedProfileFrames:[],beatPoints:0,cardPackTickets:0};let c=b;for(const x of gifts){const r=buildGiftClaim(x,c,Date.now());if(r.ok)c=r.balances;}return {gold:c.gold,xp:c.breederXp,items:c.ownedItems};};`;
    const PICK = (code, wait = 400) => `${code};await wait(${wait});`;

    await flow('ギフト1件を続けて2回押す(1回ぶんだけ入る)', `const f=g('claimGiftIds');await Promise.all([f(['t1']),f(['t1'])]);return {gold:11000500,xp:300};`);
    await flow('ギフトの画面で「全て受け取る」(ログインボーナスも)', `${REWARD}g('setGameState')('GIFT_BOX');await wait(600);const list=JSON.parse(localStorage.mh_gifts).filter(x=>!x.claimedAt);const want=sum(list);const b=document.querySelector('[data-gift-claim-all]');b.click();b.click();await wait(900);return want;`);
    await flow('ミッションの受け取り', `${REWARD}const d=MISSION_DEFS.daily.slice(0,3);const before=JSON.parse(localStorage.mh_missions||'null');const st=normalizeMissions(g('missions'));for(const m of d)for(const k of ['daily','progressDaily'])if(st[k]&&typeof st[k]==='object')st[k][m.key||m.metric||m.id]=9999;g('setMissions')(st);await wait(400);const list=['daily','weekly','monthly'].flatMap(t=>missionClaimableList(normalizeMissions(g('missions')),t).map(m=>[t,m]));if(!list.length)throw new Error('受け取れるミッションを用意できない');const had=new Set(JSON.parse(localStorage.mh_gifts).map(x=>x.id));const [t,m]=list[0];const f=g('claimMission');await Promise.all([f(t,m),f(t,m)]);await wait(500);const fresh=JSON.parse(localStorage.mh_gifts).filter(x=>!had.has(x.id));return sum(fresh.map(x=>({...x,claimedAt:null})));`);
    await flow('マーケットで買う(続けて2回押すと1回ぶん)', `const it=BREEDER_MARKET_ITEMS.find(i=>i.type==='item'&&i.available!==false&&buildMarketItemPurchase({item:i,gold:9e12,breederPoints:9e6,ownedItems:{},quantity:1}).currency==='diamond');const p=buildMarketItemPurchase({item:it,gold:1e12,breederPoints:0,ownedItems:{},quantity:2});const f=g('buyMarketItem');await Promise.all([f(it,2),f(it,2)]);return {gold:p.gold-1e12,items:{[it.id]:2}};`);
    await flow('マーケット: ほかで増えたあとに、前の画面の処理で買う', `const it=BREEDER_MARKET_ITEMS.find(i=>i.type==='item'&&i.available!==false&&buildMarketItemPurchase({item:i,gold:9e12,breederPoints:9e6,ownedItems:{},quantity:1}).currency==='diamond');const p=buildMarketItemPurchase({item:it,gold:1e12,breederPoints:0,ownedItems:{},quantity:1});const f=g('buyMarketItem');await g('cardCupMainItems')([{item:'diamond',amount:777}]);await wait(200);await f(it,1);return {gold:p.gold-1e12+777,items:{[it.id]:1}};`);
    await flow('限界突破', PICK(`g('setGameState')('MASU_REBIRTH');g('setRebirthSelectedId')('a');g('setRebirthSkillKey')('')`) + `const m=g('getMasuMon')('a');const r=buildMasuBreakthrough({masu:m,skillKey:'',gold:1e12,psycheOwned:1e9});const f=g('executeMasuBreakthrough');await Promise.all([f(),f()]);return {gold:r.nextGold-1e12,items:{rainbow_psyche:r.nextPsyche-1e9}};`);
    await flow('合体(限界突破つき)', PICK(`g('setGameState')('MASU_FUSION');g('setFusionMainId')('b');g('setFusionSubIds')(['e']);g('setFusionInheritSoulRank')(false)`) + `const [m,s]=[g('getMasuMon')('b'),g('getMasuMon')('e')];const x=buildFusionDiamondSummary({masu:normalizeMasuProgression(m),fusionXp:cappedBondXp(s),gold:1e12,psycheOwned:1e9,mainLevel:masuBondLevelInfo(m).level,subLevel:masuBondLevelInfo(s).level,inheritCount:0});const f=g('executeMasuFusion');const r=await f(true);await f(true);if(!r)throw new Error('合体できない');return {gold:x.diamondAfter-1e12,items:{rainbow_psyche:x.breakthroughPlan.nextPsyche-1e9}};`);
    await flow('合体(魂格を引き継ぐ)', PICK(`g('resetFusionFlow')();g('setFusionMainId')('h');g('setFusionSubIds')(['g']);g('setFusionInheritSoulRank')(true)`) + `const r=await g('executeMasuFusion')(false);if(!r)throw new Error('合体できない');return {gold:-5000000,items:{hero_proof:-20}};`);
    await flow('転生', PICK(`g('setGameState')('MASU_REINCARNATE');g('setReincarnateSelectedId')('c');g('setReincarnateSkillKey')('');g('setReincarnateTimes')(1)`) + `const m=g('getMasuMon')('c');const r=buildMasuReincarnationBatch({masu:m,skillKey:'',gold:1e12,lockedIds:[],count:1});if(!r.ok)throw new Error(r.reason);const f=g('executeMasuReincarnation');await Promise.all([f(),f()]);return {gold:r.nextGold-1e12};`);
    await flow('お布施', `g('setGameState')('MASU_OFFERING');await wait(300);const a={masuId:'a',mode:'diamonds',amount:12345,autoBreakthrough:true};const own=g('ownedItemsRef').current;const p=buildMasuOffering({masu:g('getMasuMon')('a'),gold:1e12,ownedItems:own,lockedIds:[],...a});if(!p.ok)throw new Error(p.reason);const f=g('executeMasuOffering');await Promise.all([f(a),f(a)]);const items={};for(const k in p.nextOwnedItems)if(p.nextOwnedItems[k]!==(own[k]||0))items[k]=p.nextOwnedItems[k]-(own[k]||0);return {gold:p.nextGold-1e12,items};`);
    await flow('超越', PICK(`g('setGameState')('MASU_TRANSCENDENCE');g('setTranscendSelectedId')('d')`, 4600) + `const f=g('executeMasuTranscendence');await Promise.all([f(),f()]);return {gold:-TRANSCEND_DIAMOND_COST,items:{rainbow_psyche:-TRANSCEND_PSYCHE_COST}};`);
    await flow('魂格進化', PICK(`g('setGameState')('MASU_SOUL_RANK');g('setSoulRankSelectedId')('f')`) + `const f=g('executeMasuSoulRankEvolution');await Promise.all([f(),f()]);return {gold:-5000000,items:{hero_proof:-20}};`);
    await flow('個人杯: 参加して取り消すのを3回', `const f=g('cardCupMainItems');for(let i=0;i<3;i++){await f([{item:'diamond',amount:-300000}]);await f([{item:'diamond',amount:300000}]);await wait(120);}await f([{item:'diamond',amount:11}]);return {gold:11};`);
    await flow('染色', `const f=g('useDyeItem');const c=Object.keys(MASU_COLOR_TARGET)[0];await f('a',[c]);return {items:{dye_mock:-1}};`);
    const LOOP = `const loops=(f)=>f(2,1,{recordQuickClear:false,countLoopProgress:false,rewardDifficulty:'Normal',rewardMode:'quick',bondHeroMasuId:'a',bondParticipantMasuIds:[]});`;
    await flow('カード1戦・1曲ぶんの周回: 前の画面の処理が、ギフトの分のあとに走る', `${LOOP}const late=g('awardRhythmPlayRunLoops');await g('cardCupMainItems')([{item:'diamond',amount:5000}]);await wait(200);const a=await loops(late);const b=await loops(late);const it={};if(a.psyche)it.rainbow_psyche=a.psyche+b.psyche;if(a.shard)it.hero_proof_shard=a.shard+b.shard;return {gold:5000+a.gold+b.gold,xp:a.xp+b.xp,items:it};`);
    await flow('プロの結果: ランの分とクイックの分が両方入る', `g('setGameState')('HOME');g('setRunMode')('pro');g('setWave')(6);g('setQuickClearCounts')(Object.fromEntries(Object.keys(DIFFICULTY_SETTINGS).map(k=>[k,9])));g('setAutoSettings')({...g('autoSettings'),quickRun:{heroRosterEntry:'masu:a',distance:0,difficulty:'Normal',autoStart:false}});g('setDifficulty')('Hard');await wait(400);g('rewardsAwardedRef').current=false;const f=g('awardRunRewards');await g('cardCupMainItems')([{item:'diamond',amount:900}]);await wait(200);await f(5);await wait(400);const s=g('finalRewardSummary'),q=s.proQuickAward;window.__pro=!!q;const it={};if(q&&q.psyche)it.rainbow_psyche=q.psyche;if(q&&q.shard)it.hero_proof_shard=q.shard;return {gold:900+(s.goldAfter-s.goldBefore)+(q?q.gold:0),xp:s.breederXpGain+(q?q.xp:0),items:it};`);
    check('プロの結果に、クイックの分が実際に付いた', await page.evaluate(() => window.__pro));
    await flow('スキップチケット2枚(続けて2回押す)', `g('setRunMode')('quick');g('setBattleMode')('quick');g('setQuickRewardPolicy')&&0;const id='skip_ticket_jo';const d=Object.keys(SKIP_TICKETS).find(k=>SKIP_TICKETS[k]===id);g('setSkipFlow')({difficulty:d,itemId:id,hero:ALL_PLAYER_MONSTERS.Mocchi,allies:[],count:2});await wait(300);const f=g('executeBattleSkip');await Promise.all([f(),f()]);await wait(300);const x=DIFFICULTY_SETTINGS[d];return {gold:goldForWavesCleared(10,x.gold||1)*2,xp:xpForWavesCleared(10,x.score||1)*2,items:{[id]:-2}};`);

    const last = await wallet();
    check('最後に、画面の数と保存の数が同じ', same(last), `ダイヤ ${last.saved.gold.toLocaleString()}`);
    await boot();
    const again = await wallet();
    check('開き直しても、画面・保存とも同じ数のまま', same(again) && again.saved.gold === last.saved.gold && again.saved.xp === last.saved.xp && sorted(again.saved.items) === sorted(last.saved.items), `ダイヤ ${again.saved.gold.toLocaleString()}`);
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 2).join(' / '));
  } finally { await browser.close(); }
  const ng = results.filter((x) => !x).length;
  console.log(ng ? `NG: ${ng}件` : `OK: ${results.length}件`);
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error('NG:', e); process.exit(1); });
