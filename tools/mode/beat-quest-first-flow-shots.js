#!/usr/bin/env node
// ビートクエストの初めての人の流れ(⑥・社長 12/15「ビートクエストを押したらそこでストーリーが始まってチュートリアルが普通じゃない？」)を実際のブラウザで確かめて撮る。
//   A まっさらの端末: 入口のボタンを押すと入口(3体の絵)を出さずに第1話の始まりのお話 → 相棒選び → 案内つきの最初の戦い
//   B 第1話の途中で戻る: 入口を出さずにモード選びへ戻る・もう一度押すと第1話へ
//   C 第1話をクリアした端末: 入口が開き、一度だけ「ここが入口」の一言
//   D もう先へ進んでいる端末(第3話まで): 入口がそのまま開き、一言も出ない(巻き戻さない)
//   node tools/mode/beat-quest-first-flow-shots.js [--out <フォルダ>] [--sizes 390x844]
//   保存データ(mh_*)は撮るブラウザの中だけ。Supabase は空の返事
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const PORT = Number(argOf('--port', 8982));
const OUT = argOf('--out', '') ? path.resolve(argOf('--out', '')) : '';
const SIZES = String(argOf('--sizes', '390x844')).split(',').map((s) => s.split('x').map(Number));
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

// 場面ごとの保存(ビートクエストのキーだけ変える)
const SCENES = {
  fresh: { tutorial: { v: 1, seen: [] } }, // 起動の種(quiet-boot-seed)は案内を全部見た印にするので、空を先に書く
  cleared1: { story: { v: 1, started: [1], cleared: [1] }, starter: { v: 1, pick: 'Pixie', joined: [] }, tutorial: { v: 1, seen: ['ep1-pick', 'b1-pick', 'b1-dmg', 'b1-go', 'b2-idle', 'b2-num', 'b2-guard', 'b2-go', 'b3-wear', 'b3-arm', 'b3-go', 'guts-low', 'kill-able', 'next2-spot', 'next2-go', 'next3-spot', 'next3-go', 'map-rec', 'note-hold', 'note-slide', 'note-flick', 'note-sky', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'play-guard'] } },
  ahead: { story: { v: 1, started: [1, 2, 3], cleared: [1, 2, 3] }, starter: { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] }, tutorial: { v: 1, seen: ['ep1-pick', 'b1-pick', 'b1-dmg', 'b1-go', 'b2-idle', 'b2-num', 'b2-guard', 'b2-go', 'b3-wear', 'b3-arm', 'b3-go', 'guts-low', 'kill-able', 'next2-spot', 'next2-go', 'next3-spot', 'next3-go', 'map-rec', 'note-hold', 'note-slide', 'note-flick', 'note-sky'] } },
};

