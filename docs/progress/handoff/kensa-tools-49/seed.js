// seed.js: 本物の画面で性格の種を使う(ふつう・同じ性格・2つ重ねる・読み直し)。W=<写し> OUT=<置き場> SMOKE_URL=<その写しの画面> SIZE=390x844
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
require(process.env.W+'/tools/shared-serve'); // :8899 が無ければ立てる
const fs = require('fs'), path = require('path');
const { passTitle, waitTitle } = require(process.env.W+'/tools/boot/pass-boot');
const { quietBootSeed } = require(process.env.W+'/tools/boot/quiet-boot-seed');
const { chromium } = require(process.env.W+'/tools/node_modules/playwright');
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
    return { page, app, gs, until, click, shot };
  };
  const pickTeaching = async (t) => { await t.page.evaluate(() => [...document.querySelectorAll('[data-screen="teaching"] button')].find((b) => /ニコラオの力/.test(b.innerText)).click()); await t.page.waitForTimeout(400); await t.click('^(習得する|強化する)'); };


  const t = await boot(), p = t.page; const ev=(c)=>p.evaluate(async c=>{const v=await window.__APP(c);return v===undefined?null:JSON.parse(JSON.stringify(v));},c);
  const st=()=>p.evaluate(()=>{const g=k=>JSON.parse(localStorage.getItem(k)||'null');return {種:(g('mh_owned_items')||{}).buddy_trait_seed,性格:(((g('mh_rhythm_buddy_v1')||{}).mons||{})['もちまる']||{}).trait, 画面の種:window.__APP('ownedItems').buddy_trait_seed, 知らせ:(document.querySelector('[data-storage-trouble]')?.innerText||'').replace(/\s+/g,' ').slice(0,60)}});
  await ev("(async()=>{const n={...ownedItemsRef.current,buddy_trait_seed:3,session_ticket:2};setOwnedItems(n);await storeSet('mh_owned_items',n,false);return 1})()"); console.log('始め',JSON.stringify(await st()));
  console.log('使う',await ev("useBuddyTraitSeed('もちまる',RHYTHM_BUDDY_TRAIT_IDS[3])"),JSON.stringify(await st()));
  console.log('同じ性格',await ev("useBuddyTraitSeed('もちまる',RHYTHM_BUDDY_TRAIT_IDS[3])"),JSON.stringify(await st()));
  await p.evaluate(()=>{let s=1<<20,i=0;while(s>=1){try{localStorage.setItem('zz_'+i,'x'.repeat(s));i++}catch(_){s=Math.floor(s/2)}}});
  console.log('いっぱいで使う',await ev("useBuddyTraitSeed('もちまる',RHYTHM_BUDDY_TRAIT_IDS[5])"),JSON.stringify(await st())); await p.waitForTimeout(400); await p.screenshot({path:process.env.OUT+'/seed-ng.png'});
  await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('zz_')).forEach(k=>localStorage.removeItem(k)));
  console.log('空いて2つ重ねて',await ev("Promise.all([useBuddyTraitSeed('もちまる',RHYTHM_BUDDY_TRAIT_IDS[5]),useBuddyTraitSeed('もちまる',RHYTHM_BUDDY_TRAIT_IDS[5])])"),JSON.stringify(await st()));
  await p.reload(); await p.waitForTimeout(500); console.log('読み直し',await p.evaluate(()=>[JSON.parse(localStorage.getItem('mh_owned_items')).buddy_trait_seed,JSON.parse(localStorage.getItem('mh_rhythm_buddy_v1')).mons['もちまる'].trait]),errors.slice(0,3)); await browser.close(); process.exit(0);
})().catch(e=>{console.error('NG',String(e).slice(0,600));process.exit(1);});
