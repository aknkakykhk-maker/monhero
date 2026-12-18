#!/usr/bin/env node
// ビートクエストのオープニング(社長 12/17「オープニング風な流れ」「もう少し冒険感のある入り」)を実際のブラウザで通し、止め絵を撮る。
//   相棒を選んでいない端末で第1話 → オープニング(土地の絵4枚 + 締め)→「始める」→ 始まりの前半(相棒選びは飛ばさない)。
//   スキップでも前半へ進む。題字・小包・鐘・タクト・ムーの字を出さない。保存のキーを増やさない
//   node tools/mode/beat-quest-opening-check.js                    … 確かめるだけ
//   SHOT_DIR=<フォルダ> node tools/mode/beat-quest-opening-check.js … 止め絵も撮る(縦 390×844。SHOT_W / SHOT_H で替える)
//   保存は試しの端末の中だけ。共有の合計(Supabase)は空の返事にしてある(本番の表には触らない)
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8973;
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
    await page.addInitScript(() => {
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
      await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {});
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
    check('① 相棒を選んでいない端末は、前半のお話の前にオープニング', await waitFor(() => !!document.querySelector('[data-beat-quest-opening]'), 60) && await page.locator('[data-event-story]').count() === 0);
    const seen = new Set(); let text = '';
    for (let k = 0; k < 60; k++) {
      const st = await page.evaluate(() => { const r = document.querySelector('[data-beat-quest-opening]'); return r ? [r.getAttribute('data-beat-quest-opening'), r.innerText] : null; });
      if (!st) break;
      if (!seen.has(st[0])) { seen.add(st[0]); text += st[1]; if (SHOT_DIR) { await page.waitForTimeout(st[0] === 'end' ? 1500 : 700); await page.screenshot({ path: path.join(SHOT_DIR, `opening-${st[0]}-${W}x${H}.png`) }); } }
      if (st[0] === 'end') break;
      await page.waitForTimeout(250);
    }
    check('① 土地の絵4枚と締めが、押さなくても順に出る', ['cut1', 'cut2', 'cut3', 'cut4', 'end'].every((x) => seen.has(x)), [...seen].join(' '));
    check('① 締めは「冒険が、始まる」と「始める」', /冒険が、始まる/.test(text) && await page.locator('[data-beat-quest-opening-go]').count() === 1);
    check('① 題字・小包・鐘・タクト・ムーの字を出さない(台本の第1話と重ねない)', !/ビートクエスト|BEAT ?QUEST|小包|ソフト|鐘|タクト|ムー/i.test(text), text.replace(/\s+/g, ' ').slice(0, 120));
    { const w = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, vw: innerWidth })); check('① 横にはみ出さない', w.doc <= w.vw + 1, JSON.stringify(w)); }
    { const t = await page.evaluate(() => { const arts = [...document.querySelectorAll('[data-beat-quest-opening-team] .art')]; return { n: arts.length, out: arts.filter((x) => { const r = x.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1 || r.top < -1; }).length, dark: arts.filter((x) => /brightness\(0\)/.test(getComputedStyle(x).filter)).length }; });
      check('① 締めはモンスター6〜9体を色のある絵で(影にしない)・画面の外へ出ない(社長 12/17)', t.n >= 6 && t.n <= 9 && !t.out && !t.dark, JSON.stringify(t)); }
    await page.evaluate(() => document.querySelector('[data-beat-quest-opening-go]')?.click());
    // 第0章(#10171・12/18): 記録の無い初めての端末では、前半(bq_ch1_ep1_pre)に第0章を差した台本(bq_ch1_ep1_prologue)が流れる。
    //   第0章は「見た」印を保存しない作り。第0章を出さない端末の前半だけの流れは beat-quest-starter-flow-check.js の①'
    const preOk = () => page.evaluate(() => { const pro = beatQuestLiveStoryOf('bq_ch1_ep1_prologue').script, pre = beatQuestLiveStoryOf('bq_ch1_ep1_pre').script;
      const k = (l) => JSON.stringify([l && l.who, l && l.t, l && l.fxText]); const tail = pro.slice(pro.length - pre.length + pre.findIndex((l) => /第1話 旅立ちの朝/.test(l && l.fxText || '')));
      return !!pro[pro.length - 1].pickHere && !pro.some((l) => l && l.need === 'pick') && pre.slice(pre.findIndex((l) => /第1話 旅立ちの朝/.test(l && l.fxText || ''))).map(k).join() === tail.map(k).join(); });
    check('② 「始める」で第0章つきの始まりの前半(相棒選びの前)へ', await waitFor(() => !!document.querySelector('[data-event-story="bq_ch1_ep1_prologue"]'), 40) && await page.locator('[data-beat-quest-opening]').count() === 0);
    check('② その台本は第1話の前半を全部含み、相棒を選ぶ行で終わる(相棒の名前の行は無い)', await preOk());
    // 閉じて開き直すと(相棒はまだ)もう一度出て、スキップでも前半へ進む
    await page.reload({ waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 80; i++) { if (await page.locator('.mh-home-player').count()) break; await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {}); await page.waitForTimeout(500); }
    for (let i = 0; i < 10; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
    await toQuest();
    check('③ 相棒が決まるまでは開き直すともう一度出る', await waitFor(() => !!document.querySelector('[data-beat-quest-opening]'), 60));
    await page.evaluate(() => document.querySelector('[data-beat-quest-opening-skip]')?.click());
    check('③ スキップでも第0章つきの前半へ進む(相棒選びは飛ばさない)', await waitFor(() => !!document.querySelector('[data-event-story="bq_ch1_ep1_prologue"]'), 40) && await page.locator('[data-beat-quest-opening]').count() === 0 && await preOk());
    const keysAfter = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('mh_beat_quest_') && !/_(story|tx|ui|best|rank|weekly|party)_v\d$/.test(k)).sort().join(','));
    check('④ オープニングは保存のキーを増やさない', !/opening/.test(keysAfter), keysAfter);
    void keysBefore;
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