(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { try { ({ chromium } = require('playwright')); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); } }
  const server = await serve();
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  try {
    for (const [W, H] of SIZES) {
      for (const [name, sc] of Object.entries(SCENES)) {
        const tag = `${name}-${W}x${H}`;
        const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
        const page = await ctx.newPage();
        const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
        await page.route(/supabase\.co|functions\/v1/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
        await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript((q) => {
          if (sessionStorage.getItem('mh_check_seeded')) return;
          const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
          put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
          put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
          put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
          put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
          localStorage.setItem('mh_beat_quest_preview_proto', '1');
          if (q.story) put('mh_beat_quest_open_story_v2', q.story);
          if (q.starter) put('mh_beat_quest_open_starter_v2', q.starter);
          if (q.tutorial) put('mh_beat_quest_open_tutorial_v2', q.tutorial);
        }, sc);
        await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed());
        await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
        await page.addInitScript(() => { sessionStorage.setItem('mh_check_seeded', '1'); });
        const clickText = (s) => page.evaluate((src) => { const rx = new RegExp(src); const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && rx.test((b.innerText || '').replace(/\s+/g, ' ').trim()) && !b.closest('[data-event-story]')); if (!x) return false; x.click(); return true; }, s);
        const shot = async (nm) => { if (OUT) await page.screenshot({ path: path.join(OUT, `${nm}-${tag}.png`) }); };
        await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
        for (let i = 0; i < 80; i++) {
          if (await page.locator('.mh-home-player').count()) break;
          await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {});
          await page.waitForTimeout(500);
        }
        for (let i = 0; i < 16; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|次へ|とじる|今は見ない|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
        await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
        for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-mode-hub]').count()); i++) await page.waitForTimeout(300);
        const openQuest = async () => { await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click()); await page.waitForTimeout(1800); };
        await openQuest();
        const state = () => page.evaluate(() => ({ hub: !!document.querySelector('[data-rhythm-hub-stage]'), story: !!document.querySelector('[data-event-story]'), starter: !!document.querySelector('[data-beat-quest-starter]'),
          battle: !!document.querySelector('[data-beat-quest-battle]'), modeSel: !!document.querySelector('[data-rhythm-mode-hub]'), intro: !!document.querySelector('[data-rhythm-hub-intro]') }));
        if (name === 'fresh') {
          let s = await state();
          check(`${tag} 初めて押すと入口(3体の絵)を出さずに第1話のお話`, s.story && !s.hub, JSON.stringify(s));
          await shot('first-1-story');
          // B: お話の途中で戻る(お話をスキップ → 相棒選びの窓は閉じられないので、相棒を選ぶ前にアプリの戻る相当として画面の戻るは押せない)。
          //   お話を飛ばして相棒選びへ
          for (let i = 0; i < 40 && !(await page.locator('[data-beat-quest-starter]').count()); i++) { await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /スキップ/.test(x.innerText || x.getAttribute('aria-label') || '')); if (b) b.click(); }); await page.waitForTimeout(400); }
          s = await state();
          check(`${tag} お話の中で相棒選び(入口の3体は出ない)`, s.starter && !s.hub, JSON.stringify(s));
          await page.evaluate(() => document.querySelector('[data-beat-quest-starter-card="Pixie"]')?.click());
          await page.waitForTimeout(400); await shot('first-2-pick');
          await page.evaluate(() => document.querySelector('[data-beat-quest-starter-go]')?.click());
          // ⑦ 選んだ直後に名前 → 染め(名前は「モモ」・染めは1つ目の部位に1つ目の色)
          const lookName = await page.waitForSelector('[data-beat-quest-look="name"]', { timeout: 8000 }).then(() => true).catch(() => false);
          check(`${tag} 相棒を選んだ直後に名前を付ける窓`, lookName);
          await page.fill('[data-beat-quest-look-name]', 'モモ').catch(() => {});
          await page.waitForTimeout(300); await shot('look-1-name');
          await page.evaluate(() => document.querySelector('[data-beat-quest-look-ok]')?.click());
          const lookDye = await page.waitForSelector('[data-dye-sheet]', { timeout: 8000 }).then(() => true).catch(() => false);
          check(`${tag} 名前のあとに染める画面`, lookDye);
          await page.evaluate(() => { const b = [...document.querySelectorAll('[data-dye-sheet] button')].find((x) => (x.innerText || '').trim() === '青'); if (b) b.click(); });
          await page.waitForTimeout(900); await shot('look-2-dye');
          await page.evaluate(() => document.querySelector('[data-dye-sheet] [data-beat-quest-look-ok]')?.click());
          await page.waitForTimeout(800);
          const look = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_beat_quest_open_party_v2') || 'null'));
          const lp = look && look.look && look.look.Pixie;
          check(`${tag} 名前と染めが隊の保存の look に入る`, !!lp && lp.name === 'モモ' && Array.isArray(lp.colors) && lp.colors.some(Boolean), JSON.stringify(lp));
          for (let i = 0; i < 50 && !(await page.locator('[data-beat-quest-battle]').count()); i++) { await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /スキップ/.test(x.innerText || x.getAttribute('aria-label') || '')); if (b) b.click(); }); await page.waitForTimeout(400); }
          await page.waitForSelector('[data-beat-quest-coach]', { timeout: 8000 }).catch(() => {});
          await page.waitForTimeout(600);
          s = await state();
          const coach = await page.evaluate(() => (document.querySelector('[data-beat-quest-coach]') || {}).getAttribute?.('data-beat-quest-coach') || '');
          const members = await page.evaluate(() => BEAT_QUEST_STORE.get().battle ? BEAT_QUEST_STORE.get().battle.members.map((m) => m.sp) : []);
          check(`${tag} 案内つきの最初の戦い(相棒1体)`, s.battle && !!coach && members.join() === 'Pixie', `案内=${coach} 隊=${members.join()}`);
          await shot('first-3-battle');
          // 戦いの途中で戻る → モード選び(入口は出さない)
          await page.evaluate(() => document.querySelector('[data-beat-quest-battle] button[aria-label="ビートクエストへ"]')?.click());
          await page.waitForTimeout(1500);
          s = await state();
          check(`${tag} 途中で戻ると入口を出さずにモード選びへ`, s.modeSel && !s.hub, JSON.stringify(s));
          await openQuest(); await page.waitForTimeout(800);
          s = await state();
          check(`${tag} もう一度押すと第1話の続き(戦い)へ`, (s.battle || s.story) && !s.hub, JSON.stringify(s));
        } else {
          for (let i = 0; i < 20 && !(await page.locator('[data-rhythm-hub-stage]').count()); i++) await page.waitForTimeout(300);
          await page.waitForTimeout(600);
          const s = await state();
          if (name === 'cleared1') {
            check(`${tag} 第1話をクリアしたら入口が開き、一言が出る`, s.hub && s.intro, JSON.stringify(s));
            await shot('first-4-hub-open');
            await page.evaluate(() => document.querySelector('[data-rhythm-hub-intro-ok]')?.click()); await page.waitForTimeout(500);
            check(`${tag} 一言は閉じると消える`, !(await state()).intro);
            // ⑦ あとから変える: レーンの子を押す → 名前と染めの段(3体そろうまでは入れ替えなし)→ 名前
            await page.evaluate(() => document.querySelector('[data-rhythm-hub-slot]')?.click());
            const row = await page.waitForSelector('[data-beat-quest-look-row]', { timeout: 5000 }).then(() => true).catch(() => false);
            check(`${tag} レーンの子の窓に名前と染め(3体そろうまでも開ける)`, row);
            await page.waitForTimeout(400); await shot('look-4-later-row');
            await page.evaluate(() => document.querySelector('[data-beat-quest-look-open="name"]')?.click());
            await page.waitForSelector('[data-beat-quest-look="name"]', { timeout: 5000 }).catch(() => {});
            await page.fill('[data-beat-quest-look-name]', 'ピーちゃん').catch(() => {});
            await page.waitForTimeout(300); await shot('look-5-later-name');
            await page.evaluate(() => document.querySelector('[data-beat-quest-look-ok]')?.click()); await page.waitForTimeout(800);
            const nm = await page.evaluate(() => (document.querySelector('[data-rhythm-hub-slot] .plate b') || {}).textContent || '');
            check(`${tag} 変えた名前が入口に出る`, nm === 'ピーちゃん', nm);
            // ⑦ 仲間が入る話(第2話)を始める → お話のあとに仲間の名前付け
            await page.evaluate(() => { void beatQuestStoryBegin(2, 2); });
            for (let i = 0; i < 40 && !(await page.locator('[data-beat-quest-look="name"]').count()); i++) { await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /スキップ/.test(x.innerText || x.getAttribute('aria-label') || '')); if (b) b.click(); }); await page.waitForTimeout(400); }
            const joinTxt = await page.evaluate(() => (document.querySelector('[data-beat-quest-look="name"] .hd p') || {}).textContent || '');
            check(`${tag} 仲間が入った直後に名前を付ける窓`, /仲間になった/.test(joinTxt), joinTxt);
            await shot('look-3-join-name');
          } else check(`${tag} 先へ進んでいる人は入口がそのまま(一言も出ない)`, s.hub && !s.intro && !s.story, JSON.stringify(s));
        }
        check(`${tag} 画面のエラーが無い`, errors.length === 0, errors.slice(0, 2).join(' / ').slice(0, 200));
        await ctx.close();
      }
    }
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
