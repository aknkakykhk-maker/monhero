#!/usr/bin/env node
// 「押したのに思ったとおりにならない」を防ぐ所の見張り(2026-12-22)。
//   node tools/masu/item-temple-guard-check.js     写真も撮るときは OUT=<置き場>
//   ① 計算: チケットは上限に届く枚数まで / 合体の端数 / リセットで戻る数 / お布施の近道が1周ずつの計算と同じ
//   ② 本物のゲーム: チケット・お布施・転生・合体・アイテム・交換所・マルチの結果
require('../shared-serve');
const fs = require('fs'), path = require('path'), vm = require('vm');
const { chromium } = require('playwright');
const { loadDyeModule } = require('../harness');
const { eventStorySeed } = require('../boot/quiet-boot-seed');
const ROOT = path.resolve(__dirname, '../..');
const api = loadDyeModule();
const T = api.totalBondXpForLevel;
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${detail === '' ? '' : ' — ' + detail}`); };
const mk = (id, o) => ({ id, baseId: 'Mocchi', name: id, bondXp: T(30), colors: [], levelCap: 30, rebirthCount: 0, reincarnateCount: 0, distAptPoints: 0, distApt: ['C', 'C', 'C', 'C'], statPoints: { hp: 0, atk: 0, def: 0, guts: 0 }, uniqueSkillLevels: { own: 0 }, inheritedUniques: [], fusionHistory: [], createdAt: 1, ...o });

console.log('① 計算');
{
  const cap = mk('a'), near = mk('b', { bondXp: T(30) - 40 });
  check('チケット: 上限なら0枚、残り40なら15ずつで3枚まで', api.bondXpTicketsToCap(cap, 15) === 0 && api.bondXpTicketsToCap(near, 15) === 3 && api.applyBondXpGain(near, 45).xpGain === 40);
  const main = mk('c', { bondXp: T(29) });
  const plan = (xp) => api.buildFusionBreakthroughPlan({ masu: main, fusionXp: xp, gold: 1e8, psycheOwned: 999 });
  const edge = plan(T(40) - T(29) + 100), mid = plan(T(38) - T(29) + 10);
  check('合体: 突破したあとの上限ちょうどに届いたときだけ、入らない量が出る', edge.levelCap === 40 && edge.wastedXp === 100 && mid.wastedXp === 0, `${edge.wastedXp} / ${mid.wastedXp}`);
  check('合体: 出す量は、実際に合体したときの差と同じ', T(29) + (T(40) - T(29) + 100) - api.applyBondXpGain(edge.nextMasu, T(40) - T(29) + 100).masu.bondXp === edge.wastedXp);
  // お布施の近道: 元の「1周ずつ」の計算(近道を外した同じ関数)と、全部の項目が同じ
  const src = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/11-masu-progression.jsx'), 'utf8');
  const load = (code) => { const sb = { console, BREEDER_MARKET_ITEMS: [], ALL_PLAYER_MONSTERS: { Mocchi: { id: 'Mocchi', distAptitude: ['C', 'C', 'C', 'C'], baseHp: 10, baseAtk: 10, baseDef: 10, baseGuts: 10 } } }; vm.createContext(sb); vm.runInContext(`${code}\nthis.b=buildMasuOffering;`, sb); return sb.b; };
  const slowSrc = src.replace('let prev = null, prevDelta = null, skipped = false;', 'let prev = null, prevDelta = null, skipped = true;');
  const fast = load(src), slow = load(slowSrc);
  let same = 0, all = 0;
  for (const [levelCap, rebirthCount] of [[100, 14], [250, 44]]) for (const lv of [1, 90, 100, levelCap]) for (const gold of [2e4, 3333333, 2e7]) for (const amount of [1, 5, 40, 1e9]) for (const auto of [false, true]) {
    const arg = { masu: mk('m', { bondXp: T(lv) + 17, levelCap, rebirthCount }), gold, ownedItems: { rainbow_psyche: auto ? 300 : 0 }, mode: 'reincarnate', amount, autoBreakthrough: auto };
    all += 1; if (JSON.stringify(fast(arg)) === JSON.stringify(slow(arg))) same += 1;
  }
  const at = Date.now(), big = fast({ masu: mk('m', { bondXp: T(100), levelCap: 200, rebirthCount: 34 }), gold: 6.7e9, ownedItems: {}, mode: 'reincarnate', amount: 1e9 }), ms = Date.now() - at;
  check('お布施: 近道をしても、1周ずつ数えたときと同じ答え', slowSrc !== src && same === all, `${same}/${all}`);
  check('お布施: ダイヤ67億でも、すぐ数え終わる', big.reincarnations > 1000 && ms < 1000, `${big.reincarnations}回・${ms}ms`);
}

(async () => {
  console.log('② 本物のゲーム');
  const inherited = { ...api.ALL_PLAYER_MONSTERS.Suezo.unique, monId: 'Suezo', inheritedUniqueId: 'inh-check' };
  const masus = [mk('上限の子'), mk('転生の子', { baseId: 'Golem', bondXp: T(150) + 300, levelCap: 200, rebirthCount: 14 }), mk('主', { baseId: 'Suezo', bondXp: T(29) }),
    mk('副', { baseId: 'Tiger', bondXp: T(40) - T(29) + 100, levelCap: 600, rebirthCount: 35, transcended: true, soulRankStage: 1, transcendPoints: 3, soulBonusPoints: 4 }),
    mk('お布施の子', { baseId: 'Golem', bondXp: T(90), levelCap: 100, rebirthCount: 7 }), mk('もう少しの子', { bondXp: T(30) - 40 }),
    mk('振った子', { uniqueSkillLevels: { own: 7, 'inh:0': 4, 'inhId:inh-check': 4 }, inheritedUniques: [inherited] })];
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  try {
    const context = await browser.newContext({ viewport: { width: Number(process.env.W) || 390, height: Number(process.env.H) || 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block' });
    await context.route(/\/(game\/60-app|game-system\.compiled)\.js/, async (route) => { const res = await route.fetch(); await route.fulfill({ response: res, body: (await res.text()).replace(/const claimGiftIds\s*=\s*async/, (m) => `window.__APP=(code)=>eval(code);${m}`) }); });
    await context.route(/supabase\.co/, (r) => (/card_cup_prize_items_list/.test(r.request().url())
      ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }, body: JSON.stringify([{ item: 'diamond' }, { item: 'beatPoint' }]) }) : r.abort()));
    await context.addInitScript(({ masus }) => {
      const set = Storage.prototype.setItem; window.__full = '';
      Storage.prototype.setItem = function (k, v) { if (window.__full && k === window.__full) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, k, v); };
      if (localStorage.getItem('mh_gold')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1', 'mh_masu_migrated', 'mh_masu_level_cap_migrated_v1', 'mh_inherited_unique_level_compensation_v1']) put(k, true);
      put('mh_breeder_name', '確かめ'); put('mh_breeder_icon', 'Mocchi'); put('mh_gold', 20000); put('mh_masu_mons', masus); put('mh_rhythm_event_points_v1', 90000);
      put('mh_owned_items', { training_ticket: 30, unique_skill_reset_ticket: 2, bond_reset_scroll: 1, life_cure: 1, furn_sofa: 1, rainbow_psyche: 200 });
    }, { masus });
    await context.addInitScript(eventStorySeed());
    const page = await context.newPage();
    await page.goto(process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html', { waitUntil: 'load', timeout: 60000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await page.waitForFunction(() => !!document.querySelector('button[aria-label="トップ画面へ進む"]'), null, { timeout: 40000 });
    await page.evaluate(() => document.querySelector('button[aria-label="トップ画面へ進む"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
    await page.waitForFunction(() => window.__APP && window.__APP('dataLoaded') === true && window.__APP('bootPhase') === 'GAME', null, { timeout: 60000 });
    await page.waitForTimeout(1500);
    const run = async (code) => { await page.evaluate((c) => { window.__APP(`setLoginBonusPopup(null);setDailyMasuAdvice(null);setUpdateGuideQueue([]);${c}`); }, code); await page.waitForTimeout(450); };
    const text = (sel) => page.evaluate((s) => (document.querySelector(s) || {}).innerText || '', sel);
    const button = (re) => page.evaluate((r) => { const b = [...document.querySelectorAll('button')].filter((x) => x.offsetParent && new RegExp(r).test(x.innerText)).pop(); return b ? { text: b.innerText, off: b.disabled } : null; }, re);
    const press = async (re, sel = 'button') => { await page.evaluate(({ re, sel }) => { const b = [...document.querySelectorAll(sel)].filter((x) => new RegExp(re).test(x.innerText)).pop(); if (!b) throw new Error(`ボタンなし ${re}`); b.click(); }, { re, sel }); await page.waitForTimeout(450); };
    const saved = () => page.evaluate(() => ({ masu: JSON.parse(localStorage.getItem('mh_masu_mons')), items: JSON.parse(localStorage.getItem('mh_owned_items')), gold: JSON.parse(localStorage.getItem('mh_gold')) }));
    const of = (s, id) => s.masu.find((m) => m.id === id);
    const shot = async (name) => { if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/${name}.png` }); };

    await run("setGameState('ITEM_INVENTORY');setXpTicketUse({itemId:'training_ticket',masuId:'上限の子',count:10})");
    const capText = await text('[data-xp-ticket-cap]'), capBtn = await button('枚 使う');
    check('チケット: 上限の子には使えず、理由が出る', /経験値は入りません/.test(capText) && capBtn && capBtn.off, `${capText} / ${JSON.stringify(capBtn)}`);
    await run("setXpTicketUse({itemId:'training_ticket',masuId:'もう少しの子',count:10})");
    await press('枚 使う'); await page.waitForTimeout(500);
    let s = await saved();
    check('チケット: 10枚と頼んでも、上限に届く3枚だけ使う', s.items.training_ticket === 27 && of(s, 'もう少しの子').bondXp === T(30), `残り${s.items.training_ticket}`);
    await run('setXpTicketUse(null)');

    // マスモンと持ち物はそろって保存する。片方が書けなければ両方元のまま
    const confirmText = await page.evaluate(async () => { window.__APP("setGameState('MASU_MONS');setMasuMonDetail(getMasuMon('振った子'))"); return ''; });
    const reset = await page.evaluate(() => { const r = buildUniqueSkillPointReset(window.__APP('getMasuMon')('振った子')); return r && { all: r.refundedPoints, level: r.refundedLevelPoints }; });
    await page.waitForTimeout(700);
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => /固有技Pをリセット/.test(x.innerText)).pop(); if (b) b.click(); });
    await page.waitForTimeout(400);
    const ask = await page.evaluate(() => { const q = window.__APP('confirmRequest'); return q ? q.message : ''; });
    check('リセット券: 確認に出る数が、返る数と同じ(古い引き継ぎの記録を二重に数えない)', reset && reset.level === 11 && ask.includes(`${reset.level}ポイント`), `${JSON.stringify(reset)} / ${ask.slice(0, 40)}${confirmText}`);
    const failed = await page.evaluate(async () => { window.__APP('confirmRequest') && window.__APP('confirmRequest').resolve(false); window.__APP('setConfirmRequest(null)'); window.__full = 'mh_owned_items'; const r = await window.__APP('useUniqueSkillResetTicket')('振った子'); window.__full = ''; return r; });
    s = await saved();
    check('リセット券: 片方が書けないときは、券もマスモンも元のまま', !failed && s.items.unique_skill_reset_ticket === 2 && of(s, '振った子').uniqueSkillLevels.own === 7);
    await page.evaluate(async () => { await Promise.all([window.__APP('useUniqueSkillResetTicket')('振った子'), window.__APP('useUniqueSkillResetTicket')('振った子')]); });
    s = await saved();
    check('リセット券: 続けて2回押しても、1枚だけ減って11ポイント戻る', s.items.unique_skill_reset_ticket === 1 && of(s, '振った子').uniqueSkillPoints === 11, `${s.items.unique_skill_reset_ticket}枚・${of(s, '振った子').uniqueSkillPoints}P`);

    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => /^[✖×✕]$/.test((x.innerText || '').trim())).pop(); if (b) b.click(); }); // 保存できなかった知らせを閉じる
    await run("setMasuMonDetail(null);setGold(20000);setGameState('MASU_OFFERING')"); await press('お布施の子'); await press('転生', '[role=tab]');
    const offer = await button('お布施する');
    check('お布施: 1回も転生できないときは押せず、理由が出る', offer && offer.off && /1回も転生できません/.test(await text('[data-offering-no-reincarnate]')));
    await press('ダイヤ指定', '[role=tab]'); await press('MAX');
    check('お布施: ほかの選び方では、これまでどおり押せる', (await button('お布施する')).off === false);

    await run("setGameState('MASU_REINCARNATE');setReincarnateSelectedId('転生の子')");
    check('転生: 次のLvまで貯めた経験値が消えると出る', /経験値 300 は消えます/.test(await text('[data-reincarnate-lost-xp]')), await text('[data-reincarnate-lost-xp]'));
    await run("setReincarnateSelectedId(null);setGold(90000000);setGameState('MASU_FUSION');setFusionMainId('主');setFusionSubId('副');setFusionSubIds(['副']);setFusionStep('confirm')");
    const lost = [await text('[data-fusion-break-wasted]'), await text('[data-fusion-lost-transcend]'), await text('[data-fusion-lost-crystals]')];
    check('合体: 入らない経験値・消える超越P・消える結晶が出る', /100 XP/.test(lost[0]) && /超越P 3/.test(lost[1]) && /結晶 4個/.test(lost[2]) && /魂格再編の書/.test(lost[2]), lost.join(' / ').replace(/\n/g, ' '));

    await run("setGameState('ITEM_INVENTORY')");
    const uses = await page.evaluate(() => [...document.querySelectorAll('[data-assistant-life-item-use]')].map((b) => b.dataset.assistantLifeItemUse));
    check('アイテム: 家具と特別な治療の「使う」は、助手ライフを開くボタン', uses.includes('life_cure') && uses.includes('furn_sofa'), uses.join());

    const box = async (code) => { await page.evaluate((c) => { const old = document.getElementById('t-box'); if (old) old.remove(); const d = document.createElement('div'); d.id = 't-box'; d.style.cssText = 'position:fixed;inset:0;z-index:70000;background:#020617'; document.body.appendChild(d); window.__root = ReactDOM.createRoot(d); (0, eval)(c); }, code); await page.waitForTimeout(700); };
    await box('window.__root.render(React.createElement(MonsucCarryShop,{onClose(){}}))');
    await page.evaluate(() => document.querySelector('#t-box [data-monsuc-shop-offer="herb"] button').click()); await page.waitForTimeout(400);
    const max = await button('MAX');
    await press('MAX'); await press('^交換する$'); await page.waitForTimeout(600);
    const herb = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_monsuc_meta_v1')).items.herb);
    check('交換所: 選べるのは持てる数まで。選んだ数がそのまま買える', max && /999/.test(max.text) && herb === 999, `${max && max.text} → ${herb}個`);

    // マルチの結果: 本体の部品へ、確かめ待ちの試合を渡す
    await box(`(() => {
      const room = { ...CARD_PVP.get(), phase: 'over', code: 'ABCD', match: 'm1', me: { id: 'a', name: '確かめ', icon: '🙂' }, foe: { id: 'b', name: 'あいて', icon: '🙂' },
        result: { outcome: 'win', reward: 'win', forced: false, reason: '', facts: {}, verify: 'wait', why: '', rewarded: false } };
      const subs = new Set(); window.__pvp = { room, left: 0, paid: 0, set(p) { this.room = { ...this.room, ...p }; subs.forEach((f) => f(this.room)); } };
      CARD_PVP.get = () => window.__pvp.room; CARD_PVP.subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
      CARD_PVP.leave = () => { window.__pvp.left += 1; window.__pvp.set({ phase: 'idle', result: null }); }; CARD_PVP.report = async () => null;
      CARD_PVP.markRewarded = (got) => { const r = window.__pvp.room.result; if (r) window.__pvp.set({ result: { ...r, rewarded: true, got } }); };
      window.__root.render(React.createElement(CardPvpLobby, { deck: null, onStart() {}, onBack() {}, onReward: async () => { window.__pvp.paid += 1; return { point: 1600, saved: true }; } }));
    })()`);
    await shot('pvp-wait');
    await page.evaluate(() => document.querySelector('#t-box [data-card-pvp-leave]').click()); await page.waitForTimeout(400);
    const waiting = await page.evaluate(() => ({ left: window.__pvp.left, label: document.querySelector('#t-box [data-card-pvp-leave]').innerText }));
    await shot('pvp-pressed');
    check('マルチ: 確かめのあいだに「部屋を出る」を押しても、すぐには出ない', waiting.left === 0 && /ごほうび/.test(waiting.label), JSON.stringify(waiting));
    await page.evaluate(() => window.__pvp.set({ result: { ...window.__pvp.room.result, verify: 'ok' } })); await page.waitForTimeout(700);
    const done = await page.evaluate(() => ({ left: window.__pvp.left, paid: window.__pvp.paid }));
    check('マルチ: 確かめが済んだら、ごほうびを1回渡してから部屋を出る', done.left === 1 && done.paid === 1, JSON.stringify(done));

    await box(`window.__root.render(React.createElement(CardCupPrizePanel, { c: { id: 1, hostId: 'a', max: 8, status: 'entry', entryUntil: Date.now() + 1e7, name: '確かめ杯' }, v: { entries: [], me: null }, now: Date.now(), selfId: 'a', reload: async () => {},
      prize: { fee: null, split: [70, 30], pool: [], givers: [], hosts: [], me: { host: true, invited: false, claimed: false }, code: null, payouts: null },
      getAdapters: async () => ({ owner: 'a', key: 'k', name: 'a', icon: null, have: { main: { gold: 5000, beat: 300, items: {} }, card: null } }) }))`);
    const give = await page.evaluate(async () => { const b = document.querySelector('#t-box [data-card-cup-give-item]'); if (!b) return null; b.click(); await new Promise((r) => setTimeout(r, 300)); const one = document.querySelector('[data-card-cup-give-amount]').value; const all = document.querySelector('[data-card-cup-give-all]'); return { one, all: !!all }; });
    if (give) { await shot('cup-one'); await page.evaluate(() => document.querySelector('[data-card-cup-give-all]').click()); await page.waitForTimeout(300); give.after = await page.evaluate(() => document.querySelector('[data-card-cup-give-amount]').value); }
    check('個人杯: 出す物を選ぶと、はじめの数は1。「全部」で持っている数になる', give && give.one === '1' && Number(give.after) > 1, JSON.stringify(give));
  } finally { await browser.close(); }
  const ng = results.filter((x) => !x).length;
  console.log(ng ? `NG: ${ng}件` : `OK: ${results.length}件`);
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error('NG:', e); process.exit(1); });
