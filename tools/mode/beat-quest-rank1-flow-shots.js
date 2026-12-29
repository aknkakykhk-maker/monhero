#!/usr/bin/env node
// 第1話の最初の戦闘と山場で、技ランク1の演奏(味方の番)を時刻ごとに撮る(社長 12/19「まずは素直な動き」・速さの演出を外した直しの見せ方)。
//   見る印の端末で第1話(譜面の段1)を始め、最初の手下の戦いで攻撃の演奏を撮る → 手下の体力を1にして倒して進み → 山場の戦いで攻撃の演奏を撮る。
//   隊は相棒モッチーと仲間(第1話の時点は武器なし = 技はその子自身のランク1だけ)。
//   node tools/mode/beat-quest-rank1-flow-shots.js --out <フォルダ> [--tag <名前の頭>] [--frames 8] [--every 700]
//   保存データ(mh_*)は撮るブラウザの中だけ。Supabase は空の返事
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', path.join(ROOT, 'docs', 'progress', 'beat-quest-rank1-plain-2026-12-19', 'shots')));
const TAG = argOf('--tag', 'now'), FRAMES = Number(argOf('--frames', 8)), EVERY = Number(argOf('--every', 700));
const W = 390, H = 844, PORT = 8700 + Math.floor(Math.random() * 200);
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${String(detail).slice(0, 160)}` : ''}`); if (!ok) failed++; };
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
  fs.mkdirSync(OUT, { recursive: true });
  try {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co|functions\/v1/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(() => {
      if (sessionStorage.getItem('mh_check_seeded')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
      put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
      localStorage.setItem('mh_beat_quest_preview_proto', '1');
      put('mh_beat_quest_open_story_v2', { v: 1, started: [1], cleared: [] }); put('mh_beat_quest_open_starter_v2', { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] });
      put('mh_beat_quest_open_tutorial_v2', { v: 1, seen: ['ep1-pick', 'b1-pick', 'b1-dmg', 'b1-go', 'b2-idle', 'b2-num', 'b2-guard', 'b2-go', 'b3-wear', 'b3-arm', 'b3-go', 'guts-low', 'kill-able', 'next2-spot', 'next2-go', 'next3-spot', 'next3-go', 'map-rec', 'note-hold', 'note-slide', 'note-flick', 'note-sky', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'ep1-crit', 'ep2-guts', 'ep2-order', 'ep2-map', 'ep3-techs', 'drops', 'gear', 'element', 'train', 'weekly'] });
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
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-mode-hub]').count()); i++) await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
    await page.waitForTimeout(2000);
    await page.evaluate(async () => { const p = await beatQuestStoryBegin(1, 1); if (p === false) throw new Error('第1話を始められない'); });
    const toAttack = async () => {
      for (let i = 0; i < 60; i++) {
        if (await page.locator('[data-beat-quest-attack]:not([disabled])').count()) return true;
        if (await page.locator('[data-beat-quest-guard]').count()) { await page.evaluate(() => beatQuestTurnIdle()); await page.waitForTimeout(2500); continue; }
        // 戦いのあとの戦利品は受け取らずに進む(撮るブラウザの中だけ)
        if (await page.locator('[data-beat-quest-loot-skip-yes],body:not(:has([data-beat-quest-loot-skip-yes])) [data-beat-quest-result-skip]').count()) { await page.evaluate(() => document.querySelector('[data-beat-quest-loot-skip-yes],body:not(:has([data-beat-quest-loot-skip-yes])) [data-beat-quest-result-skip]')?.click()); await page.waitForTimeout(800); continue; }
        // 戦利品の詳細の窓が開いていたら「受け取る」(後ろの札より先に見る)
        if (await page.locator('[data-beat-quest-drop-confirm]').count()) { await page.evaluate(() => document.querySelector('[data-beat-quest-drop-confirm]:not([disabled])')?.click()); await page.waitForTimeout(1200); continue; }
        // 戦いの中の「戦利品を1つ選ぶ」: 受け取らないで進む(無ければ1つ目を受け取る)→「次へ」
        if (await page.locator('[data-beat-quest-drop-skip]').count()) { await page.evaluate(() => document.querySelector('[data-beat-quest-drop-skip]')?.click()); await page.waitForTimeout(800); continue; }
        if (await page.locator('[data-beat-quest-loot-ready]:not(:has([aria-pressed="true"])) button,[data-beat-quest-loot-take]:enabled').count()) { await page.evaluate(() => document.querySelector('[data-beat-quest-loot-ready]:not(:has([aria-pressed="true"])) button,[data-beat-quest-loot-take]:enabled')?.click()); await page.waitForTimeout(800); continue; }
        if (await page.locator('[data-beat-quest-drop-gear]').count()) { await page.evaluate(() => document.querySelector('[data-beat-quest-drop-gear]')?.click()); await page.waitForTimeout(800); continue; }
        if (await page.locator('[data-beat-quest-next]').count()) { await page.evaluate(() => document.querySelector('[data-beat-quest-next]')?.click()); await page.waitForTimeout(1200); continue; }
        // 第1話の戦利品は必ず受け取る作り(受け取ると装備が開く): 1つ選んで「受け取る」
        if (await page.locator('[data-beat-quest-result-drops] button').count()) { await page.evaluate(() => document.querySelector('[data-beat-quest-result-drops] button')?.click()); await page.waitForTimeout(800); continue; }
        await clickText('^(次へ|閉じる|とじる|OK|スキップ|▶|次の戦いへ|次の戦い|進む|先へ進む|つづける)$'); await page.waitForTimeout(400);
      }
      return false;
    };
    // 攻撃の演奏を時刻ごとに撮る。選ばれている技の名前とランクも返す
    const playShots = async (scene) => {
      const ready = await toAttack();
      check(`${scene}: 味方の番(攻撃)まで進む`, ready);
      if (!ready) return;
      const tech = await page.evaluate(() => { const s = BEAT_QUEST_STORE.get(); const b = s.battle; const m = b && b.members && b.members[b.now ? b.now.i : 0]; return { foe: b && b.foe && b.foe.name, step: b && b.run && b.run.step, n: b && b.run && b.run.foes && b.run.foes.length }; }).catch(() => ({}));
      await page.evaluate(() => document.querySelector('[data-beat-quest-attack]:not([disabled])').click());
      await page.waitForSelector('[data-rhythm-play-area]', { timeout: 30000 }).catch(() => {});
      for (let i = 0; i < 20 && (await page.locator('[data-beat-quest-play-gate-next]').count()); i++) { await page.evaluate(() => document.querySelector('[data-beat-quest-play-gate-next]')?.click()); await page.waitForTimeout(400); }
      await page.waitForTimeout(900);
      // 物語の戦い(b.run.story)で、いま流れているランク1の譜面に速さの表が付いていない(今週のボスは別・12/19 窓口)
      const st2 = await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; return { story: !!(b && b.run && b.run.story) }; }).catch(() => ({}));
      check(`${scene}: 物語の戦いとして演奏している(b.run.story)`, st2.story === true);
      for (let k = 0; k < FRAMES; k++) { await page.screenshot({ path: path.join(OUT, `${TAG}-${scene}-${String(k + 1).padStart(2, '0')}.png`) }); await page.waitForTimeout(EVERY); }
      console.log(`  ${scene}: ${JSON.stringify(tech)}`);
      for (let i = 0; i < 80 && (await page.locator('[data-rhythm-play-area]').count()); i++) await page.waitForTimeout(250);
    };
    await playShots('first');
    // 山場まで進める(手下・2戦目は体力を1にして、攻撃で倒す)
    for (let fight = 0; fight < 12; fight++) {
      if (!(await toAttack())) break; // 次の戦いの味方の番まで進めてから、山場かどうかを見る
      const st = await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; return b && b.run ? { step: b.run.step, last: b.run.foes.length - 1 } : null; }).catch(() => null);
      console.log(`  進める ${fight}: ${JSON.stringify(st)}`);
      if (st && st.step >= st.last) break;
      await page.evaluate(() => BEAT_QUEST_STORE.update((s) => (s.battle && s.battle.foe ? { battle: { ...s.battle, foe: { ...s.battle.foe, hp: 1 } } } : null)));
      await page.evaluate(() => document.querySelector('[data-beat-quest-attack]:not([disabled])').click());
      await page.waitForSelector('[data-rhythm-play-area]', { timeout: 30000 }).catch(() => {});
      for (let i = 0; i < 120 && (await page.locator('[data-rhythm-play-area]').count()); i++) await page.waitForTimeout(250);
      await page.waitForTimeout(4000);
    }
    const atBoss = await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; return !!(b && b.run && b.run.step >= b.run.foes.length - 1); }).catch(() => false);
    check('山場(第1話の最後の戦い)まで進む', atBoss);
    if (atBoss) await playShots('climax');
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 2).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
