// WAVE の合間に選ぶ画面(トレーニング・アシストカード)の「メニュー → あきらめる」が、戦いの「あきらめる」と同じ中身かを実ブラウザで比べる(2026-12-26・④)。
//
//   node tools/run/run-menu-quit-check.js      SHOT_DIR=… SIZE=390x844 で止め絵も撮る
//
//   ① 「あきらめる」を押しただけでは終わらない(確認の窓が出て、「キャンセル」で元の画面へ戻る)
//   ② WAVE 1 を倒した後のトレーニングの画面であきらめる = 次の WAVE 2 へ進んで、すぐあきらめる
//   ③ 戦う前のアシストカードの画面であきらめる = WAVE 1 へ進んで、すぐあきらめる
//   比べる物: 経験値・ダイヤ・絆・マスモン登録できるか・着いた WAVE・ターン・ミッションの数・遊んだ結果の保存
//   ★③で助手の仲良し度だけは違う: 戦い始めた時・カードを覚えた時に上がる物なので、始める前にやめると上がらない。
//     ミッションの数(挑戦の数は戦いの始まりで数える)と、最高到達 WAVE の記録(WAVE が始まったときに付く)も同じ。「始める前にやめたら増やさない」は窓口の決め(2026-12-26)
require('../shared-serve'); // :8899 が無ければ立てる
const fs = require('fs'), path = require('path');
const { passTitle, waitTitle } = require('../boot/pass-boot');
const { quietBootSeed } = require('../boot/quiet-boot-seed');
const { chromium } = require('playwright');
const URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html', SHOT = process.env.SHOT_DIR || '';
const [W, H] = (process.env.SIZE || '390x844').split('x').map(Number);
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail === '' ? '' : ` — ${detail}`}`); if (!ok) failed++; };
const masu = { id: 'もちまる', baseId: 'Mocchi', name: 'もちまる', bondXp: 200, colors: [], levelCap: 30, rebirthCount: 0, distAptPoints: 0, distApt: ['C', 'C', 'C', 'C'], statPoints: { hp: 0, atk: 0, def: 0, guts: 0 }, uniqueSkillLevels: { own: 0 }, inheritedUniques: [], reincarnateCount: 0 };
// 比べる保存。遊んだ結果が残る物だけ(端末の番号・時刻・助手のくじは毎回変わるので入れない)
const KEEP = /^mh_(gold|breeder_xp|breeder_points|masu_mons|owned_items|missions|unlocked|monster_roster|expedition|dex|xp_|soul)|hs_|hiscore|high_?score|record|highlight|history|clear|rank|stats|wave|run_/i, DROP = /sent|sync|seen|log/i;

(async () => {
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const errors = [];
  const boot = async () => {
    const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SHOT ? 2 : 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await context.route(/supabase\.co/, (r) => r.abort());
    await context.route(/\/(game\/|game-system\.compiled)[^/]*\.js/, async (route) => {
      const res = await route.fetch(); const body = await res.text();
      await route.fulfill({ response: res, body: body.replace(/const claimGiftIds\s*=\s*async/, (m) => `window.__APP=(code)=>eval(code);${m}`) });
    });
    await context.addInitScript((m) => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_kiki_intro_seen_v1', 'mh_masu_migrated']) put(k, true);
      put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', '🐣'); put('mh_assistant_selected_v1', 'mua'); put('mh_gold', 5000); put('mh_masu_mons', [m]);
    }, masu);
    await context.addInitScript(quietBootSeed());
    const page = await context.newPage(); page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000, force: true });
    await waitTitle(page, { timeout: 40000 }); await passTitle(page, { by: 'pointerdown' });
    await page.waitForFunction(() => window.__APP && window.__APP('dataLoaded') && window.__APP('gameState') === 'HOME', null, { timeout: 40000 });
    await page.waitForTimeout(600);
    const app = (code) => page.evaluate((c) => { const v = window.__APP(c); return v === undefined || typeof v === 'function' ? null : JSON.parse(JSON.stringify(v)); }, code);
    const gs = () => app('gameState'), until = (name, ms = 15000) => page.waitForFunction((n) => window.__APP('gameState') === n, name, { timeout: ms });
    const click = (re, last = false) => page.evaluate(([s, l]) => { const rx = new RegExp(s), all = [...document.querySelectorAll('button')].filter((b) => b.offsetParent && !b.disabled && rx.test((b.innerText || '').replace(/\s+/g, ' ').trim())); const b = l ? all.pop() : all[0]; if (!b) return false; b.click(); return true; }, [re, last]);
    const shot = async (name) => { if (!SHOT) return; fs.mkdirSync(SHOT, { recursive: true }); await page.waitForTimeout(1500); await page.screenshot({ path: path.join(SHOT, `${name}-${W}x${H}.png`) }); };
    await app("(setLoginBonusPopup(null),setDailyMasuAdvice(null),setShowRaidXmasIntro&&0)").catch(() => {});
    await app("setGameState('BATTLE_SYSTEM_SELECT')"); await page.waitForTimeout(700);
    await page.locator('[data-battle-system="systemClassic"]').dispatchEvent('click'); await page.waitForTimeout(700);
    await page.locator('article').filter({ hasText: 'チャレンジモード' }).first().getByRole('button', { name: '難易度を選ぶ' }).dispatchEvent('click'); await page.waitForTimeout(700);
    await page.locator('.snap-mandatory > article').filter({ hasText: 'Beginner' }).first().getByRole('button', { name: 'この難易度で挑戦' }).dispatchEvent('click');
    await until('PICK_HERO'); await page.waitForTimeout(500);
    await page.locator('button').filter({ hasText: /モッチー|もちまる/ }).first().dispatchEvent('click'); await page.waitForTimeout(500);
    await page.locator('button').filter({ hasText: /^勇者モンに選ぶ$/ }).first().dispatchEvent('click'); await until('PICK_SLOT'); await page.waitForTimeout(500);
    await click('^近距離'); await until('PICK_TEACHING'); await page.waitForTimeout(2500);
    return { page, app, gs, until, click, shot };
  };
  const pickTeaching = async (t) => { await t.page.evaluate(() => [...document.querySelectorAll('[data-screen="teaching"] button')].find((b) => /ニコラオの力/.test(b.innerText)).click()); await t.page.waitForTimeout(400); await t.click('^(習得する|強化する)'); };
  // WAVE 1 を1撃で倒して、トレーニングの画面まで
  const clearWave = async (t) => {
    await t.until('BATTLE'); await t.page.waitForTimeout(2800); await t.app('setEnemy((e)=>({...e,hp:1}))');
    for (let i = 0; i < 6 && await t.gs() === 'BATTLE'; i++) {
      await t.page.evaluate(() => {
        const c = [...document.querySelectorAll('[data-hand-card]')].filter((x) => x.getAttribute('data-card-usable') !== 'false').find((x) => /攻撃/.test(x.innerText || '')); window.__picked = !!c; if (!c) return;
        const r = c.getBoundingClientRect(), p = { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 1, pointerType: 'touch', isPrimary: true };
        c.dispatchEvent(new PointerEvent('pointerdown', p)); setTimeout(() => window.dispatchEvent(new PointerEvent('pointerup', p)), 200);
      });
      await t.page.waitForTimeout(550); await t.page.evaluate(() => { const e = document.querySelector('[data-slot-index="1"]'); if (e && window.__picked) e.click(); }); await t.page.waitForTimeout(250);
      await t.page.evaluate(() => { const b = document.querySelector('[data-battle-action]'); if (b && !b.disabled) b.click(); }); await t.page.waitForTimeout(3000);
      if (await t.click('^次へ進む')) await t.page.waitForTimeout(900);
    }
    for (let i = 0; i < 20 && await t.gs() !== 'REWARD_PICK'; i++) { await t.click('^次へ進む'); await t.page.waitForTimeout(500); }
    await t.page.waitForTimeout(1500);
  };
  // ④ メニューが、題・進み具合の札・選ぶ札に重ならない
  const clearOf = async (t, name) => {
    const bad = await t.page.evaluate((s) => {
      const m = document.querySelector(s), b = m.getBoundingClientRect(), hit = (r) => r.width > 0 && r.right > b.left + 1 && r.left < b.right - 1 && r.bottom > b.top + 1 && r.top < b.bottom - 1, out = [];
      const walk = document.createTreeWalker(m.parentElement, NodeFilter.SHOW_TEXT);
      for (let n; (n = walk.nextNode());) { if (m.contains(n) || !n.data.trim()) continue; const r = document.createRange(); r.selectNodeContents(n); if ([...r.getClientRects()].some(hit)) out.push(n.data.trim()); }
      for (const e of m.parentElement.querySelectorAll('button')) if (e !== m && hit(e.getBoundingClientRect())) out.push('ボタン:' + e.innerText.slice(0, 12));
      return out;
    }, '[data-run-menu-button]');
    check(`④ ${name}: メニューのボタンが、字にも札にも重ならない`, bad.length === 0, bad.join(' / '));
  };
  // トレーニングから次の戦いまで(あいだの画面は、いちばん上の物を選ぶ)
  const toBattle = async (t) => {
    let looked = false; // 選んだ後の演出のあいだは、同じ画面の名前のままメニューが消える。見るのは着いた最初の1回
    for (let i = 0; i < 40 && await t.gs() !== 'BATTLE'; i++) {
      const g = await t.gs();
      if (g === 'REWARD_PICK') { const run = () => t.page.evaluate(() => { const b = [...document.querySelectorAll('.mh-phase-cards button')].find((e) => e.textContent.includes('走り込み')); if (b) b.click(); }); await run(); await t.page.waitForTimeout(300); await run(); await t.page.waitForTimeout(300); await t.click('^決定する$'); }
      else if (g === 'PICK_ALLY') { await t.page.locator('button').filter({ hasText: 'スエゾー' }).first().dispatchEvent('click').catch(() => {}); await t.page.waitForTimeout(500); await t.click('供モンに選ぶ|仲間に'); }
      else if (g === 'PICK_SLOT') await t.click('^(零|中|遠)距離');
      else if (g === 'PICK_TEACHING') { if (!looked) { looked = true; await t.shot('WAVEの後のアシストカード'); await clearOf(t, 'WAVE の後のアシストカード'); } await pickTeaching(t); }
      else await t.click('^(次へ|決定|習得|強化する|あとで|とばす|スキップ)');
      await t.page.waitForTimeout(800);
    }
    if (await t.gs() !== 'BATTLE') { await t.shot('止まった所'); throw new Error(`次の戦いに着けない(${await t.gs()})`); }
    await t.page.waitForTimeout(2500);
  };
  // ミッションの「挑戦の数」(battles)を、日・週・月ぶん全部並べる。保存が無ければ空
  const tries = (t) => t.page.evaluate(() => { const out = []; const walk = (o) => { for (const [k, v] of Object.entries(o || {})) { if (k === 'battles') out.push(Number(v) || 0); else if (v && typeof v === 'object') walk(v); } }; walk(JSON.parse(localStorage.getItem('mh_missions') || '{}')); return out; });
  const quit = async (t, button, name) => {
    const triesBefore = await tries(t);
    const g = await t.gs(); await t.app('setScore(1234)'); await t.page.waitForTimeout(200); // 点は与えたダメージで揺れるので、そろえてから比べる
    if (name) {
      await t.shot(name);
      if (button === '[data-run-menu-button]') await clearOf(t, name);
      else { const cut = await t.page.evaluate(() => { const e = document.querySelector('[data-battle-mode-name]'); return e ? [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight, e.innerText] : null; }); check(`⑥ ${name}: 上の帯のモード名が切れない`, !!cut && cut[0] <= 0 && cut[1] <= 0, String(cut)); }
    }
    if (name === '戦い') { // ⑦ 点の桁が増えても、上の帯のモード名が切れず2行までに収まり、確認の窓の点もはみ出さない
      const bad = [], names = [];
      for (const v of ['1234567', '98765432', '2336508435', '233650843586', '43123456789012345678901']) {
        await t.app(`setScore(${v})`); await t.page.waitForTimeout(200);
        const got = await t.page.evaluate(() => { const e = document.querySelector('[data-battle-mode-name]'), s = document.querySelector('[data-battle-score-value]'); return { x: e.scrollWidth - e.clientWidth, y: e.scrollHeight - e.clientHeight, h: Math.round(e.getBoundingClientRect().height), s: s.innerText, sx: s.scrollWidth - s.clientWidth }; });
        names.push(`${got.s}:${got.h}px`); if (got.x > 0 || got.y > 0 || got.h > 34 || got.sx > 0) bad.push(JSON.stringify(got));
      }
      check(`⑦ ${name}: 点の桁が増えても、上の帯のモード名が2行までに収まる`, bad.length === 0, bad.join(' / ') || names.join(' '));
      await t.app('setShowQuitConfirm(true)'); await t.page.waitForTimeout(500);
      const over = await t.page.evaluate(() => { const e = document.querySelector('[data-confirm-sheet]').parentElement; return [e.scrollWidth - e.clientWidth, e.innerText.includes('垓') || /\d{1,3}(,\d{3}){7}/.test(e.innerText)]; });
      check(`⑦ ${name}: 桁の多い点でも、確認の窓からはみ出さない`, over[0] <= 0 && over[1], String(over));
      await t.app('(setShowQuitConfirm(false),setScore(1234))'); await t.page.waitForTimeout(400);
      // ⑧ 横に細い画面でも、右の列の「カードを選ぶ」(選んだ後は「置き場所を選ぶ」)が画面の端で切れない(2026-12-27。幅736までの横画面で切れていた)
      const cut = [], seen = [];
      for (const [w, h] of [[568, 320], [667, 375], [736, 414], [800, 360], [812, 375], [844, 390]]) {
        await t.page.setViewportSize({ width: w, height: h }); await t.page.waitForTimeout(400);
        const got = await t.page.evaluate(() => {
          const b = document.querySelector('[data-battle-action]'), hand = document.querySelector('[data-battle-hand]'), last = [...b.childNodes].pop(), keep = last.textContent;
          return ['カードを選ぶ', '置き場所を選ぶ'].map((word) => {
            last.textContent = word; const r = b.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(b); const w = g.getBoundingClientRect(); last.textContent = keep;
            const hit = [...hand.querySelectorAll('button')].some((x) => { const q = x.getBoundingClientRect(); return x !== b && q.width && q.left < r.right - 1 && r.left < q.right - 1 && q.top < r.bottom - 1 && r.top < q.bottom - 1; });
            return { right: Math.round(r.right), over: r.right > innerWidth || w.left < r.left || w.right > r.right, hit, h: r.height };
          });
        });
        seen.push(`${w}:${got.map((g) => g.right).join('・')}`); if (got.some((g) => g.over || g.hit || g.h < 43.5)) cut.push(`${w}x${h} ${JSON.stringify(got)}`);
      }
      await t.page.setViewportSize({ width: W, height: H }); await t.page.waitForTimeout(500);
      check(`⑧ ${name}: 横に細い画面でも「カードを選ぶ」が端で切れず、ほかのボタンに重ならない`, cut.length === 0, cut.join(' / ') || seen.join(' '));
    }
    await t.page.locator(button).tap(); await t.page.waitForTimeout(400); if (name) await t.shot(`${name}-メニュー`);
    if (name) { // ⑤ メニューの4つのボタンは同じ大きさで、字が枠からはみ出さない
      const all = await t.page.evaluate(() => [...document.querySelectorAll('[data-battle-menu] button')].map((b) => { const r = b.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(b); const w = g.getBoundingClientRect(); return { seg: !!b.closest('[data-battle-num-setting]'), t: b.innerText.trim(), w: Math.round(r.width), h: Math.round(r.height), out: w.left < r.left + 3 || w.right > r.right - 3 || w.height > r.height }; }));
      const plates = all.filter((b) => !b.seg), seg = all.filter((b) => b.seg); // 「ダメージの表示」の2つは切り替えなので、板の4つとは分けて見る
      check(`⑤ ${name}: 「ダメージの表示」は戦いの画面だけに出て、2つが同じ大きさで字が枠に収まる`, seg.length === (button === '[data-run-menu-button]' ? 0 : 2) && seg.every((b) => !b.out && b.h >= 44 && Math.abs(b.w - seg[0].w) <= 1 && Math.abs(b.h - seg[0].h) <= 1), seg.map((b) => `${b.t} ${b.w}×${b.h}`).join(' / '));
      if (seg.length) { // 押すと、窓を開いたまま切り替わって保存され、戻せる
        const got = [];
        for (const id of ['full', 'short']) { await t.page.locator(`[data-battle-menu] [data-battle-num-style="${id}"]`).tap(); await t.page.waitForTimeout(150); got.push(await t.page.evaluate((k) => `${document.querySelector(`[data-battle-menu] [data-battle-num-style="${k}"]`)?.getAttribute('aria-pressed')}:${localStorage.getItem('mh_battle_num_style_v1')}`, id)); }
        check(`⑤ ${name}: 「細かく」「短く」を押すと切り替わって保存される`, /^true:.*full/.test(got[0]) && /^true:.*short/.test(got[1]), got.join(' / '));
      }
      check(`⑤ ${name}: メニューの4つのボタンが同じ大きさで、字が枠に収まる`, plates.length === 4 && plates.every((b) => !b.out && Math.abs(b.w - plates[0].w) <= 1 && Math.abs(b.h - plates[0].h) <= 1), plates.map((b) => `${b.t} ${b.w}×${b.h}${b.out ? ' はみ出し' : ''}`).join(' / '));
    }
    await t.page.locator('[data-battle-quit]').tap(); await t.page.waitForTimeout(500);
    if (name) {
      await t.shot(`${name}-確認`);
      const asked = await t.app('showQuitConfirm') === true && await t.app('gaveUp') !== true; await t.click('^キャンセル$'); await t.page.waitForTimeout(400);
      check(`① ${name}: 押しただけでは終わらず、「キャンセル」で戻る`, asked && await t.gs() === g && await t.app('showQuitConfirm') === false && await t.app('gaveUp') !== true);
      await t.page.locator(button).tap(); await t.page.waitForTimeout(400); await t.page.locator('[data-battle-quit]').tap(); await t.page.waitForTimeout(500);
    }
    await t.click('^あきらめる$'); await t.page.waitForFunction(() => window.__APP('gaveUp') === true && window.__APP('resultProcessing') === false, null, { timeout: 20000 }); await t.page.waitForTimeout(1200);
    const sum = await t.app('finalRewardSummary'), store = await t.page.evaluate(([a, b]) => { const keep = new RegExp(a, 'i'), drop = new RegExp(b, 'i'), o = {}; for (const k of Object.keys(localStorage).sort()) if (keep.test(k) && !drop.test(k)) o[k] = localStorage.getItem(k); return o; }, [KEEP.source, DROP.source]);
    const triesAfter = await tries(t), tried = triesAfter.map((n, i) => n - (triesBefore[i] || 0));
    return { tried, wave: await t.app('runEndWaveRef.current'), turns: await t.app('runPlayedTurnsRef.current'), breeder: sum.breederXpGain, gold: (sum.goldAfter || 0) - (sum.goldBefore || 0), bond: sum.heroBondGain, allies: sum.allyBondGains, store };
  };
  const same = (label, a, b) => {
    for (const k of ['wave', 'turns', 'breeder', 'gold', 'bond', 'allies']) check(`${label}: ${{ wave: '着いた WAVE', turns: 'ターン', breeder: 'ブリーダー経験値', gold: 'ダイヤ', bond: '勇者モンの絆', allies: '供モンの絆' }[k]}が同じ`, JSON.stringify(a[k]) === JSON.stringify(b[k]), `${JSON.stringify(a[k])} / ${JSON.stringify(b[k])}`.slice(0, 200));
    const keys = [...new Set([...Object.keys(a.store), ...Object.keys(b.store)])], early = label.includes('③'), diff = keys.filter((k) => a.store[k] !== b.store[k] && !(early && ['mh_missions', 'mh_highest_wave_Beginner'].includes(k)));
    // 押す前と後の差で見る。戦いの中でやめた時は、日・週・月とも1つずつ増える
    check(`${label}: ミッションの挑戦の数は${early ? '増えない(始める前にやめたので)' : '1つだけ増える'}。戦いの中でやめた時は1つ`, a.tried.every((n) => n === (early ? 0 : 1)) && (early || a.tried.length === 3) && b.tried.length === 3 && b.tried.every((n) => n === 1), `${JSON.stringify(a.tried)} / ${JSON.stringify(b.tried)}`);
    if (early) check(`${label}: 最高到達 WAVE の記録は付かない(WAVE 1 が始まる前なので)`, a.store.mh_highest_wave_Beginner === undefined && b.store.mh_highest_wave_Beginner === '1');
    check(`${label}: 端末に残った保存が同じ(${keys.join('・')})`, ['mh_gold', 'mh_breeder_xp', 'mh_missions'].every((k) => label.includes('③') || keys.includes(k)) && diff.length === 0, diff.map((k) => `${k}: ${String(a.store[k]).slice(0, 160)} / ${String(b.store[k]).slice(0, 160)}`).join(' ‖ '));
  };
  try {
    const [r1, r2, s1, s2] = await Promise.all([
      (async () => { const t = await boot(); await pickTeaching(t); await clearWave(t); return quit(t, '[data-run-menu-button]', 'トレーニング'); })(),
      (async () => { const t = await boot(); await pickTeaching(t); await clearWave(t); await toBattle(t); return quit(t, '[data-battle-menu-button]'); })(),
      (async () => { const t = await boot(); return quit(t, '[data-run-menu-button]', 'アシストカード'); })(),
      (async () => { const t = await boot(); await pickTeaching(t); await t.until('BATTLE'); await t.page.waitForTimeout(2500); return quit(t, '[data-battle-menu-button]', '戦い'); })(),
    ]);
    same('② WAVE 1 を倒した後', r1, r2); same('③ 戦う前', s1, s2);
  } catch (e) { check('最後まで進める', false, String(e.message).slice(0, 400)); }
  check('画面のエラーが無い', errors.length === 0, errors.slice(0, 2).join(' / '));
  await browser.close();
  console.log(failed ? `\n${failed}件NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
