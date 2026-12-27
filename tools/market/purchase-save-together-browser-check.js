// 買い物と寄付で、払う物と受け取る物が、いつもそろって保存されるかを実ブラウザで確かめる(2026-12-26)。
//
//   node tools/market/purchase-save-together-browser-check.js
//
// 1つしか持てない品(円盤石・アシスト・アイコン・フレーム・着替え)と、神殿の寄付が対象。
//   ① 成立したとき … 値段ぶんだけ減り、その品だけが増える
//   ② 成立しなかったとき … 保存も画面の数も前のまま。変わっていない事が画面の文で分かる
//   ③ 続けて2回呼んでも1回ぶん
//   ⑤ 端末に空きが無い時は何も変わらず、知らせが出る。空いたらそのまま買える
//   ④ 寄付が成立したあとの処理だけ止まったとき、「変わっていません」と出さず、画面の数は寄付の後の数になる
// 道具・ギフト・合体などは wallet-screens-browser-check.js、まとめて保存する関数そのものは masu/save-transaction-check.js
require('../shared-serve'); // :8899 が無ければ立てる
const { passTitle, waitTitle } = require('../boot/pass-boot');
const { quietBootSeed } = require('../boot/quiet-boot-seed');
const { chromium } = require('playwright');
const URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail === '' ? '' : ` — ${detail}`}`); if (!ok) failed++; };
const masu = (id, baseId, bondXp) => ({ id, baseId, name: id, bondXp, colors: [], levelCap: 30, rebirthCount: 0, distAptPoints: 0, distApt: ['C', 'C', 'C', 'C'], statPoints: { hp: 0, atk: 0, def: 0, guts: 0 }, uniqueSkillLevels: { own: 0 }, inheritedUniques: [] });
const KINDS = [
  { name: '円盤石', type: 'disc', money: 'mh_gold', goods: 'mh_unlocked_monsters' },
  { name: 'アシスト', type: 'assist', money: 'mh_gold', goods: 'mh_unlocked_teachings' },
  { name: '着替え', type: 'costume', money: 'mh_gold', goods: 'mh_assistant_costume_owned_v1' },
  { name: 'アイコン', type: 'icon', money: 'mh_breeder_points', goods: 'mh_market_icons' },
  { name: 'フレーム', type: 'frame', money: 'mh_breeder_points', goods: 'mh_profile_frame_owned_v1' },
];

(async () => {
  const browser = await chromium.launch(require('fs').existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await context.route(/supabase\.co/, (r) => r.abort());
    await context.route(/\/(game\/60-app|game-system\.compiled)[^/]*\.js/, async (route) => {
      const res = await route.fetch(); const body = await res.text();
      await route.fulfill({ response: res, body: body.replace(/const claimGiftIds\s*=\s*async/, (m) => `window.__APP=(code)=>eval(code);${m}`) });
    });
    await context.addInitScript((mons) => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_masu_level_cap_migrated_v1', 'mh_masu_level_cap_compensation_notice_seen_v1']) put(k, true);
      put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', '🐣'); put('mh_assistant_selected_v1', 'mua'); put('mh_gold', 5000000); put('mh_breeder_points', 50); put('mh_owned_items', { rainbow_psyche: 10 }); put('mh_masu_mons', mons);
    }, [masu('のこる', 'Mocchi', 5000), masu('送る', 'Suezo', 1755), masu('あとで送る', 'Golem', 1755)]);
    await context.addInitScript(quietBootSeed());
    const page = await context.newPage(); page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000, force: true });
    await waitTitle(page, { timeout: 40000 }); await passTitle(page, { by: 'pointerdown' });
    await page.waitForFunction(() => window.__APP && window.__APP('dataLoaded') && window.__APP('gameState') === 'HOME', null, { timeout: 40000 });
    await page.waitForTimeout(800);
    await page.evaluate(() => { const real = Storage.prototype.setItem; window.__stop = ''; Storage.prototype.setItem = function (k, v) { if (k === window.__stop) throw new DOMException('test', 'QuotaExceededError'); return real.call(this, k, v); }; });
    const stop = (k) => page.evaluate((key) => { window.__stop = key; }, k);
    const app = (code) => page.evaluate((c) => { const v = window.__APP(c); return v === undefined || typeof v === 'function' ? null : JSON.parse(JSON.stringify(v)); }, code);
    const STATE = { mh_gold: 'gold', mh_breeder_points: 'breederPoints', mh_masu_mons: 'masuMons', mh_owned_items: 'ownedItems', mh_unlocked_monsters: 'unlockedMonsterIds', mh_unlocked_teachings: 'unlockedTeachingIds', mh_market_icons: 'ownedMarketIcons', mh_profile_frame_owned_v1: 'ownedProfileFrames', mh_assistant_costume_owned_v1: 'ownedAssistantCostumes' };
    const store = (k) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), k);
    const shown = (k) => app(STATE[k]);
    const buy = (id, type, twice) => page.evaluate(async ([i, t, w]) => {
      const f = window.__APP('buyMarketItem'), item = window.__APP(`BREEDER_MARKET_ITEMS.find(x=>x.id==='${i}'&&x.type==='${t}')`);
      const r = await Promise.all(w ? [f(item), f(item)] : [f(item)]); await new Promise((ok) => setTimeout(ok, 400)); return r;
    }, [id, type, twice]);

    for (const kind of KINDS) {
      const item = await app(`(BREEDER_MARKET_ITEMS.find(i=>i.type==='${kind.type}'&&i.available!==false&&i.shop!==false&&i.cost>0&&!isMarketItemOwned(i)&&(i.type!=='frame'||(s=>!s||s.met)(profileFrameConditionStatus(profileFrameById(i.id),0,'breederPoint'))))||null)`);
      if (!item) { console.log(`--: ${kind.name}は、いま条件なしで買える品が無い`); continue; }
      const money = await store(kind.money), goodsShown = JSON.stringify(await shown(kind.goods));
      for (const key of [kind.money, kind.goods]) {
        await stop(key); const [r] = await buy(item.id, kind.type, false); await stop('');
        const kept = !((await store(kind.goods)) || []).includes(item.id), text = await app('marketExchangeError');
        check(`② ${kind.name}: 成立しなかったら、${key === kind.money ? '受け取り' : '支払い'}も無い`, r === false && (await store(kind.money)) === money && (await shown(kind.money)) === money && kept && JSON.stringify(await shown(kind.goods)) === goodsShown && /保存できませんでした。.+は変わっていません/.test(text), text);
      }
      const had = new Set((await store(kind.goods)) || []);
      const r = await buy(item.id, kind.type, true);
      const added = (await store(kind.goods)).filter((x) => !had.has(x));
      check(`①③ ${kind.name}: 続けて2回でも1回ぶん払い、その品が増える`, r.filter(Boolean).length === 1 && (await store(kind.money)) === money - item.cost && (await shown(kind.money)) === money - item.cost && added.includes(item.id) && (kind.type === 'icon' || added.length === 1), `-${item.cost}`);
    }

    await app("(setGameState('MASU_DONATION'),setDonationSelectedIds(['送る']))"); await page.waitForTimeout(500);
    const keys = ['mh_masu_mons', 'mh_gold', 'mh_owned_items'], snap = async () => JSON.stringify([await Promise.all(keys.map(store)), await Promise.all(keys.map(shown))]), before = await snap();
    const donate = () => page.evaluate(async () => { const f = window.__APP('executeMasuDonation'); await Promise.all([f(), f()]); });
    for (const key of keys) {
      await stop(key); await donate(); await stop(''); await page.waitForTimeout(300);
      check(`② 寄付: 成立しなかったら何も変わらない(${key})`, (await snap()) === before && /変わっていません/.test(await app('donationError')));
    }
    const gold = await store('mh_gold'), gain = await app("donationDiamondValue(cappedBondXp(getMasuMon('送る')))"), psyche = await app("donationPsycheValue(getMasuMon('送る'))");
    await donate(); await page.waitForTimeout(300);
    check('①③ 寄付: 続けて2回でも1体ぶん', (await store('mh_masu_mons')).length === 2 && (await store('mh_gold')) === gold + gain && (await store('mh_owned_items')).rainbow_psyche === 10 + psyche, `+${gain}ダイヤ・プシュケー+${psyche}`);
    // ④ 保存の後に通る編成の組み直しを、わざと止める
    await page.waitForFunction(() => window.__APP('donationResult'), null, { timeout: 8000 });
    await app("(setDonationResult(null),setGameState('MASU_DONATION'),setDonationSelectedIds(['あとで送る']))"); await page.waitForTimeout(500);
    const gold2 = await store('mh_gold');
    await app('(monsterPartySets.rosters=null)'); await donate(); await page.waitForTimeout(300);
    const gold3 = await store('mh_gold'), word = await app('donationError');
    check('④ 寄付: 成立したあとの処理だけ止まったら、済んだ事が分かる文と、後の数が出る', gold3 > gold2 && (await shown('mh_gold')) === gold3 && (await shown('mh_masu_mons')).length === 1 && /寄付は済んでいます/.test(word) && !/変わっていません/.test(word), word);
    // ⑤ 端末に空きが無い
    await app("(setGameState('BREEDER_MARKET'),setGold(5000000))"); await app("storeSet('mh_gold',5000000,false)"); await page.waitForTimeout(500);
    // mh_crash_watch_v1 だけは比べない(落ちた時の様子の記録。買い物と関係なく、時刻を2秒ごとに書き直す)
    const disk = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => k.startsWith('mh_') && k !== 'mh_crash_watch_v1').sort())), extra = () => page.evaluate(() => Object.keys(localStorage).filter((k) => !k.startsWith('mh_') && k !== 'zz_fill').join(','));
    const discs = await app("BREEDER_MARKET_ITEMS.filter(i=>i.type==='disc'&&i.available!==false&&i.shop!==false&&i.cost>0&&!isMarketItemOwned(i)).map(i=>i.id)");
    const fill = () => page.evaluate(() => { for (let n = 1 << 22; n >= 1; n >>= 1) { try { for (;;) localStorage.setItem('zz_fill', (localStorage.getItem('zz_fill') || '') + 'x'.repeat(n)); } catch (_) {} } });
    const extra0 = await extra(); await fill();
    const d0 = await disk(), g0 = await shown('mh_gold'); const [rFull] = await buy(discs[0], 'disc', false);
    const d1 = await disk(), was = new Map(JSON.parse(d0)), now = new Map(JSON.parse(d1)), moved = [...new Set([...was.keys(), ...now.keys()])].filter((k) => was.get(k) !== now.get(k));
    check('⑤ 空きが無い時の買い物: 成立せず、端末の保存も画面の数も前のまま', rFull === false && d1 === d0 && await shown('mh_gold') === g0, `${rFull} ${moved.join(' ')}`);
    check('⑤ 空きが無い時: 画面の文と、空きを作る知らせがすぐ出る', !!(await app('marketExchangeError')) && await page.locator('[data-storage-trouble]').waitFor({ timeout: 3000 }).then(() => true, () => false));
    await page.evaluate(() => localStorage.removeItem('zz_fill')); const [rBack] = await buy(discs[0], 'disc', false);
    check('⑤ 空いたら、同じ品がそのまま買える。余分なキーも残らない', rBack === true && (await store('mh_unlocked_monsters')).includes(discs[0]) && await extra() === extra0, `${rBack} ${await extra()}`);
  } catch (e) { check('最後まで進める', false, String(e.message).slice(0, 300)); }
  check('画面のエラーが無い', errors.length === 0, errors.slice(0, 2).join(' / '));
  await browser.close();
  console.log(failed ? `\n${failed}件NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
