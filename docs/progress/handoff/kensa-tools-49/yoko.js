// yoko.js: 戦いの右の列のボタンと札の位置を、足した CSS を入れた時・外した時で11の大きさで比べる(#11147)。使い方は seed.js と同じ。外す所の目印は CSS の注釈の頭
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

  const t = await boot(); await pickTeaching(t); await t.until('BATTLE').catch(() => {}); await t.page.waitForTimeout(3500);
  const sizes=[[844,390],[932,430],[801,360],[1180,820],[390,844],[320,568],[800,360],[736,414],[667,375],[568,320],[640,360]];
  const rects=()=>t.page.evaluate(()=>{const h=document.querySelector('[data-battle-hand]');return [...h.querySelectorAll('button,[data-hand-card]')].map(b=>{const r=b.getBoundingClientRect();return [(b.innerText||'').replace(/\s+/g,'').slice(0,8),Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]})});
  const kill=(on)=>t.page.evaluate(on=>{ for(const st of document.querySelectorAll('style')){ if(!st.__o) st.__o=st.textContent; if(st.__o.includes('--mh-act-w')){ window.__n=1; const i=st.__o.indexOf('/* 右の列が細い横画面'); st.textContent=on?st.__o.slice(0,i):st.__o; } } return window.__n||0; },on);
  fs.mkdirSync(process.env.OUT,{recursive:true});
  const pick=async()=>{ await t.page.evaluate(()=>{const c=[...document.querySelectorAll('[data-hand-card]')].filter(x=>x.getAttribute('data-card-usable')!=='false').find(x=>/攻撃/.test(x.innerText||''));if(!c)return;const r=c.getBoundingClientRect(),p={bubbles:true,cancelable:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2,pointerId:1,pointerType:'touch',isPrimary:true};c.dispatchEvent(new PointerEvent('pointerdown',p));setTimeout(()=>window.dispatchEvent(new PointerEvent('pointerup',p)),200);}); await t.page.waitForTimeout(600); };
  for(const state of ['まだ','えらんだ']){ if(state==='えらんだ'){ await t.page.setViewportSize({width:390,height:844}); await t.page.waitForTimeout(500); await pick(); }
    for(const [w,h] of sizes){ await t.page.setViewportSize({width:w,height:h}); await t.page.waitForTimeout(350); const n=await rects(); if(h<=520) await t.page.screenshot({path:`${process.env.OUT}/${state}-${w}-go.png`}); const k=await kill(true); await t.page.waitForTimeout(150); const o=await rects(); if(w<=800&&h<=520) await t.page.screenshot({path:`${process.env.OUT}/${state}-${w}-mae.png`}); await kill(false); await t.page.waitForTimeout(100);
      const same=JSON.stringify(n)===JSON.stringify(o); console.log(state,`${w}x${h}`,k?'':'(CSSが無い)',same?'前と同じ':'変わった '+JSON.stringify(n)+' ← '+JSON.stringify(o)); } }
  // 押した時: 細い画面で本当に指で押す
  await t.page.setViewportSize({width:667,height:375}); await t.page.waitForTimeout(500);
  const hit=await t.page.evaluate(()=>[...document.querySelectorAll('[data-battle-hand] > div:first-child button, [data-battle-hand] button:not([data-hand-card])')].map(b=>{const r=b.getBoundingClientRect();const e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return [(b.innerText||'').replace(/\s+/g,''),b.disabled,b.contains(e)||e===b]})); console.log('指が届くか',JSON.stringify(hit));
  const act=t.page.locator('[data-battle-action]').first(); console.log('押す前',await act.innerText(), await act.isDisabled()); 
  await t.page.evaluate(()=>{const e=document.querySelector('[data-slot-index="1"]');if(e)e.click();}); await t.page.waitForTimeout(400); await t.page.screenshot({path:`${process.env.OUT}/oku-667.png`}); console.log('置いた後',await act.innerText(), await act.isDisabled()); const hp=await t.app('enemy.hp'); await act.tap().catch(e=>console.log('押せない',String(e).slice(0,200))); await t.page.waitForTimeout(4500); console.log('敵の体力',hp,'→',await t.app('enemy&&enemy.hp'),'画面',await t.gs());
  for(const re of ['山札','AUTO']){ await t.page.locator('[data-battle-hand] button').filter({hasText:new RegExp(re)}).first().tap({timeout:4000}).catch(e=>console.log(re,'押せない',String(e).split('\n')[0])); await t.page.waitForTimeout(900); await t.page.screenshot({path:`${process.env.OUT}/push-${re}.png`}); if(re==='山札'){ await t.click('閉じる|✕|×'); await t.page.waitForTimeout(500);} }
  console.log('エラー',errors.slice(0,3)); await browser.close(); process.exit(0);
})().catch(e=>{console.error('NG',String(e).slice(0,600));process.exit(1);});
