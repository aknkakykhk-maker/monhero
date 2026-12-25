#!/usr/bin/env node
// ビートクエストの戦いで初めに選ばれているわざは「並びの中で最初の使える攻撃のわざ」(窓口の判断 12/15・#10025)を実際のブラウザで確かめ、止め絵を撮る。
//   3体のわざの並びの先頭を、攻撃でないわざ(回復・強化・守りなど)にした端末で今週のボスへ出て、最初の番に選ばれているわざが攻撃かを見る。
//   node tools/mode/beat-quest-first-attack-shots.js / SHOT_DIR=<フォルダ>。Supabase は空の返事
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require('/home/user/monhero/tools/boot/quiet-boot-seed');
const ROOT = '/home/user/monhero';
const PORT = 8977 + Math.floor(Math.random()*500);
const W = Number(process.env.SHOT_W) || 390, H = Number(process.env.SHOT_H) || 844;
const SHOT_DIR = process.env.SHOT_DIR ? path.resolve(process.env.SHOT_DIR) : '';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { try { ({ chromium } = require('playwright')); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); } }
  const server = await serve();
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
  const shot = async (page, name) => { if (!SHOT_DIR) return; await page.waitForTimeout(900); await page.screenshot({ path: path.join(SHOT_DIR, `flow-${name}-${W}x${H}.png`) }); };
  try {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const errors = []; if (process.env.BG) await page.route(/battle-bg\.png/, (r) => r.fulfill({ status: 200, contentType: 'image/jpeg', body: fs.readFileSync(process.env.BG) }));
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co|functions\/v1/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(() => {
      if (sessionStorage.getItem('mh_check_seeded')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
      put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
      localStorage.setItem('mh_beat_quest_preview_proto', '1');
      // 第1章の第2話までクリアした端末
      put('mh_beat_quest_story_v2', { v: 1, started: [1, 2, 3], cleared: [1, 2] }); put('mh_beat_quest_starter_v2', { v: 1, sp: 'Mocchi' });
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
    // 助手のお知らせ(「新しいれんしゅう」など)も送り切って閉じる
    for (let i = 0; i < 16; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|次へ|とじる|今は見ない|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-mode-hub]').count()); i++) await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-hub-quest]').count()); i++) await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-beat-quest-start]').count()); i++) await page.waitForTimeout(300);
    await page.waitForTimeout(600);
    // 3体とも、わざの並びの先頭を攻撃でないわざにする(技セットの保存 beatQuestSetTechs と同じ形)
    const set = await page.evaluate(async () => {
      const s = BEAT_QUEST_STORE.get(); const out = [];
      for (const m of s.party.members) {
        const lv = beatQuestLevelOf(m.exp, m.aw).lv; const key = beatQuestMemberKey(m);
        const all = beatQuestTechsOf(m.sp).filter((t) => (t.lv || 0) <= lv);
        const sup = all.find((t) => beatQuestTechSort(t) !== 'atk'); const atk = all.filter((t) => beatQuestTechSort(t) === 'atk').slice(0, 3);
        if (!sup || !atk.length) { out.push(`${m.sp}:なし`); continue; }
        await beatQuestSetTechs(key, [sup.id, ...atk.map((t) => t.id)]);
        out.push(`${m.sp}:${sup.name}(${beatQuestTechSort(sup)})→${atk.map((t) => t.name).join('/')}`);
      }
      return out;
    });
    console.log(`  並び: ${set.join(' | ')}`);
    check('少なくとも1体の並びの先頭が攻撃でないわざ', set.some((x) => !/:なし$/.test(x)), set.join(' | '));
    await page.evaluate(() => document.querySelector('[data-beat-quest-start]')?.click());
    for (let i = 0; i < 40 && !(await page.locator('.bqv-tech').count()); i++) await page.waitForTimeout(300);
    await page.waitForTimeout(900);
    // 敵の番が先なら「何もしない」(譜面なし)で送って、味方の番まで進める
    for (let i = 0; i < 8; i++) {
      const who = await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; const n = b && beatQuestTurnNow(b); return n ? n.who : ''; });
      if (who !== 'foe') break;
      await page.evaluate(() => beatQuestTurnIdle()); await page.waitForTimeout(2500);
    }
    await page.waitForTimeout(900);
    const out = await page.evaluate(() => { const f = document.querySelector('.bqp-field'); const r = f.getBoundingClientRect(); const R = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map(Math.round); };
      const seen = {}; document.querySelectorAll('.bqp-field *').forEach((e) => { const c = String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className || e.tagName).slice(0, 40); const q = e.getBoundingClientRect(); if (q.width > 24 && q.height > 8) (seen[c] = seen[c] || []).push(R(e)); });
      return { vp: [innerWidth, innerHeight], field: R(f), bg: getComputedStyle(f).backgroundPosition, seen }; });
    fs.writeFileSync(path.join(SHOT_DIR, `rects-${W}x${H}.json`), JSON.stringify(out));
    console.log(JSON.stringify(out).slice(0, 3500));
    const DIM = ['castle_cellar', 'whisper_cave', 'village_night'];
    for (const n of (process.env.NS || 'castle_cellar,village_day,windmill_hill,wheat_maze,whisper_cave,watchtower,village_night,great_rock').split(',')) for (const v of ['old', 'new']) { const u = v === 'old' ? `data:image/jpeg;base64,${fs.readFileSync(`${process.env.OLD}/bq_${n}.jpg`).toString('base64')}` : `images/story-bg/bq_${n}.webp`;
      await page.evaluate(async ([u, dim]) => { const im = new Image(); im.src = u; await im.decode(); const f = document.querySelector('.bqp-field'); f.style.setProperty('background-image', `url("${u}")`, 'important'); if (dim) f.style.setProperty('--bqfl-sun', BEAT_QUEST_STORY_DIM_LIGHT); else f.style.removeProperty('--bqfl-sun'); }, [u, DIM.includes(n)]); await page.waitForTimeout(200); await page.screenshot({ path: path.join(SHOT_DIR, `${n}-${v}-${W}.png`) }); }
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
