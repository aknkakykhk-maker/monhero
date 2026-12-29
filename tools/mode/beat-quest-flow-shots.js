#!/usr/bin/env node
// ビートクエストの一連の流れ(r1213-005 追記)を最初から最後まで通して遊び、流れの表の1行ずつを確かめる(止め絵つき)。
// もとはビートクエストの作り込み(r1213-005)の止め絵と確かめ表を作る道具(見る印 mh_beat_quest_preview_proto を入れたブラウザで)。
//   node tools/mode/beat-quest-polish-shots.js --out <フォルダ> [--sizes 390x844,844x390]
// 【撮る物】 入口(入口まとめ)・今週のボス(クエストの画面の上と下)・地図・修行マップ(修行の場を選んだ地図)・お話の場面(第5話の始まり)
// 【確かめる物】(大きさごと・report.md に表で書く)
//   ・曲: 画面ごとに鳴らした BGM の id(Audio_.playBGM / fadeToBGM を写して記録)。お話は数行送って、行ごとの曲も見る
//   ・文: 画面の中の字が枠から出ていないか(scrollWidth > clientWidth の字の要素)・字の要素どうしの重なり(地図の札)
//   ・メモリ: 地図を開く前と後・閉じた後の JS ヒープと、画面の絵をほどいた推定 MB(出ている img の元の大きさ × 4・同じ絵は1回)
// 保存データ(mh_*)は撮るブラウザの中だけ。本物の Supabase へは送らない(通信は止める)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path = require('path'), http = require('http'), fs = require('fs'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', '.')), PORT = Number(argOf('--port', 9418));
const SIZES = String(argOf('--sizes', '390x844,844x390')).split(',').map((s) => s.split('x').map(Number));
fs.mkdirSync(OUT, { recursive: true });

const INIT = () => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_intro_done', true); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_assistant_selected_v1', 'mua'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_play_defaults_restored_v1', true); put('mh_rhythm_six_lane_seen_v1', true); put('mh_rhythm_look_intro_seen_v1', true);
  put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_inherited_unique_level_compensation_v1', true);
  put('mh_rhythm_dungeon_intro_seen_v1', true);
  // 物語は第4話までクリア(地図に「済み・開いている・閉じている」と修行の場の開け閉めが全部出る)
  if (!localStorage.getItem('mh_beat_quest_open_story_v2')) put('mh_beat_quest_open_story_v2', { v: 1, started: [1, 2, 3, 4], cleared: [1, 2, 3, 4] });
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  localStorage.setItem('mh_beat_quest_open_starter_v2', JSON.stringify({ v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] })); // 最初の相棒は選んだ端末(相棒を選ぶ流れは beat-quest-starter-flow-check.js)
  // 遊び方の案内(mh_beat_quest_open_tutorial_v2)は全部見たことにする(止め絵に吹き出しを重ねない。案内そのものは beat-quest-tutorial-shots.js で撮る)
  if (!localStorage.getItem('mh_beat_quest_open_tutorial_v2')) localStorage.setItem('mh_beat_quest_open_tutorial_v2', JSON.stringify({ v: 1, seen: ['ep1-pick', 'b1-pick', 'b1-dmg', 'b1-go', 'b2-idle', 'b2-num', 'b2-guard', 'b2-go', 'b3-wear', 'b3-arm', 'b3-go', 'guts-low', 'kill-able', 'next2-spot', 'next2-go', 'next3-spot', 'next3-go', 'map-rec', 'note-hold', 'note-slide', 'note-flick', 'note-sky','ep1-notes','ep1-finish','ep1-guard','ep1-exp','ep2-guts','ep2-order','ep2-map','ep3-techs','drops','gear','element','train','weekly'] }));
};
const SNIFF = () => {
  window.__bgm = [];
  const A = typeof Audio_ !== 'undefined' ? Audio_ : null; if (!A || A.__sniffed) return !!A;
  for (const k of ['playBGM', 'fadeToBGM', 'stopBGM', 'preloadBGM', 'previewBGM']) { const f = A[k]; if (typeof f === 'function') A[k] = function (key, ...r) { window.__bgm.push(k === 'playBGM' || k === 'fadeToBGM' ? String(key) : `${k}:${key}`); (window.__bgmWhere = window.__bgmWhere || []).push(`${k}:${key}@${document.querySelector('[data-beat-quest]') ? 'Q' : document.querySelector('[data-rhythm-hub]') ? 'H' : '-'}`); return f.call(this, key, ...r); }; }
  A.__sniffed = true; return true;
};
// 字が枠からはみ出している要素(見えている物だけ)。地図の札は字どうしの重なりも見る
const TEXT_CHECK = (rootSel) => {
  const root = document.querySelector(rootSel); if (!root) return { over: ['(画面が無い)'], overlap: [] };
  const over = [];
  for (const el of root.querySelectorAll('b,small,span,em,dd,dt,p,h3,button')) {
    if (!el.offsetParent || !el.textContent.trim()) continue;
    const cs = getComputedStyle(el); if (cs.textOverflow === 'ellipsis') continue;
    if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && cs.overflow !== 'visible') over.push(el.textContent.trim().slice(0, 20));
    const r = el.getBoundingClientRect(), vw = document.documentElement.clientWidth;
    if (r.right > vw + 1 || r.left < -1) over.push(`画面外: ${el.textContent.trim().slice(0, 20)}`);
  }
  const nodes = [...root.querySelectorAll('[data-beat-quest-story-ep],[data-beat-quest-train]')].map((n) => ({ k: n.getAttribute('data-beat-quest-story-ep') || n.getAttribute('data-beat-quest-train'), r: n.getBoundingClientRect() }));
  const overlap = [];
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) { const a = nodes[i].r, b = nodes[j].r; if (a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2) overlap.push(`${nodes[i].k}×${nodes[j].k}`); }
  const area = root.querySelector('[data-beat-quest-map-area]');
  if (area) { const ar = area.getBoundingClientRect(); for (const n of nodes) if (n.r.left < ar.left - 1 || n.r.right > ar.right + 1 || n.r.top < ar.top - 1 || n.r.bottom > ar.bottom + 1) overlap.push(`地図の外: ${n.k}`); }
  return { over: [...new Set(over)], overlap };
};
const IMG_MB = () => { const seen = new Set(); let px = 0; for (const im of document.images) { if (!im.complete || !im.naturalWidth || seen.has(im.currentSrc || im.src)) continue; seen.add(im.currentSrc || im.src); px += im.naturalWidth * im.naturalHeight; } return Math.round((px * 4) / 1048576 * 10) / 10; };

