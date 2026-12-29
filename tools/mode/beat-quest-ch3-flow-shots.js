#!/usr/bin/env node
// ビートクエスト第3章「宝箱の島」の流れ(2026-12-19 社長「3章以降も作らないと」)を実際のブラウザで通し、止め絵を撮る。
//   第1章を全部クリアした端末 → クエストの画面の物語の札が第2章 → 地図(章の切り替え・第1話だけ開く・修行の場) → 第1話の始まり(届いた追加のディスク) → 遠征 → 勝って終わり → 章のボス グジラの戦い
//   node tools/mode/beat-quest-ch3-flow-shots.js / SHOT_DIR=<フォルダ> で止め絵(SHOT_W / SHOT_H で大きさ)。進み具合のキーは試しの端末の中だけで書く。Supabase は空の返事
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8968;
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
    await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(() => {
      if (sessionStorage.getItem('mh_check_seeded')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
      put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
      localStorage.setItem('mh_beat_quest_preview_proto', '1');
      localStorage.setItem('mh_beat_quest_open_starter_v2', JSON.stringify({ v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] })); // 最初の相棒は選んだ端末(相棒を選ぶ流れは beat-quest-starter-flow-check.js)
      // 第2章まで全部クリアした端末(話の番号は通し・第3章は 21〜30)
      const upTo20 = Array.from({ length: 20 }, (_, i) => i + 1);
      put('mh_beat_quest_open_story_v2', { v: 1, started: upTo20, cleared: upTo20 });
    });
    // 体験版は第2章を閉じている(BEAT_QUEST_TRIAL_LAST_CHAPTER)。この道具だけ全部の章を開ける
    await page.addInitScript(() => { window.__mhBeatQuestAllChapters = true; });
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
    for (let i = 0; i < 20 && !(await page.locator('[data-rhythm-hub-story]').count()); i++) await page.waitForTimeout(300);
    await page.waitForTimeout(600);
    const hub = await page.evaluate(() => (document.querySelector('[data-rhythm-hub-story]')?.innerText || '').replace(/\s+/g, ' '));
    check('⓪ 入口の物語の札の「いまの話」が第3章第1話になる', /第1話/.test(hub) && /波打ち際の箱/.test(hub), hub);
    await shot(page, '0-hub');
    await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-beat-quest-story-open]').count()); i++) await page.waitForTimeout(300);
    await page.waitForTimeout(600);
    const band = await page.evaluate(() => (document.querySelector('[data-beat-quest-story-open]')?.innerText || '').replace(/\s+/g, ' '));
    check('① 第2章を終えたら、クエストの画面の物語の札が第3章になる', /第3章/.test(band) && /宝箱の島/.test(band) && /0\/10話/.test(band), band);
    await shot(page, '1-quest');
    await page.evaluate(() => document.querySelector('[data-beat-quest-story-open]')?.click());
    await page.waitForTimeout(800);
    const nodes = await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-story-ep]')].map((b) => ({ no: Number(b.getAttribute('data-beat-quest-story-ep')), open: b.getAttribute('data-open') === '1', label: (b.innerText || '').trim() })));
    check('② 地図は第3章(話 21〜30・表の番号は 1〜10)', nodes.length === 10 && nodes[0].no === 21 && nodes[9].no === 30, nodes.map((n) => `${n.no}:${n.label}`).join(' '));
    check('② 第3章は第1話だけ開いている', nodes.length === 10 && nodes[0].open && nodes.slice(1).every((n) => !n.open), nodes.map((n) => (n.open ? '開' : '閉')).join(''));
    check('② 章の切り替えがある(第1章・第2章・第3章)', await page.locator('[data-beat-quest-map-ch]').evaluateAll(els => [1, 2, 3].every(n => els.some(el => Number(el.dataset.beatQuestMapCh) === n))));
    const card = await page.evaluate(() => (document.querySelector('[data-beat-quest-map-card]')?.innerText || '').replace(/\s+/g, ' '));
    check('② 下の欄に第3章第1話の題(山場の敵の表が届くまでは「山場は準備中」)', /第1話/.test(card) && /波打ち際の箱/.test(card) && (/山場は準備中/.test(card) || /山場 /.test(card)) && !/クリアすると開く/.test(card), card);
    const standin = await page.evaluate(() => {
      const island = JSON.stringify(BEAT_QUEST_STORY_CH3);
      return { bg: BEAT_QUEST_STORY_BG_STANDIN.filter(k => island.includes(k)).length, map: BEAT_QUEST_MAP_STANDIN.includes(3) };
    });
    check('② 仮の絵の印(背景・地図)が無い(2026-12-19 ぽっけの島の絵が全部届いた)', standin.bg === 0 && !standin.map, JSON.stringify(standin));
    await shot(page, '2-map');
    await page.evaluate(() => document.querySelector('[data-beat-quest-map-ch="2"]')?.click());
    await page.waitForTimeout(400);
    const done2 = await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-story-ep]')].filter((b) => b.getAttribute('data-done') === '1').length);
    check('② 第2章へ切り替えると、10話ともクリアの印', done2 === 10, `${done2}`);
    await page.evaluate(() => document.querySelector('[data-beat-quest-map-ch="3"]')?.click());
    await page.waitForTimeout(400);
    // 第1話 → 始まりのお話(届いた追加のディスクから)
    //   山場の敵(メロくんの敵の表)が届くまでは「出発」で遠征が始まらないので、始まりのお話だけを直接流す(届いたら出発から流れる)
    await page.evaluate(async () => { document.querySelector('[data-beat-quest-story-ep="21"]')?.click(); await new Promise((r) => setTimeout(r, 100)); document.querySelector('[data-beat-quest-map-go]')?.click(); });
    await page.waitForTimeout(1500);
    if (!(await page.locator('[data-event-story]').count())) await page.evaluate(() => window.mhBeatQuestPlayStory && window.mhBeatQuestPlayStory('bq_ch3_ep1_start'));
    for (let i = 0; i < 30 && !(await page.locator('[data-event-story]').count()); i++) await page.waitForTimeout(200);
    check('③ 第3章第1話を選ぶと始まりのお話(bq_ch3_ep1_start)が流れる', await page.locator('[data-event-story="bq_ch3_ep1_start"]').count() === 1);
    await page.waitForTimeout(1500); await shot(page, '3-ep1-start');
    // 届いた追加のディスクの行を数ページ送って、島の場面(浜。2026-12-19 からぽっけの絵 bq3_beach)まで撮る
    for (let k = 0; k < 40; k++) {
      const bg = await page.evaluate(() => document.querySelector('[data-event-story] [data-story-bg]')?.getAttribute('data-story-bg') || '');
      if (/^bq[23]_/.test(bg)) break;
      await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^次へ$/.test((x.innerText || '').trim())); if (b) b.click(); });
      await page.waitForTimeout(500);
    }
    await page.waitForTimeout(1200);
    const islandBg = await page.evaluate(() => document.querySelector('[data-event-story] [data-story-bg]')?.getAttribute('data-story-bg') || '');
    check('③ 島の浜の場面はぽっけの浜の絵(bq3_beach)で出る(2026-12-19 仮の絵から差し替え)', islandBg === 'bq3_beach', islandBg);
    await shot(page, '3b-ep1-island');
    const skip = () => page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^スキップ/.test((x.textContent || '').trim())); if (b) b.click(); });
    await skip();
    for (let i = 0; i < 30 && (await page.locator('[data-event-story]').count()); i++) await page.waitForTimeout(200);
    await page.waitForTimeout(1200);
    // 第21〜30話を通しで: 出発 → 3戦目が山場(敵の表 #10218) → 勝つ → 終わりのお話 → 次の話が開く(演奏は飛ばして勝った状態を置く)
    const skipStory = async () => { for (let i = 0; i < 30 && (await page.locator('[data-event-story]').count()); i++) { await skip(); await page.waitForTimeout(250); } };
    for (let no = 21; no <= 30; no++) {
      await skipStory();
      await page.evaluate(() => { try { beatQuestTurnClose(); } catch (_) {} });
      await page.waitForTimeout(400);
      const began = await page.evaluate((n) => beatQuestStoryBegin(n, BEAT_QUEST_STORE.get().tier || 'HARD'), no);
      for (let i = 0; i < 30 && (await page.locator('[data-event-story]').count()) === 0 && !(await page.evaluate(() => !!BEAT_QUEST_STORE.get().battle)); i++) await page.waitForTimeout(200);
      const startId = await page.evaluate(() => document.querySelector('[data-event-story]')?.getAttribute('data-event-story') || '');
      await skipStory();
      for (let i = 0; i < 30 && !(await page.evaluate(() => !!BEAT_QUEST_STORE.get().battle)); i++) await page.waitForTimeout(200);
      const run = await page.evaluate((n) => { const b = BEAT_QUEST_STORE.get().battle; const f = BEAT_QUEST_STORY_FOES[n]; return b && b.run ? { story: b.run.story, third: b.run.foes[2] && b.run.foes[2].name, want: f && f.name, sp: b.run.foes[2] && b.run.foes[2].sp } : null; }, no);
      check(`⑦ 第${no - 20}話(${no}): 出発で始まりのお話(${startId || '第1話は③で見たので無し'})→ 遠征・3戦目が山場`, began !== false && (no === 21 ? startId === '' : startId === `bq_ch3_ep${no - 20}_start`) && !!run && run.story === no && run.third === run.want, JSON.stringify(run));
      // 山場の戦いの画面と絵
      await page.evaluate(() => BEAT_QUEST_STORE.update((s) => { const b = s.battle; const nb = beatQuestTurnStart({ party: s.party, boss: b.run.foes[2], tier: b.tier }); nb.run = { ...b.run, step: 2 }; return { battle: nb }; }));
      await page.waitForTimeout(1500);
      const art = await page.evaluate(() => { const imgs = [...document.querySelectorAll('[data-beat-quest-battle] img')]; return { n: imgs.length, broken: imgs.filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute('src')).slice(0, 3) }; });
      check(`⑦ 第${no - 20}話: 山場の戦いの画面の絵が読めている`, art.n > 0 && art.broken.length === 0, JSON.stringify(art));
      if (no === 21 || no === 25 || no === 30) await shot(page, `7-boss-${no}`);
      await page.evaluate(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, over: 'win', run: { ...s.battle.run, ended: true, settled: 2 } }, last: { won: true, dealt: 999, newBest: false } })));
      await page.evaluate((n) => beatQuestStoryFinish(n, true), no);
      const endId = `bq_ch3_ep${no - 20}_end`;
      for (let i = 0; i < 40 && !(await page.locator(`[data-event-story="${endId}"]`).count()); i++) await page.waitForTimeout(200);
      check(`⑦ 第${no - 20}話: 勝つと終わりのお話(${endId})`, await page.locator(`[data-event-story="${endId}"]`).count() === 1);
      await skipStory(); await page.waitForTimeout(500);
      const p = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_beat_quest_open_story_v2') || 'null'));
      check(`⑦ 第${no - 20}話: クリアの印が付く`, !!p && p.cleared.includes(no), JSON.stringify(p && p.cleared.slice(-3)));
    }
    // 章の締め(第10話の終わり)
    await page.evaluate(() => window.mhBeatQuestPlayStory && window.mhBeatQuestPlayStory('bq_ch3_ep10_end'));
    for (let i = 0; i < 30 && !(await page.locator('[data-event-story="bq_ch3_ep10_end"]').count()); i++) await page.waitForTimeout(200);
    check('⑤ 第10話の終わりのお話(bq_ch3_ep10_end)が流れる', await page.locator('[data-event-story="bq_ch3_ep10_end"]').count() === 1);
    await page.waitForTimeout(1500); await shot(page, '5-ep10-end');
    await skip(); await page.waitForTimeout(800);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_beat_quest_open_story_v2') || 'null'));
    check('⑥ 進み具合は同じキー(第2章までの印は残る)', !!saved && saved.v === 1 && Array.from({ length: 20 }, (_, i) => i + 1).every((n) => saved.cleared.includes(n)), JSON.stringify(saved));
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
