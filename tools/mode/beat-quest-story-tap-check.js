#!/usr/bin/env node
// ビートクエストのお話で、押したら必ずすぐ反応するかを、第1〜10話の全部の行で確かめる(社長 12/27 r1226-270「タップできるのに進まない」)。
//   node tools/mode/beat-quest-story-tap-check.js
// 見る事: 出た直後に押しても 300 ミリ秒以内に「演出が最後まで進む」か「次の行へ行く」/ 1回の押しで2行は進まない / 続けて押しても、最後の行まで順番どおり /
//   お話を続けて押した勢いで、選ぶ画面と名前の窓のボタンを押してしまわない / イベントなどほかのお話の待ち(holdMs)は今までどおり
// 保存は試しの端末の中だけ。本番の Supabase には触らない。
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require('../boot/quiet-boot-seed');
const ROOT = path.resolve(__dirname, '..', '..'), PORT = Number(process.env.PORT) || 8968, LIMIT = 300;
let failed = 0; const check = (name, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${d ? ` — ${d}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((r) => { const s = http.createServer((q, res) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
(async () => {
  let chromium; try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (_) { try { ({ chromium } = require('playwright')); } catch (_e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); } }
  const server = await serve(), browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  try {
    const page = await (await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true })).newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co|functions\/v1/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(() => { if (sessionStorage.getItem('mh_check_seeded')) return; const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true); put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); localStorage.setItem('mh_beat_quest_preview_proto', '1'); });
    for (const s of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[s]());
    await page.addInitScript(() => { sessionStorage.setItem('mh_check_seeded', '1'); });
    const until = async (fn, n = 60) => { for (let i = 0; i < n; i++) { if (await page.evaluate(fn)) return true; await page.waitForTimeout(150); } return false; };
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 80 && !(await page.locator('.mh-home-player').count()); i++) { await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {}); await page.waitForTimeout(400); }
    for (let i = 0; i < 10; i++) { const hit = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|(?:分|わ)かった！?)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); if (!hit) break; await page.waitForTimeout(300); }
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await until(() => !!document.querySelector('[data-rhythm-mode-hub]')); await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
    check('第1話の始まりが開く', await until(() => !!document.querySelector('[data-event-story="bq_ch1_ep1_pre"]')));
    // 画面の上のほう(絵の所)を、出た直後から押し続ける。反応 = 動いている演出が無くなる・ページが替わる・閉じる
    const tapAll = (id) => page.evaluate(async ({ id, LIMIT }) => {
      const $ = () => document.querySelector('[data-event-story]'), frame = () => new Promise((r) => requestAnimationFrame(() => r())), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const pageNo = () => { const m = /(\d+)\s*\/\s*(\d+)/.exec(($() || {}).innerText || ''); return m ? [Number(m[1]), Number(m[2])] : null; };
      const moving = () => ($() ? $().getAnimations({ subtree: true }).filter((a) => { const t = a.effect.getComputedTiming(); return a.playState === 'running' && Number.isFinite(t.endTime); }).length : 0);
      if (id) { beatQuestStoryAfter = null; window.mhBeatQuestPlayStory(id); } for (let i = 0; i < 60 && !pageNo(); i++) await frame();
      const total = (pageNo() || [0, 0])[1], slow = [], jump = []; let worst = 0, taps = 0;
      for (let guard = 0; guard < total * 6 && $(); guard++) {
        const was = pageNo(), mv = moving(), t0 = performance.now(); document.elementFromPoint(innerWidth / 2, 12).click(); taps++;
        let ok = false; while (performance.now() - t0 < 4200) { const now = pageNo(); if (!$() || !now || now[0] !== was[0] || (mv && moving() < mv)) { ok = true; break; } await frame(); }
        const ms = performance.now() - t0; worst = Math.max(worst, ms); if (!ok || ms > LIMIT) slow.push(`${was[0]}行目 ${Math.round(ms)}ms`);
        const now = $() && pageNo(); if (now && now[0] - was[0] > 1) jump.push(`${was[0]}→${now[0]}`); await wait(16);
      }
      return { total, taps, worst: Math.round(worst), slow, jump, open: !!$() };
    }, { id, LIMIT });
    const pre = await tapAll(''); check('第1話の始まり: 押すたびにすぐ反応し、最後まで進む', pre.total > 10 && !pre.slow.length && !pre.jump.length && !pre.open, JSON.stringify(pre));
    // そのまま同じ勢いで押し続けても、選ぶ画面の札を押してしまわない
    await until(() => !!document.querySelector('[data-beat-quest-starter]'));
    const box = await page.evaluate(() => { const r = document.querySelector('[data-beat-quest-starter-card]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    for (let i = 0; i < 8; i++) { await page.mouse.click(...box); await page.waitForTimeout(110); }
    check('続けて押している間は、選ぶ画面の札が選ばれない', await page.evaluate(() => !document.querySelector('[data-beat-quest-starter-card][aria-pressed="true"]')));
    await until(() => !document.querySelector('[data-beat-quest-calm]'), 40); await page.mouse.click(...box); await page.waitForTimeout(150);
    check('指を止めてから押せば選べる', await page.evaluate(() => !!document.querySelector('[data-beat-quest-starter-card][aria-pressed="true"]')));
    await page.evaluate(() => { BEAT_QUEST_STARTER_ASK.set(null); BEAT_QUEST_STORE.get().starter = { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] }; });
    let lines = 0, worst = 0; const bad = [];
    for (let no = 1; no <= 10; no++) { const r = await tapAll(`bq_ch1_ep${no}_read`); lines += r.total; worst = Math.max(worst, r.worst); if (!r.total || r.slow.length || r.jump.length || r.open) bad.push(`第${no}話 ${JSON.stringify(r)}`); }
    check(`第1〜10話の全部の行で、押したら${LIMIT}ミリ秒以内に反応し、1回の押しで1行より多く進まない`, lines > 250 && !bad.length, `${lines}ページ・いちばん遅い反応 ${worst}ms ${bad.join(' / ').slice(0, 600)}`);
    // 画面いっぱいの見せ場(r1226-361): 会話の窓はしまわれ、押さなくても4秒ほどで次の行へ進み、窓が戻る
    for (const [ep, want] of [['ep3', 'join,'], ['ep5', 'three,join,']]) { const big = await page.evaluate(async (ep) => {
      const $ = (q) => document.querySelector(q), wait = (ms) => new Promise((r) => setTimeout(r, ms)), kind = () => ($('[data-bq-big]') || { dataset: {} }).dataset.bqBig || '';
      beatQuestStoryAfter = null; window.mhBeatQuestPlayStory(`bq_ch1_${ep}_end`); for (let i = 0; i < 300 && !kind(); i++) { document.elementFromPoint(innerWidth / 2, 12)?.click(); await wait(20); }
      const seen = [kind()], ms = []; await wait(500); const hid = $('[data-story-sheet]').getBoundingClientRect().top >= innerHeight && getComputedStyle($('[data-story-sheet]')).visibility === 'hidden';
      for (let n = 0; n < (ep === 'ep3' ? 1 : 2); n++) { const was = kind(), t = performance.now(); while (kind() === was && performance.now() - t < 6000) await wait(20); ms.push(Math.round(performance.now() - t) + (n ? 0 : 500)); seen.push(kind()); }
      await wait(500); const back = $('[data-story-sheet]').getBoundingClientRect().bottom <= innerHeight + 1; return { seen, ms, hid, back };
    }, ep);
    check(`大きい見せ場(${ep})は、会話の窓をしまい、押さなくても次へ進んで、窓がすぐ戻る`, big.seen.join() === want && big.ms.every((x) => x > 2500 && x < 4600) && big.hid && big.back, JSON.stringify(big)); }
    await page.evaluate(() => { beatQuestLookAskStory(['Mocchi'], 'join', () => {}); }); await until(() => !!document.querySelector('[data-beat-quest-look="name"]'));
    const okBox = await page.evaluate(() => { const r = document.querySelector('[data-beat-quest-look-ok]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    for (let i = 0; i < 8; i++) { await page.mouse.click(...okBox); await page.waitForTimeout(110); }
    check('続けて押している間は、名前の窓が決まらない', await page.locator('[data-beat-quest-look="name"]').count() === 1);
    await until(() => !document.querySelector('[data-beat-quest-calm]'), 40); await page.mouse.click(...okBox);
    check('指を止めてから押せば、色の窓へ進む', await until(() => !!document.querySelector('[data-beat-quest-look="dye"]'), 20));
    const app = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/60-app.jsx'), 'utf8'); check('ほかのお話の待ち(holdMs)は今までどおり残っている', /else\{\s*const holdMs=Number\(line\.holdMs\);/.test(app));
    check('画面のエラーが無い', !errors.length, errors.slice(0, 2).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})();
