#!/usr/bin/env node
// ビートクエストの題の画面と旅の絵(社長 12/27 r1226-226〜229)を実際のブラウザで通す。
//   相棒を選んでいない端末で第1話 → 題の画面 →「始める」→ 旅の絵(1回だけ)→ 始まりの前半(相棒選びは飛ばさない)。
//   割り付け(ロゴ・3体・ボタン)を6つの大きさで計算して、重なり・はみ出しを見る。保存のキーを増やさない
//   node tools/mode/beat-quest-opening-check.js                    … 確かめるだけ
//   SHOT_DIR=<フォルダ> node tools/mode/beat-quest-opening-check.js … 止め絵も撮る(縦 390×844。SHOT_W / SHOT_H で替える)
//   保存は試しの端末の中だけ。共有の合計(Supabase)は空の返事にしてある(本番の表には触らない)
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = Number(process.env.PORT) || 8973;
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
  const shot = async (page, name) => { if (!SHOT_DIR) return; await page.waitForTimeout(900); await page.screenshot({ path: path.join(SHOT_DIR, `opening-${name}-${W}x${H}.png`) }); };
  try {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 600, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && process.env.DBG) console.log('CONSOLE', m.text().slice(0, 300)); });
    await page.route(/supabase\.co|functions\/v1/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(() => {
      if (sessionStorage.getItem('mh_check_seeded')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
      put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
      localStorage.setItem('mh_beat_quest_preview_proto', '1');
      localStorage.removeItem('mh_beat_quest_starter_v1'); // 相棒をまだ選んでいない端末
      localStorage.removeItem('mh_beat_quest_story_v1');
    });
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed());
    await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.addInitScript(() => { sessionStorage.setItem('mh_check_seeded', '1'); window.__mhBeatQuestSkipOpening = false; });
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    const clickText = (s) => page.evaluate((src) => { const rx = new RegExp(src); const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && rx.test((b.innerText || '').replace(/\s+/g, ' ').trim()) && !b.closest('[data-event-story]')); if (x) x.click(); return !!x; }, s);
    for (let i = 0; i < 80; i++) {
      if (await page.locator('.mh-home-player').count()) break;
      await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む|画面をタップ/ }).first().click({ timeout: 800 }).catch(() => {});
      await page.waitForTimeout(500);
    }
    for (let i = 0; i < 10; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
    const waitFor = async (fn, n = 40) => { for (let i = 0; i < n; i++) { if (await page.evaluate(fn)) return true; await page.waitForTimeout(200); } return false; };
    const keysBefore = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('mh_beat_quest_')).sort().join(','));
    const toQuest = async () => {
      await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
      for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-mode-hub]').count()); i++) await page.waitForTimeout(300);
      await page.waitForTimeout(600);
      await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
    };
    await toQuest();
    check('① 相棒を選んでいない端末は、前半のお話の前に題の画面', await waitFor(() => !!document.querySelector('[data-beat-quest-opening="end"]'), 60) && await page.locator('[data-event-story]').count() === 0);
    check('① 押さなくても、少しで「始める」が出る', await waitFor(() => !!document.querySelector('[data-beat-quest-opening-go]'), 60));
    await shot(page, 'title');
    const text = await page.evaluate(() => document.querySelector('[data-beat-quest-opening]').innerText);
    check('① 字は「演奏で戦う RPG」と「始める」だけ(社長 12/27 r1226-226。「つづきから」は出さない)', /演奏で戦う RPG/.test(text) && /始める/.test(text) && !/つづきから/.test(text), text.replace(/\s+/g, ' '));
    // 絵: キャンバスが画面いっぱいで、何も描けていない(1色)ままでない
    { const t = await page.evaluate(() => { const c = document.querySelector('[data-beat-quest-title-art]'), r = c.getBoundingClientRect(), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); const step = Math.max(1, Math.floor(d.length / 4 / 400)) * 4; for (let i = 0; i < d.length; i += step) s.add(`${d[i] >> 4},${d[i + 1] >> 4},${d[i + 2] >> 4}`); return { colors: s.size, fit: r.width >= innerWidth - 1 && r.height >= innerHeight - 1, doc: document.documentElement.scrollWidth <= innerWidth + 1 }; });
      check('① 題の絵が画面いっぱいに描けている・横にはみ出さない', t.colors >= 20 && t.fit && t.doc, JSON.stringify(t)); }
    // 割り付け: ロゴ・3体・ボタンが画面の中で、重なってはいけない物が重ならない(4つの大きさ + 切り欠き)
    { const bad = await page.evaluate(() => { const out = []; for (const [w, h, sa] of [[390, 844, { t: 47, r: 0, b: 34, l: 0 }], [320, 568, { t: 0, r: 0, b: 0, l: 0 }], [844, 390, { t: 0, r: 47, b: 21, l: 47 }], [568, 320, { t: 0, r: 0, b: 0, l: 0 }], [430, 932, { t: 59, r: 0, b: 34, l: 0 }], [820, 1180, { t: 24, r: 0, b: 20, l: 0 }]]) {
      const L = bqtLayout(w, h, sa), lh = L.logo.w * 0.3275, x0 = L.logo.x - L.logo.w / 2, tag = `${w}x${h}`; if (x0 < sa.l || L.logo.x + L.logo.w / 2 > w - sa.r) out.push(`${tag} ロゴが横に出る`); if (L.logo.y - lh / 2 < sa.t + 44) out.push(`${tag} ロゴが右上のボタンに掛かる`); if (L.btn.y + 58 > h - sa.b) out.push(`${tag} ボタンが下に出る`);
      const T = L.team, head = T.tiger[1] - T.tiger[2] * 0.735; if (!L.wide && head < L.words.y + 34) out.push(`${tag} 字がライガーの頭に掛かる`); if (T.mocchi[0] - T.mocchi[2] * 0.451 < sa.l - 1) out.push(`${tag} 大槌が左で切れる`); const right = T.suezo[0] + T.suezo[2] * 0.283; if (right > (L.wide ? x0 + 8 : w)) out.push(`${tag} スエゾーが右で当たる`); if (Math.max(T.suezo[1], T.mocchi[1]) > (L.wide ? h : L.btn.y)) out.push(`${tag} 足がボタンに掛かる`); }
      return out; }); check('① ロゴ・3体・ボタンが、どの大きさでも画面の中で重ならない', !bad.length, bad.join(' / ')); }
    await page.evaluate(() => document.querySelector('[data-beat-quest-opening-go]')?.click());
    const section = id => page.locator('[data-event-story="' + id + '"]');
    const skipSection = async id => {
      const root = section(id); await root.waitFor({ timeout:15000 }); if (await root.locator('[aria-label*="。次へ"]').count()) await root.locator('[aria-label*="。次へ"]').first().click(); const skip = root.getByRole('button',{name:/^スキップ/}).first();
      await skip.click(); if (await root.isVisible()) { const yes=root.getByRole('button',{name:/^(スキップする|はい|スキップ)$/}).last(); if(await yes.isVisible())await yes.click(); }
      await root.waitFor({state:'detached',timeout:10000});
    };
    check('① タイトルを開いた直後は小包から', await waitFor(() => !!document.querySelector('[data-event-story="bq_ch1_ep1_parcel"]'),60));
    await shot(page,'parcel'); await skipSection('bq_ch1_ep1_parcel');
    check('① 小包の次に短い第0章だけが開く',await waitFor(() => !!document.querySelector('[data-event-story="bq_ch1_ep1_prologue"]') && !document.querySelector('[data-beat-quest-opening]'),60));
    await shot(page,'young'); await skipSection('bq_ch1_ep1_prologue');
    // 旅の絵: 1回だけ。押すと次の場面へ進む・言葉が1つ出る・右上で全部飛ばせる
    check('① 第0章の次に旅の絵へ', await waitFor(() => !!document.querySelector('[data-beat-quest-opening="trip"]'), 60) && await page.locator('[data-beat-quest-opening-skip]').count() === 1);
    for (let i = 0; i < 6; i++) { await page.evaluate(() => document.querySelector('[data-beat-quest-opening="trip"]')?.click()); await page.waitForTimeout(120); if (i === 2) await shot(page, 'trip'); }
    check('① 旅の絵の終わりに「消えた歌を、取り戻せ」', await waitFor(() => /消えた歌を、取り戻せ/.test((document.querySelector('[data-beat-quest-trip-line]') || {}).textContent || ''), 40));
    { const bad = await page.evaluate(() => { const el = document.querySelector('[data-beat-quest-trip-line]'), out = []; if (!el) return ['言葉が無い']; const an = el.getAnimations(), one = parseFloat(getComputedStyle(el).fontSize) * 1.9; an.forEach((a) => a.pause());
      for (const w of [390, 320]) for (const ms of [0, 200, 600, 1100]) { el.style.width = `${w}px`; el.style.right = 'auto'; an.forEach((a) => { a.currentTime = ms; }); const r = document.createRange(); r.selectNodeContents(el); const lines = new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size; if (lines !== 1 || el.offsetHeight > one || (w >= innerWidth && el.scrollWidth > w + 1)) out.push(`${w}幅 ${ms}ms ${lines}行 ${el.scrollWidth}`); } el.style.width = ''; el.style.right = ''; an.forEach((a) => a.play()); return out; });
      check('① その言葉は、出はじめから1行(r1226-266)', !bad.length, bad.join(' / ')); }
    await shot(page, 'line');
    // 始まりは前半だけ(2026-12-24 書き直し・r1223-252)。第0章はこの前に終えた。地図からの回想は別
    const preOk = () => page.evaluate(() => { const pre = beatQuestLiveStoryOf('bq_ch1_ep1_pre').script; return !!pre[pre.length - 1].pickHere && !pre.some((l) => l && (l.need === 'pick' || /^第0章/.test(l.fxText || ''))) && pre.some((l) => /第1話 旅立ちの朝/.test((l && l.fxText) || '')); });
    check('② 旅の絵が終わると始まりの前半(相棒選びの前)へ', await waitFor(() => !!document.querySelector('[data-event-story="bq_ch1_ep1_pre"]'), 40) && await page.locator('[data-beat-quest-opening]').count() === 0);
    check('② その台本に第0章は無く、相棒を選ぶ行で終わる(相棒の名前の行は無い)', await preOk());
    // 閉じて開き直すと(相棒はまだ)もう一度出て、スキップでも前半へ進む
    await page.reload({ waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 80; i++) { if (await page.locator('.mh-home-player').count()) break; await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む|画面をタップ/ }).first().click({ timeout: 800 }).catch(() => {}); await page.waitForTimeout(500); }
    for (let i = 0; i < 10; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
    await toQuest();
    check('③ 相棒が決まるまでは開き直すともう一度出る', await waitFor(() => !!document.querySelector('[data-beat-quest-opening]'), 60));
    await waitFor(() => !!document.querySelector('[data-beat-quest-opening-go]'), 60); await page.evaluate(() => document.querySelector('[data-beat-quest-opening-go]').click());
    check('③ 2回目は旅の絵を出さずに前半へ進む(相棒選びは飛ばさない)', await waitFor(() => !!document.querySelector('[data-event-story="bq_ch1_ep1_pre"]'), 40) && await page.locator('[data-beat-quest-opening]').count() === 0 && await preOk());
    const keysAfter = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('mh_beat_quest_') && !/_(story|tx|ui|best|rank|weekly|party)_v\d$/.test(k)).sort().join(','));
    check('④ 題の画面と旅の絵は保存のキーを増やさない(見た印は遊び方の案内と同じ箱)', !/opening|title|trip/.test(keysAfter), keysAfter);
    void keysBefore;
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