(async () => {
  http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(ROOT, u === '/' ? '/monster-hero/index.html' : u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const ext = path.extname(f).toLowerCase();
    const t = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': t }); fs.createReadStream(f).pipe(res);
  }).listen(PORT);
  const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--expose-gc'] });
  const rows = [], mem = [], errors = [];
  for (const [W, H] of SIZES) {
    const tag = `${W}x${H}`;
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    page.on('pageerror', (e) => errors.push(`${tag} ${String(e && e.message || e).slice(0, 200)}`));
    await page.route(/supabase\.co/, (r) => r.abort());
    await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(INIT);
    const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable');
    const heap = async () => { await page.evaluate(() => { if (window.gc) window.gc(); }); const m = await cdp.send('Performance.getMetrics'); const v = (n) => (m.metrics.find((x) => x.name === n) || {}).value || 0; return { js: Math.round(v('JSHeapUsedSize') / 1048576 * 10) / 10, nodes: v('Nodes'), img: await page.evaluate(IMG_MB) }; };
    const closeOverlays = async () => {
      for (let i = 0; i < 24; i++) {
        const closed = await page.evaluate(() => {
          const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-beat-quest-map],[data-rhythm-mode-select]');
          const b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || x.getAttribute('aria-label') || '').trim()));
          if (b) { b.click(); return true; }
          const dialog = document.querySelector('[role="dialog"]');
          if (dialog && !mine(dialog)) { const bs = [...dialog.querySelectorAll('button')], lb = (x) => (x.innerText || x.getAttribute('aria-label') || '').trim(); (bs.find((x) => !/(へ行く|を見る|くわしく|詳しく)/.test(lb(x))) || dialog).click(); return true; }
          return false;
        });
        if (!closed) break;
        await page.waitForTimeout(400);
      }
    };
    const shot = async (name) => { await page.waitForTimeout(700); const f = path.join(OUT, `${name}-${tag}.png`), w = f.replace(/\.png$/, '.webp'); await page.screenshot({ path: f }); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-quality', '82', w]); fs.unlinkSync(f); return path.basename(w); };
    const bgmNow = () => page.evaluate(() => { const l = (window.__bgm || []).filter((x) => !/^(preloadBGM|previewBGM):/.test(x)); return l.length ? l[l.length - 1] : '(鳴らしていない)'; });
    const clickText = (p) => page.evaluate((s) => { const rx = new RegExp(s); const x = [...document.querySelectorAll('button')].find((b) => rx.test((b.innerText || '').replace(/\s+/g, ' ').trim())); if (!x) return false; x.click(); return true; }, p);
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 });
    await passTitle(page, { timeout: 30000 });
    await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 });
    await page.evaluate(SNIFF);
    for (let i = 0; i < 8; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$'))) break; await page.waitForTimeout(300); }
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click() || document.querySelector('button[aria-label="モンヒロビート"]')?.click());
    await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 });
    await closeOverlays();
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]').click());
    await page.waitForSelector('[data-rhythm-hub]', { timeout: 15000 });
    await closeOverlays();
    for (let i = 0; i < 40 && (await page.locator('[data-event-story]').count()); i++) { await closeOverlays(); await page.waitForTimeout(300); }
    // ── 流れの表の順に進める(行ごとに 期待する画面・曲 を確かめる) ──
    let k = 0;
    const step = async (id, want, sel, note = '') => {
      await page.waitForTimeout(900);
      const bgm = await bgmNow();
      const has = sel ? await page.locator(sel).count() > 0 : true;
      const ok = has && (want.bgm ? want.bgm.test(bgm) : true);
      const file = await shot(`${String(++k).padStart(2, '0')}-${id}`);
      rows.push({ tag, scene: want.name, file, bgm, text: { over: ok ? [] : [`× 期待: ${sel || ''} ${want.bgm || ''}`], overlap: [] }, note });
    };
    const skipStory = async () => { await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^スキップ/.test((x.textContent || '').trim())); if (b) b.click(); }); for (let i = 0; i < 30 && (await page.locator('[data-event-story]').count()); i++) await page.waitForTimeout(200); };
    const toBoss = () => page.evaluate(() => BEAT_QUEST_STORE.update((s) => { const b = s.battle; const nb = beatQuestTurnStart({ party: s.party, boss: b.run.foes[2], tier: b.tier }); nb.run = { ...b.run, step: 2 }; return { battle: nb }; }));
    // 勝ち・負けは本体の決着の道(beatQuestTurnResolve・beatQuestTurnAfter)を通す
    const finish = (how) => page.evaluate(async (h) => { await BEAT_QUEST_STORE.update((s) => { const b = s.battle; const fin = { ...b, over: h, foe: { ...b.foe, hp: h === 'win' ? 0 : b.foe.hp }, dealt: 1234, run: { ...b.run, ended: true, settled: b.run.step, exp: 47, bossDealt: 1234, drop: h === 'win' ? (typeof BEAT_QUEST_GEAR_BASES !== 'undefined' ? BEAT_QUEST_GEAR_BASES.slice(0, 3).map((x) => x.id) : []) : [], dropTaken: '' } }; return beatQuestTurnResolve(s, fin); }); beatQuestTurnAfter(); }, how);
    await step('entry', { name: '① 入口(入口まとめ)', bgm: /emerald_rush/ }, '[data-rhythm-hub]');
    await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]').click());
    await step('quest', { name: '② クエストの画面(今週のボス)', bgm: /emerald_rush/ }, '[data-beat-quest]');
    const m0 = await heap();
    await page.evaluate(() => document.querySelector('[data-beat-quest-story-open]').click());
    const trainIntro = page.locator('[data-beat-quest-train-intro-next]');
    for (let i = 0; i < 3; i++) { if (!await trainIntro.isVisible()) break; await trainIntro.click(); }
    await step('map', { name: '③ 物語の地図', bgm: /^$|null|undefined/ }, '[data-beat-quest-map]');
    await page.evaluate(async () => { document.querySelector('[data-beat-quest-story-ep="5"]').click(); await new Promise((r) => setTimeout(r, 100)); document.querySelector('[data-beat-quest-map-go]').click(); });
    for (let i = 0; i < 40 && !(await page.locator('[data-event-story]').count()); i++) await page.waitForTimeout(200);
    await step('story-start', { name: '④ お話(第5話の始まり・草原)', bgm: /^$|null|undefined/ }, '[data-event-story="bq_ch1_ep5_start"]');
    // ボスの前の行(曲が替わる行)まで1つずつ送る
    for (let i = 0; i < 60 && !/^$|null|undefined/.test(await bgmNow()); i++) { await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^次へ/.test((x.textContent || '').trim())); if (b) b.click(); }); await page.waitForTimeout(300); }
    await step('story-boss', { name: '⑤ お話(ボスの前)', bgm: /^$|null|undefined/ }, '[data-event-story="bq_ch1_ep5_start"]');
    await skipStory();
    for (let i = 0; i < 30 && !(await page.evaluate(() => !!BEAT_QUEST_STORE.get().battle)); i++) await page.waitForTimeout(200);
    await step('minion', { name: '⑥ 手下戦', bgm: /first_clash/ }, '[data-beat-quest-battle]');
    await toBoss();
    await step('boss', { name: '⑦ ボス戦(話の山場)', bgm: /fatebreaker/ }, '[data-beat-quest-battle]');
    await finish('win');
    const r0 = await heap();
    // 動きの連続の止め絵(決着から 0.15・0.7・1.4・2.6 秒)
    for (const [wait, sfx] of [[150, 'a'], [550, 'b'], [700, 'c'], [1200, 'd']]) { await page.waitForTimeout(wait); const f = path.join(OUT, `anim-win-${sfx}-${tag}.png`); await page.screenshot({ path: f }); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-quality', '80', f.replace(/\.png$/, '.webp')]); fs.unlinkSync(f); }
    await step('result-win', { name: '⑧ 結果(勝ち・落とし物を選ぶ)', bgm: /monsuc_win/ }, '[data-beat-quest-run-result="win"]');
    await page.locator('[data-beat-quest-loot-ready] [data-beat-quest-result-drop]').first().click();
    const dropDetail = page.locator('[data-beat-quest-loot-detail]:not([data-beat-quest-loot-detail=""])');
    await dropDetail.waitFor();
    if (await page.evaluate(() => !!BEAT_QUEST_STORE.get().battle.run.dropTaken)) throw new Error('落とし物の詳細を開いただけで受け取られた');
    await page.locator('[data-beat-quest-loot-take]:enabled').click();
    await dropDetail.waitFor({ state: 'hidden' });
    // GAPS 15: 選んだ札は裏に戻らず、すぐ表のまま(めくり直さない)
    await page.waitForTimeout(250);
    { const fl = await page.evaluate(() => { const c = [...document.querySelectorAll('[data-beat-quest-result-drop].taken')].pop(); const inn = c && c.querySelector('.in'); return inn ? `${c.className}|${getComputedStyle(inn).animationName}|${getComputedStyle(inn).transform}` : 'none'; });
      console.log(`  選んだ札: ${fl}`); if (!/ shown/.test(fl) || !/\|none\|/.test(fl)) { console.log('  NG 選んだ落とし物の札がめくり直される(GAPS 15)'); process.exitCode = 1; } }
    await step('result-win-got', { name: '⑨ 結果(拾った後)', bgm: /monsuc_win/ }, '[data-beat-quest-result-drops]');
    await page.evaluate(() => document.querySelector('[data-beat-quest-close]').click());
    for (let i = 0; i < 40 && !(await page.locator('[data-event-story="bq_ch1_ep5_end"]').count()); i++) await page.waitForTimeout(200);
    const r1 = await heap();
    await step('story-end', { name: '⑩ お話(第5話の終わり)', bgm: /monsuc_rest/ }, '[data-event-story="bq_ch1_ep5_end"]');
    await skipStory();
    await step('map-back', { name: '⑪ 地図へ戻る(第6話が開く)', bgm: /^$|null|undefined/ }, '[data-beat-quest-story-ep="6"][data-open="1"]');
    // 修行の場 → 負け
    await page.evaluate(async () => { document.querySelector('[data-beat-quest-train="c1_windmill"]').click(); await new Promise((r) => setTimeout(r, 100)); });
    await step('train', { name: '⑫ 修行マップ(風車の丘)', bgm: /emerald_rush/ }, '[data-beat-quest-train-card]');
    await page.evaluate(() => document.querySelector('[data-beat-quest-map-go]').click());
    for (let i = 0; i < 30 && !(await page.evaluate(() => !!BEAT_QUEST_STORE.get().battle)); i++) await page.waitForTimeout(200);
    const trainFoes = await page.evaluate(() => BEAT_QUEST_STORE.get().battle?.run?.foes.length);
    if (trainFoes !== 1) throw new Error('修行を主との1戦で開始していない: ' + trainFoes);
    await step('train-lord', { name: '⑬ 修行の主との1戦', bgm: /fatebreaker/ }, '[data-beat-quest-battle]');
    await finish('lose');
    await page.waitForTimeout(1600);
    await step('result-lose', { name: '⑮ 結果(負け・次の行き先)', bgm: /monsuc_lose/ }, '[data-beat-quest-run-result="lose"]');
    await page.evaluate(() => document.querySelector('[data-beat-quest-close]').click());
    await step('lose-map', { name: '⑯ 「修行の場へ」で地図', bgm: /emerald_rush/ }, '[data-beat-quest-map]');
    // 今週のボス
    await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-map] button')].find((b) => /クエストへ/.test(b.innerText || b.getAttribute('aria-label') || ''))?.click());
    await step('quest-back', { name: '⑰ クエストの画面へ戻る', bgm: /emerald_rush/ }, '[data-beat-quest]');
    await page.evaluate(() => document.querySelector('[data-beat-quest-start]').click());
    for (let i = 0; i < 30 && !(await page.evaluate(() => !!BEAT_QUEST_STORE.get().battle)); i++) await page.waitForTimeout(200);
    await step('weekly-minion', { name: '⑱ 今週のボスの遠征・手下戦', bgm: /first_clash/ }, '[data-beat-quest-battle]');
    await toBoss();
    await step('weekly-boss', { name: '⑲ 今週のボス戦', bgm: /fatebreaker/ }, '[data-beat-quest-battle]');
    await finish('time');
    await page.waitForTimeout(1600);
    await step('weekly-result', { name: '⑳ 結果(今週のボス・4ラウンドの合計)', bgm: /monsuc_win/ }, '[data-beat-quest-run-result="win"]');
    await page.evaluate(() => document.querySelector('[data-beat-quest-close]').click());
    const r2 = await heap();
    await step('weekly-back', { name: '㉑ クエストの画面へ戻る', bgm: /emerald_rush/ }, '[data-beat-quest]');
    mem.push({ tag, before: m0, map: r0, after: r1, back: r2 });
    await page.close();
  }
  // 表を書く
  const ok = (t) => (t.over.length || t.overlap.length ? `× ${[...t.over, ...t.overlap].join(' / ')}` : '✓');
  let md = `# ビートクエストの一連の流れ(r1213-005 追記) 通しで遊んだ確かめ表\n\n撮った日時: ${new Date().toISOString()}\n\n| 大きさ | 流れの行 | 止め絵 | 鳴っている曲(BGM の id) | 表のとおりか | メモ |\n| --- | --- | --- | --- | --- | --- |\n`;
  for (const r of rows) md += `| ${r.tag} | ${r.scene} | ${r.file} | ${r.bgm} | ${ok(r.text)} | ${r.note || ''} |\n`;
  md += `\n## メモリ(結果の画面の前後。JS ヒープは gc 後・絵は出ている img の元の大きさ×4)\n\n| 大きさ | クエストの画面 JS / 絵 / 節 | 結果の画面 JS / 絵 / 節 | 結果を閉じた後(お話) JS / 絵 / 節 | 3つの遠征の後 JS / 絵 / 節 |\n| --- | --- | --- | --- | --- |\n`;
  for (const m of mem) md += `| ${m.tag} | ${m.before.js}MB / ${m.before.img}MB / ${m.before.nodes} | ${m.map.js}MB / ${m.map.img}MB / ${m.map.nodes} | ${m.after.js}MB / ${m.after.img}MB / ${m.after.nodes} | ${m.back.js}MB / ${m.back.img}MB / ${m.back.nodes} |\n`;
  md += `\n## ページのエラー\n\n${errors.length ? errors.map((e) => `- ${e}`).join('\n') : 'なし'}\n`;
  fs.writeFileSync(path.join(OUT, 'report.md'), md);
  console.log(md);
  await browser.close(); process.exit(process.exitCode || 0);
})().catch((e) => { console.error(e); process.exit(1); });
