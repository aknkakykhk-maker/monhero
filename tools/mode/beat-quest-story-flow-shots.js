#!/usr/bin/env node
// ビートクエストの物語の流れ(2026-12-12 r1212-002 社長の決め A)を実際のブラウザで通し、止め絵を撮る。
//   物語の札 → 話の一覧(第1話だけ開く) → 第1話の始まり(届いたソフト・題の札) → 遠征 → 山場の戦い → 勝って終わりのお話 → 次の話(第2話)が開く → 第2話の題の札
//   node tools/mode/beat-quest-story-flow-shots.js                    … 確かめるだけ
//   SHOT_DIR=<フォルダ> node tools/mode/beat-quest-story-flow-shots.js … 止め絵も撮る(縦 390×844。SHOT_W / SHOT_H で替える)
//   山場の戦いと勝ちは、譜面を叩かずに遊びの状態を置いて作る(物語の流れを見るため)。進み具合のキー mh_beat_quest_story_v1 は、試しの端末の中だけで書く
//   共有の合計(Supabase)は空の返事にしてある(本番の表には触らない)
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8964;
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
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 600, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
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
      localStorage.removeItem('mh_beat_quest_story_v1');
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
    for (let i = 0; i < 10; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
    // モンヒロビート → モード選び(ビートダンジョン) → クエスト
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-mode-hub]').count()); i++) await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-hub-quest]').count()); i++) await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-beat-quest-story-open]').count()); i++) await page.waitForTimeout(300);
    check('① クエストの画面に「物語」の札がある', await page.locator('[data-beat-quest-story-open]').count() === 1);
    check('① 体験版は「装備」の札が無い', await page.locator('[data-beat-quest-gear-open]').count() === 0);
    await shot(page, '1-quest');
    // 話の一覧
    await page.evaluate(() => document.querySelector('[data-beat-quest-story-open]')?.click());
    await page.waitForTimeout(700);
    const list = await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-story-ep]')].map((b) => ({ no: Number(b.getAttribute('data-beat-quest-story-ep')), open: !b.disabled, text: (b.innerText || '').replace(/\s+/g, ' ') })));
    check('② 話の一覧に10話', list.length === 10, `${list.length}話`);
    check('② 初めは第1話だけ開いていて、ほかは題を伏せる', list.length === 10 && list[0].open && list.slice(1).every((x) => !x.open && /？？？/.test(x.text)), list.map((x) => `${x.no}${x.open ? '開' : '閉'}`).join(' '));
    await shot(page, '2-list');
    // 第1話 → 始まりのお話
    await page.evaluate(() => document.querySelector('[data-beat-quest-story-ep="1"]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-event-story]').count()); i++) await page.waitForTimeout(200);
    check('③ 第1話を選ぶと始まりのお話が流れる', await page.locator('[data-event-story="bq_ch1_ep1_start"]').count() === 1);
    await shot(page, '3-ep1-start');
    // 題の札まで送る
    const toBig = async () => { for (let i = 0; i < 400; i++) { const big = await page.evaluate(() => !!document.querySelector('[data-event-story] [data-story-band-big], [data-event-story] .mh-story-band-big')); const txt = await page.evaluate(() => (document.querySelector('[data-event-story]')?.innerText || '')); if (/第1話 旅立ちの朝/.test(txt)) return true; await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] [data-story-buttons] button')].find((x) => x.textContent.trim() === '次へ'); if (b) b.click(); else document.querySelector('[data-event-story] [data-story-sheet]')?.click(); }); await page.waitForTimeout(80); void big; } return false; };
    check('③ 題の札「第1章 はじまりの草原 / 第1話 旅立ちの朝」が出る', await toBig());
    await shot(page, '4-ep1-card');
    // スキップ → 遠征が始まる
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^スキップ/.test((x.textContent || '').trim())); if (b) b.click(); });
    for (let i = 0; i < 30 && (await page.locator('[data-event-story]').count()); i++) await page.waitForTimeout(200);
    for (let i = 0; i < 30 && !(await page.evaluate(() => !!(BEAT_QUEST_STORE.get().battle))); i++) await page.waitForTimeout(200);
    const run = await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; return b && b.run ? { story: b.run.story, foes: b.run.foes.map((f) => f.name) } : null; });
    check('④ 始まりのあと、物語の遠征が始まる(3戦目が第1話の山場)', !!run && run.story === 1 && run.foes[2] === '大きなハム', run ? run.foes.join('→') : 'なし');
    // 山場の戦いの絵(3戦目の状態を置く)
    await page.evaluate(() => BEAT_QUEST_STORE.update((s) => { const b = s.battle; const nb = beatQuestTurnStart({ party: s.party, boss: b.run.foes[2], tier: b.tier }); nb.run = { ...b.run, step: 2 }; return { battle: nb }; }));
    await page.waitForTimeout(1500);
    check('⑤ 山場の戦いの画面が出る', await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; return !!b && b.foe && b.foe.name === '大きなハム'; }));
    await shot(page, '5-boss-battle');
    // 勝った → 終わりのお話
    const bestBefore = await page.evaluate(() => JSON.stringify(BEAT_QUEST_STORE.get().best));
    await page.evaluate(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, over: 'win', run: { ...s.battle.run, ended: true, settled: 2 } }, last: { won: true, dealt: 999, newBest: false, exp: 0, story: 1 } })));
    await page.evaluate(() => beatQuestStoryFinish(1, true));
    for (let i = 0; i < 30 && !(await page.locator('[data-event-story="bq_ch1_ep1_end"]').count()); i++) await page.waitForTimeout(200);
    check('⑥ 勝つと終わりのお話が流れる', await page.locator('[data-event-story="bq_ch1_ep1_end"]').count() === 1);
    await shot(page, '6-ep1-end');
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^スキップ/.test((x.textContent || '').trim())); if (b) b.click(); });
    await page.waitForTimeout(800);
    check('⑥ 物語の遠征は今週の最大ダメージに数えない', bestBefore === await page.evaluate(() => JSON.stringify(BEAT_QUEST_STORE.get().best)));
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_beat_quest_story_v1') || 'null'));
    check('⑦ 進み具合が新しいキーに残る(始まりを見た・山場に勝った)', !!saved && saved.v === 1 && saved.started.includes(1) && saved.cleared.includes(1), JSON.stringify(saved));
    const seen = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_rhythm_event_story_v1') || '[]').filter((x) => /^bq_/.test(x)));
    check('⑦ 終わりを見たら回想の第1話が開く(見た印 bq_ch1_ep1)', seen.includes('bq_ch1_ep1'), seen.join(','));
    // 戦いを閉じて一覧へ → 第2話が開いている
    await page.evaluate(() => beatQuestTurnClose());
    await page.waitForTimeout(800);
    await page.evaluate(() => document.querySelector('[data-beat-quest-story-open]')?.click());
    await page.waitForTimeout(800);
    const list2 = await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-story-ep]')].map((b) => ({ no: Number(b.getAttribute('data-beat-quest-story-ep')), open: !b.disabled, text: (b.innerText || '').replace(/\s+/g, ' ') })));
    check('⑧ 次の話(第2話)が開き、第1話はクリア', list2.length === 10 && list2[1].open && /色の抜けた草原/.test(list2[1].text) && /クリア/.test(list2[0].text) && !list2[2].open, list2.slice(0, 3).map((x) => x.text).join(' / '));
    await shot(page, '7-list-next');
    // 第2話 → 題の札
    await page.evaluate(() => document.querySelector('[data-beat-quest-story-ep="2"]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-event-story="bq_ch1_ep2_start"]').count()); i++) await page.waitForTimeout(200);
    check('⑨ 第2話の始まり(題の札から)が流れる', await page.locator('[data-event-story="bq_ch1_ep2_start"]').count() === 1);
    await shot(page, '8-ep2-card');
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
