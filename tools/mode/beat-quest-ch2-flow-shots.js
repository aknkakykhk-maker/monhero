#!/usr/bin/env node
// ビートクエスト第2章「港町ミナトーン」の流れ(2026-12-13 社長「台本のまま作り始める」)を実際のブラウザで通し、止め絵を撮る。
//   第1章を全部クリアした端末 → クエストの画面の物語の札が第2章 → 地図(章の切り替え・第1話だけ開く・修行の場) → 第1話の始まり(届いた追加のディスク) → 遠征 → 勝って終わり → 章のボス グジラの戦い
//   node tools/mode/beat-quest-ch2-flow-shots.js / SHOT_DIR=<フォルダ> で止め絵(SHOT_W / SHOT_H で大きさ)。進み具合のキーは試しの端末の中だけで書く。Supabase は空の返事
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8967;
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
      // 第1章を全部クリアした端末(話の番号は通し・第2章は 11〜20)
      put('mh_beat_quest_open_story_v2', { v: 1, started: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], cleared: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] });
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
    check('⓪ 入口の物語の札の「いまの話」が第2章第1話になる', /第1話/.test(hub) && /霧のむこうの手/.test(hub), hub);
    await shot(page, '0-hub');
    await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-beat-quest-story-open]').count()); i++) await page.waitForTimeout(300);
    await page.waitForTimeout(600);
    const band = await page.evaluate(() => (document.querySelector('[data-beat-quest-story-open]')?.innerText || '').replace(/\s+/g, ' '));
    check('① 第1章を終えたら、クエストの画面の物語の札が第2章になる', /第2章/.test(band) && /港町ミナトーン/.test(band) && /0\/10話/.test(band), band);
    await shot(page, '1-quest');
    await page.evaluate(() => document.querySelector('[data-beat-quest-story-open]')?.click());
    await page.waitForTimeout(800);
    const nodes = await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-story-ep]')].map((b) => ({ no: Number(b.getAttribute('data-beat-quest-story-ep')), open: b.getAttribute('data-open') === '1', label: b.innerText.trim() })));
    check('② 地図は第2章(話 11〜20・表の番号は 1〜10)', nodes.length === 10 && nodes[0].no === 11 && nodes[0].label === '1' && nodes[9].label === '10', nodes.map((n) => `${n.no}:${n.label}`).join(' '));
    check('② 第2章は第1話だけ開いている', nodes.length === 10 && nodes[0].open && nodes.slice(1).every((n) => !n.open), nodes.map((n) => (n.open ? '開' : '閉')).join(''));
    check('② 章の切り替えがある(第1章・第2章)', await page.locator('[data-beat-quest-map-ch]').count() === 2);
    const card = await page.evaluate(() => (document.querySelector('[data-beat-quest-map-card]')?.innerText || '').replace(/\s+/g, ' '));
    check('② 下の欄に第2章第1話と山場の名前', /第1話/.test(card) && /霧のむこうの手/.test(card) && /波止のつぶ/.test(card), card);
    await shot(page, '2-map');
    // 第10話(章のボス)の欄の止め絵: まだ開いていない
    await page.evaluate(() => document.querySelector('[data-beat-quest-story-ep="20"]')?.click());
    await page.waitForTimeout(300);
    const card10 = await page.evaluate(() => (document.querySelector('[data-beat-quest-map-card]')?.innerText || '').replace(/\s+/g, ' '));
    check('② 開いていない話は題を伏せ、前の話のクリアで開くと出す', /？？？/.test(card10) && /第9話をクリアすると開く/.test(card10), card10);
    // 修行の場(第2章)
    const tr = await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-train]')].map((b) => `${b.getAttribute('data-beat-quest-train')}:${b.getAttribute('data-open') === '1' ? '開' : '閉'}`));
    check('② 第2章の修行の場4か所(まだ閉じている)', tr.length === 4 && tr.every((x) => /^c2_/.test(x) && /閉/.test(x)), tr.join(' '));
    // 第1章へ切り替え
    await page.evaluate(() => document.querySelector('[data-beat-quest-map-ch="1"]')?.click());
    await page.waitForTimeout(400);
    const done1 = await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-story-ep]')].filter((b) => b.getAttribute('data-done') === '1').length);
    check('② 第1章へ切り替えると、10話ともクリアの印', done1 === 10, `${done1}`);
    await shot(page, '2b-map-ch1');
    await page.evaluate(() => document.querySelector('[data-beat-quest-map-ch="2"]')?.click());
    await page.waitForTimeout(400);
    // 第1話 → 始まりのお話(届いた追加のディスクから)
    await page.evaluate(async () => { document.querySelector('[data-beat-quest-story-ep="11"]')?.click(); await new Promise((r) => setTimeout(r, 100)); document.querySelector('[data-beat-quest-map-go]')?.click(); });
    for (let i = 0; i < 30 && !(await page.locator('[data-event-story]').count()); i++) await page.waitForTimeout(200);
    check('③ 第2章第1話を選ぶと始まりのお話(bq_ch2_ep1_start)が流れる', await page.locator('[data-event-story="bq_ch2_ep1_start"]').count() === 1);
    await shot(page, '3-ep1-start');
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^スキップ/.test((x.textContent || '').trim())); if (b) b.click(); });
    for (let i = 0; i < 30 && (await page.locator('[data-event-story]').count()); i++) await page.waitForTimeout(200);
    for (let i = 0; i < 30 && !(await page.evaluate(() => !!(BEAT_QUEST_STORE.get().battle))); i++) await page.waitForTimeout(200);
    const run = await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; return b && b.run ? { story: b.run.story, foes: b.run.foes.map((f) => f.name) } : null; });
    check('④ 物語の遠征が始まる(3戦目が第2章第1話の山場)', !!run && run.story === 11 && run.foes[2] === '波止のつぶ', run ? `${run.story} ${run.foes.join('→')}` : 'なし');
    // 勝った → 終わりのお話
    await page.evaluate(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, over: 'win', run: { ...s.battle.run, ended: true, settled: 2 } }, last: { won: true, dealt: 999, newBest: false, exp: 0, story: 11 } })));
    await page.evaluate(() => beatQuestStoryFinish(11, true));
    for (let i = 0; i < 30 && !(await page.locator('[data-event-story="bq_ch2_ep1_end"]').count()); i++) await page.waitForTimeout(200);
    check('⑤ 勝つと終わりのお話(bq_ch2_ep1_end)が流れる', await page.locator('[data-event-story="bq_ch2_ep1_end"]').count() === 1);
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^スキップ/.test((x.textContent || '').trim())); if (b) b.click(); });
    await page.waitForTimeout(800);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_beat_quest_open_story_v2') || 'null'));
    check('⑥ 進み具合は同じキーに番号 11 を足すだけ(第1章の印は残る)', !!saved && saved.v === 1 && saved.started.includes(11) && saved.cleared.includes(11) && [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every((n) => saved.cleared.includes(n)), JSON.stringify(saved));
    const seen = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_rhythm_event_story_v1') || '[]').filter((x) => /^bq_/.test(x)));
    check('⑥ 回想の第2章第1話が開く(見た印 bq_ch2_ep1)', seen.includes('bq_ch2_ep1'), seen.join(','));
    // 章のボス(第10話 グジラ)の戦いの絵: 始まりを見た印を付けた端末で、3戦目の状態を置く
    await page.evaluate(() => beatQuestTurnClose());
    await page.waitForTimeout(600);
    await page.evaluate(() => { const p = JSON.parse(localStorage.getItem('mh_beat_quest_open_story_v2')); p.started.push(20); localStorage.setItem('mh_beat_quest_open_story_v2', JSON.stringify(p)); });
    await page.evaluate(() => beatQuestStoryBegin(20, BEAT_QUEST_STORE.get().tier || 'HARD'));
    for (let i = 0; i < 30 && !(await page.evaluate(() => !!(BEAT_QUEST_STORE.get().battle))); i++) await page.waitForTimeout(200);
    await page.evaluate(() => BEAT_QUEST_STORE.update((s) => { const b = s.battle; const nb = beatQuestTurnStart({ party: s.party, boss: b.run.foes[2], tier: b.tier }); nb.run = { ...b.run, step: 2 }; return { battle: nb }; }));
    await page.waitForTimeout(1500);
    const boss = await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; return b && b.foe ? { name: b.foe.name, sp: b.foe.sp, hp: b.foe.hp } : null; });
    check('⑦ 第2章の章のボス グジラの戦いの画面が出る', !!boss && boss.sp === 'Zilla' && boss.name === 'グジラ', JSON.stringify(boss));
    const imgOk = await page.evaluate(() => [...document.querySelectorAll('img')].filter((i) => /zilla/.test(i.getAttribute('src') || '')).some((i) => i.complete && i.naturalWidth > 0));
    check('⑦ グジラの絵が読めている', imgOk);
    await shot(page, '4-boss-zilla');
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
