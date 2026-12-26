// 神殿の見積もりが、実際の結果と同じかを実ブラウザで確かめる(2026-12-26)。
//
//   node tools/masu/temple-quote-browser-check.js
//
//   ① 合体: 「通常合体」と「限界突破して合体」が並び、到達Lv・入る経験値・失う経験値・使うダイヤが、押した結果と同じ
//   ② 合体: 上限を少し超えるだけで限界突破を選べないとき、次のLvまであといくつ要るかが出る
//   ③ 転生: 2回まとめて選ぶと、固有技のLv・固有技ポイント・転生ぶんの強化ポイントが2回ぶんで出る
//   ④ お布施: 未入力のとき、お布施後の所持が0にならない。レベルを上げられないときは「+0」と理由が出る
//   ⑤ 数の欄が空・0 のまま「転生する」「お布施する」を押しても決まらない
// 計算そのもの(止まった理由の書き分けなど)は offering-check.js
require('../shared-serve'); // :8899 が無ければ立てる
const { passTitle, waitTitle } = require('../boot/pass-boot');
const { quietBootSeed } = require('../boot/quiet-boot-seed');
const { chromium } = require('playwright');
const URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail === '' ? '' : ` — ${detail}`}`); if (!ok) failed++; };
const masu = (id, baseId, more) => ({ id, baseId, name: id, bondXp: 0, colors: [], levelCap: 30, rebirthCount: 0, distAptPoints: 0, distApt: ['C', 'C', 'C', 'C'], statPoints: { hp: 0, atk: 0, def: 0, guts: 0 }, uniqueSkillLevels: { own: 0 }, inheritedUniques: [], ...more });

(async () => {
  const browser = await chromium.launch(require('fs').existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const errors = [];
  const boot = async (gold) => {
    const context = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await context.route(/supabase\.co/, (r) => r.abort());
    await context.route(/\/(game\/60-app|game-system\.compiled)[^/]*\.js/, async (route) => {
      const res = await route.fetch(); const body = await res.text();
      await route.fulfill({ response: res, body: body.replace(/const claimGiftIds\s*=\s*async/, (m) => `window.__APP=(code)=>eval(code);${m}`) });
    });
    await context.addInitScript((seed) => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_masu_level_cap_migrated_v1', 'mh_masu_level_cap_compensation_notice_seen_v1']) put(k, true);
      put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', '🐣'); put('mh_assistant_selected_v1', 'mua');
      for (const k of Object.keys(seed)) put(k, seed[k]);
    }, { mh_gold: gold, mh_owned_items: { rainbow_psyche: 1000 }, mh_masu_mons: [masu('主', 'Mocchi', { bondXp: 15 }), masu('副A', 'Suezo', { bondXp: 1755 }), masu('副B', 'Golem', { bondXp: 300 }), masu('転生主', 'Mocchi', { bondXp: 3e8, levelCap: 400, rebirthCount: 35 }), masu('新入り', 'Mocchi')] });
    await context.addInitScript(quietBootSeed());
    const page = await context.newPage(); page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000, force: true });
    await waitTitle(page, { timeout: 40000 }); await passTitle(page, { by: 'pointerdown' });
    await page.waitForFunction(() => window.__APP && window.__APP('dataLoaded') && window.__APP('gameState') === 'HOME', null, { timeout: 40000 });
    return {
      page, app: async (code) => { const r = await page.evaluate((c) => { const v = window.__APP(c); return typeof v === 'object' ? null : v; }, code); await page.waitForTimeout(500); return r; },
      store: (k) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), k),
      text: () => page.evaluate(() => document.querySelector('[data-mh-screen]').innerText.replace(/\s+/g, ' ')),
    };
  };
  const num = (s) => Number(String(s).replace(/[^0-9-]/g, ''));
  const rich = async () => {
    const t = await boot(50000000);
    const pickFusion = (subs) => t.app(`(setGameState('MASU_FUSION'),setFusionMainId('主'),setFusionSubIds(${JSON.stringify(subs)}),setFusionSubId('副A'),setFusionStep('confirm'))`);
    await pickFusion(['副A']);
    let s = await t.text();
    check('② 上限を少し超えるだけのとき、次のLvまでの不足が出る', /次の Lv\.31 に届くと選べます（あと [\d,]+ XP）/.test(s) && !s.includes('限界突破 ×'));
    await pickFusion(['副A', '副B']);
    const col = (key) => t.page.evaluate((k) => [...document.querySelectorAll(`[data-fusion-route="${k}"]`)].map((e) => e.innerText.trim()), key);
    const [lv, gain, lost, , cost] = await col('break'), normal = await col('normal');
    check('① 通常合体と、限界突破して合体で、別の数が並ぶ', num(normal[0].replace('Lv.', '')) === 30 && num(lv.replace('Lv.', '')) === 32 && num(normal[2]) === 315 && num(lost) === 0, `${normal.join(' ')} / ${lv} ${gain} ${lost}`);
    check('① 縦320でも、比べる表が横にはみ出さない', await t.page.evaluate(() => { const b = document.querySelector('[data-fusion-routes]'); return [b, ...b.querySelectorAll('span')].every((e) => e.scrollWidth <= e.clientWidth + 1 || getComputedStyle(e).display === 'inline'); }));
    await t.page.locator('button:has-text("限界突破 ×1")').tap(); await t.page.waitForTimeout(900);
    const after = (await t.store('mh_masu_mons')).find((m) => m.id === '主');
    check('① 限界突破して合体した結果が、並んでいた数と同じ', after.bondXp - 15 === num(gain) && 50000000 - (await t.store('mh_gold')) === num(cost), `経験値 +${after.bondXp - 15}`);
    await t.app('(resetFusionFlow(),setGameState("HOME"))');

    await t.app("(setGameState('MASU_REINCARNATE'),setReincarnateSelectedId('転生主'),setReincarnateTimes(2),setReincarnateSkillKey('own'))");
    s = await t.text();
    check('③ 2回まとめて転生: 技はLv.2・ポイントは+2・転生ぶんは+20', s.includes('Lv.0 → Lv.2') && s.includes('固有技ポイント +2') && s.includes('今回の転生ぶん +20'));
    const gold = await t.store('mh_gold');
    await t.page.locator('[data-reincarnate-times] [data-quantity-input]').fill('0');
    await t.page.waitForTimeout(150); s = await t.text();
    check('⑤ 回数が0のあいだ、見積もりは0回ぶん', s.includes('固有技ポイント +0') && s.includes('今回の転生ぶん +0') && /必要ダイヤ 0(?![\d,])/.test(s) && s.includes('Lv.400 → Lv.400') && s.includes('1回以上を入れてください'));
    await t.page.locator('button:has-text("転生する")').last().tap({ force: true }); await t.page.waitForTimeout(700);
    check('⑤ 回数が0のまま押しても転生しない', (await t.store('mh_gold')) === gold);
    check('⑤ 「1回以上」の字は、欄が1以上に戻ったら消えている', (await t.text()).includes('1回以上を入れてください') === !(Number(await t.page.locator('[data-reincarnate-times] [data-quantity-input]').inputValue()) >= 1));

    await t.app("setGameState('MASU_OFFERING')"); await t.page.locator('button:has-text("新入り")').first().tap(); await t.page.waitForTimeout(400);
    check('④ 未入力のとき、お布施後の所持は今の所持のまま', (await t.text()).includes(`お布施後の所持 ${gold.toLocaleString()} ダイヤ`));
    await t.page.locator('[role=tab]:has-text("レベル指定")').tap(); await t.page.locator('[data-mh-offering] [data-quantity-input]').fill('');
    await t.page.waitForTimeout(150); s = await t.text();
    check('⑤ レベルが空のあいだ、見積もりは0・残りは今の所持のまま', s.includes('合計 0 ダイヤ') && s.includes(`お布施後の所持 ${gold.toLocaleString()} ダイヤ`) && s.includes('1以上を入れてください'));
    await t.page.locator('button').filter({ hasText: /^お布施する$/ }).tap({ force: true }); await t.page.waitForTimeout(700);
    check('⑤ レベルが空のまま押してもお布施しない', (await t.store('mh_gold')) === gold);
    check('⑤ 「1以上」の字は、欄が1以上に戻ったら消えている', (await t.text()).includes('1以上を入れてください') === !(Number(await t.page.locator('[data-mh-offering] [data-quantity-input]').inputValue()) >= 1));
  };
  const poor = async () => {
    const t = await boot(0);
    await t.app("setGameState('MASU_OFFERING')"); await t.page.locator('button:has-text("新入り")').first().tap(); await t.page.waitForTimeout(400);
    await t.page.locator('[role=tab]:has-text("レベル指定")').tap(); await t.page.waitForTimeout(300);
    check('④ 0ダイヤのレベル指定は +0 → Lv.1 と、足りない理由が出る', (await t.page.locator('[data-mh-offering] [data-quantity-input]').inputValue()) === '0' && /→ Lv\.1(?!\d)/.test(await t.text()) && (await t.text()).includes('ダイヤが足りないため、レベルを上げられません'));
  };
  try { await Promise.all([rich(), poor()]); }
  catch (e) { check('最後まで進める', false, String(e.message).slice(0, 300)); }
  check('画面のエラーが無い', errors.length === 0, errors.slice(0, 2).join(' / '));
  await browser.close();
  console.log(failed ? `\n${failed}件NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
