#!/usr/bin/env node
// 技ランクの試し打ち(デバッグ画面・#10174)に足した曲選び(48曲・#10177 の引き取り)を、実際のブラウザで開いて確かめ、止め絵を撮る。
//   デバッグ設定の入口(合言葉)は通らず、試し打ちの画面部品 BeatQuestTrialRankScreen だけを画面の上に重ねて開く(撮るブラウザの中だけ)。
//   node tools/mode/beat-quest-rank-trial-song-shots.js [--out <フォルダ>] [--sizes 390x844,844x390]
// 見ること:
//   ・買っていない端末(有料の曲なし)と、有料の曲を全部持っている端末で、選べる曲の数(ぽっけの見込み 32 / 48)
//   ・買っていない端末に、有料の曲(ココ☆ナツ・Battle #5・BRAND NEW SKY)が出ない
//   ・3曲(Close To Your Heart・ヒューマノイド・持っている時の BRAND NEW SKY)でランク3を叩き(何も押さない)、最後まで進んで結果の表に戻る。
//     表には曲とランクごとの成績が出て、別の曲へ替えると空に戻る(曲をまたいで混ざらない)
//   ・保存のキー(mh_*)に書き込まない(試し打ちの前後で同じ)
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = argOf('--out', '') ? path.resolve(argOf('--out', '')) : '';
const SIZES = String(argOf('--sizes', '390x844')).split(',').map((s) => s.split('x').map(Number));
const PORT = 8800 + Math.floor(Math.random() * 150);
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${String(detail).slice(0, 200)}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていない'); process.exit(0); }
  const server = await serve();
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] } : {});
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  try {
    for (const [W, H] of SIZES) for (const allOwned of [false, true]) {
      const tag = `${allOwned ? 'owned' : 'free'}-${W}x${H}`;
      const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 600, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      await page.route(/supabase\.co|functions\/v1/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await page.addInitScript(() => {
        if (sessionStorage.getItem('mh_check_seeded')) return;
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
        put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
        put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
      });
      await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed());
      await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
      await page.addInitScript(() => { sessionStorage.setItem('mh_check_seeded', '1'); });
      const clickText = (s) => page.evaluate((src) => { const rx = new RegExp(src); const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && rx.test((b.innerText || '').replace(/\s+/g, ' ').trim()) && !b.closest('[data-event-story]')); if (!x) return false; x.click(); return true; }, s);
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      for (let i = 0; i < 80; i++) {
        if (await page.locator('.mh-home-player').count()) break;
        await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {});
        await page.waitForTimeout(500);
      }
      for (let i = 0; i < 16; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|次へ|とじる|今は見ない|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
      // 有料の曲を全部持っている端末: 持っている曲の印(撮るブラウザの中だけ)を、有料の曲と組の版の持ち主の id で埋めてから画面を開く
      if (allOwned) await page.evaluate(() => { const ids = [...new Set([...Object.keys(RHYTHM_SONG_PRICES), ...RHYTHM_SONGS.map((x) => rhythmSongOwnerId(x.songId))])]; localStorage.setItem(RHYTHM_SONG_OWNED_KEY, JSON.stringify(ids)); RHYTHM_SONG_OWNED.replace(ids); });
      // 落ちた時の見張りの記録(mh_crash_watch_v1・mh_screen_trail_v1)は、試し打ちと関係なくゲームが書くので比べない
      const before = await page.evaluate(() => { const NOT_SAVE = new Set(['mh_crash_watch_v1', 'mh_screen_trail_v1']); return JSON.stringify(Object.keys(localStorage).filter((k) => k.startsWith('mh_') && !NOT_SAVE.has(k)).sort().map((k) => [k, localStorage.getItem(k)])); });
      await page.evaluate(() => {
        const host = document.createElement('div'); host.id = 'bq-trial-host';
        host.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;background:#020617';
        document.body.appendChild(host);
        ReactDOM.createRoot(host).render(React.createElement(BeatQuestTrialRankScreen, { settings: normalizeRhythmSettings({}), onClose: () => {} }));
      });
      await page.waitForSelector('[data-bq-rank-trial-song]', { timeout: 15000 });
      await page.waitForTimeout(800);
      const list = await page.evaluate(() => [...document.querySelectorAll('[data-bq-rank-trial-song] option')].map((o) => [o.value, o.textContent]));
      const ids = list.map((x) => x[0]);
      const paid = ['coconatsu', 'battle_5', 'brand_new_sky'].filter((id) => ids.includes(id));
      console.log(`  ${tag}: ${list.length}曲`);
      if (process.env.DBG) console.log('  出ない候補: ' + await page.evaluate((ids) => [...Object.keys(BEAT_QUEST_SONG_GRID), ...Object.keys(BEAT_QUEST_TRIAL_EXTRA_GRID)].filter((x) => !ids.includes(x)).map((x) => `${x}(曲の表に${RHYTHM_SONGS.some((s) => s.songId === x) ? 'ある' : '無い'}・一覧に${rhythmDemoSongs(RHYTHM_SONGS).some((s) => s.songId === x) ? 'ある' : '無い'}・鍵${rhythmSongLocked(x, RHYTHM_SONG_OWNED.get())})`).join(' '), ids));
      if (allOwned) check(`${tag}: 有料の曲を全部持っていると48曲すべて選べる`, list.length === 48, String(list.length));
      else {
        check(`${tag}: 買っていない端末で選べる曲の数(見込み 32)`, list.length === 32, String(list.length));
        check(`${tag}: 買っていない端末に有料の曲(ココ☆ナツ・Battle #5・BRAND NEW SKY)が出ない`, paid.length === 0, paid.join(','));
      }
      if (OUT) await page.screenshot({ path: path.join(OUT, `list-${tag}.png`) });
      const songs = allOwned ? ['close_to_your_heart', 'humanoid', 'brand_new_sky'] : ['close_to_your_heart', 'humanoid'];
      for (const songId of songs) {
        if (!ids.includes(songId)) { check(`${tag}: ${songId} が選べる`, false); continue; }
        await page.selectOption('[data-bq-rank-trial-song]', songId); await page.waitForTimeout(300);
        check(`${tag} ${songId}: 曲を替えると表の成績は空(曲をまたいで混ざらない)`, (await page.locator('[data-bq-rank-trial-row="3"] [data-bq-rank-trial-rate]').innerText()).trim() === '—');
        await page.evaluate(() => document.querySelector('[data-bq-rank-trial-start="3"]').click());
        const played = await page.waitForSelector('[data-bq-rank-trial-play="3"]', { timeout: 15000 }).then(() => true).catch(() => false);
        check(`${tag} ${songId}: ランク3の演奏が始まる`, played);
        await page.waitForTimeout(3500);
        if (OUT) await page.screenshot({ path: path.join(OUT, `play-${songId}-${tag}.png`) });
        // 何も押さずに最後まで(全部 MISS)。結果の表へ戻るまで待つ
        for (let i = 0; i < 120 && (await page.locator('[data-bq-rank-trial-play]').count()); i++) {
          await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.offsetParent && /^(結果へ|つづける|閉じる|OK|戻る|もどる)$/.test((b.innerText || '').trim()))?.click());
          await page.waitForTimeout(250);
        }
        const rate = (await page.locator('[data-bq-rank-trial-row="3"] [data-bq-rank-trial-rate]').innerText().catch(() => '')).trim();
        const miss = (await page.locator('[data-bq-rank-trial-row="3"] [data-bq-rank-trial-miss]').innerText().catch(() => '')).trim();
        check(`${tag} ${songId}: 最後まで進んで結果の表に戻り、成績が出る`, rate !== '' && rate !== '—' && miss === '37', `成績 ${rate} ミス ${miss}`);
        if (OUT) await page.screenshot({ path: path.join(OUT, `done-${songId}-${tag}.png`) });
      }
      const after = await page.evaluate(() => { const NOT_SAVE = new Set(['mh_crash_watch_v1', 'mh_screen_trail_v1']); return JSON.stringify(Object.keys(localStorage).filter((k) => k.startsWith('mh_') && !NOT_SAVE.has(k)).sort().map((k) => [k, localStorage.getItem(k)])); });
      const changed = (() => { const a = new Map(JSON.parse(before)), b = new Map(JSON.parse(after)); return [...new Set([...a.keys(), ...b.keys()])].filter((k) => a.get(k) !== b.get(k)); })();
      check(`${tag}: 保存のキー(mh_*)に書き込まない`, before === after, changed.join(' '));
      check(`${tag}: 画面のエラーが無い`, errors.length === 0, errors.slice(0, 2).join(' / '));
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
