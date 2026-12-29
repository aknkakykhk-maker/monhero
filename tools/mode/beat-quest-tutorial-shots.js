#!/usr/bin/env node
// ビートクエストの遊び方の案内(mh_beat_quest_open_tutorial_v2・BEAT_QUEST_TUTORIAL_STEPS)の止め絵を撮る(見る印 mh_beat_quest_preview_proto を入れたブラウザで)。
//   node tools/mode/beat-quest-tutorial-shots.js --out <フォルダ> [--sizes 390x844,844x390] [--battle-sec 60]
// 【撮る物】 物語の進み具合を場面ごとに変えて、案内の吹き出し(data-beat-quest-coach)が出たら1枚ずつ撮る
//   ・まっさら: クエストの画面 → 地図 → 第1話 → お話を送って戦い(技を選ぶ・防ぐ・…)。出た案内を順に撮り、指した物を押して進める
//   ・まっさらの続き: 第1話を決着させて結果の画面(ep1-exp・drops)→ 地図からクエストの画面へ(gear)
//   ・第1話クリア: 地図(ep2-map・train)→ 第2話の戦い(ep2-guts・ep2-order)/ 第2話クリア: クエストの画面(ep3-techs)→ 第3話の戦い(element)/ 第10話クリア: クエストの画面(weekly)
// 撮った案内と出なかった案内を report.md に書く。保存データ(mh_*)は撮るブラウザの中だけ。本物の Supabase へは送らない(通信は止める)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path = require('path'), http = require('http'), fs = require('fs'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', '.')), PORT = Number(argOf('--port', 9418)), BATTLE_SEC = Number(argOf('--battle-sec', 240));
const SIZES = String(argOf('--sizes', '390x844,844x390')).split(',').map((s) => s.split('x').map(Number));
fs.mkdirSync(OUT, { recursive: true });

const INIT = ([cl, seen]) => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_intro_done', true); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_assistant_selected_v1', 'mua'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_play_defaults_restored_v1', true); put('mh_rhythm_six_lane_seen_v1', true); put('mh_rhythm_look_intro_seen_v1', true);
  put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_inherited_unique_level_compensation_v1', true);
  put('mh_rhythm_dungeon_intro_seen_v1', true);
  // 物語の進み具合は場面ごとに決める(addInitScript の引数)。案内は見ていないことにする
  if (!localStorage.getItem('mh_beat_quest_open_story_v2') && cl.length) put('mh_beat_quest_open_story_v2', { v: 1, started: cl, cleared: cl });
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  localStorage.setItem('mh_beat_quest_open_starter_v2', JSON.stringify({ v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] })); // 最初の相棒は選んだ端末(相棒を選ぶ流れは beat-quest-starter-flow-check.js)
  // その進み具合の子なら見終わっているはずの案内は見たことにする
  if (seen.length && !localStorage.getItem('mh_beat_quest_open_tutorial_v2')) put('mh_beat_quest_open_tutorial_v2', { v: 1, seen });
};

const coachNow = () => { const el = document.querySelector('[data-beat-quest-coach]'); return el ? el.getAttribute('data-beat-quest-coach') : ''; };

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
  const rows = [], errors = [];
  const scenes = [
    { name: 'fresh', cleared: [] },
    { name: 'ep1done', cleared: [1], seen: ['ep1-pick', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'drops', 'gear'] },
    { name: 'ep2done', cleared: [1, 2], seen: ['ep1-pick', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'ep2-guts', 'ep2-order', 'ep2-map', 'train', 'drops', 'gear'] },
    { name: 'ep10done', cleared: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], seen: ['ep1-pick', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'ep2-guts', 'ep2-order', 'ep2-map', 'ep3-techs', 'train', 'element'] },
  ];
  for (const [W, H] of SIZES) for (const sc of scenes) {
    const tag = `${W}x${H}`;
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    page.on('pageerror', (e) => errors.push(`${tag} ${sc.name} ${String(e && e.message || e).slice(0, 200)}`));
    await page.route(/supabase\.co/, (r) => r.abort());
    await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(INIT, [sc.cleared, sc.seen || []]);
    const got = new Set();
    // 出たらすぐ(吹き出しの出る動き 0.25秒の後)撮る。演出の場面は数秒で消えるので、待ちすぎると消えかけを撮る
    const shotCoach = async (where, waitMs = 500) => {
      let id = '';
      for (let t = 0; t <= waitMs; t += 100) { id = await page.evaluate(coachNow); if (id && !got.has(id)) break; await page.waitForTimeout(100); }
      if (!id || got.has(id)) return id;
      await page.waitForTimeout(350);
      if ((await page.evaluate(coachNow)) !== id) return '';
      got.add(id);
      const f = path.join(OUT, `${id}-${tag}.png`), w = f.replace(/\.png$/, '.webp');
      await page.screenshot({ path: f }); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-quality', '82', w]); fs.unlinkSync(f);
      rows.push({ tag, id, where, file: path.basename(w), text: await page.evaluate(() => (document.querySelector('[data-beat-quest-coach] b') || {}).textContent || '') });
      return id;
    };
    const clickText = (p) => page.evaluate((s) => { const rx = new RegExp(s); const x = [...document.querySelectorAll('button')].find((b) => rx.test((b.innerText || '').replace(/\s+/g, ' ').trim())); if (!x) return false; x.click(); return true; }, p);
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
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 });
    await passTitle(page, { timeout: 30000 });
    await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 });
    for (let i = 0; i < 8; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$'))) break; await page.waitForTimeout(300); }
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click() || document.querySelector('button[aria-label="モンヒロビート"]')?.click());
    await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 });
    await closeOverlays();
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]').click());
    await page.waitForSelector('[data-rhythm-hub]', { timeout: 15000 });
    await closeOverlays();
    for (let i = 0; i < 40 && (await page.locator('[data-event-story]').count()); i++) { await closeOverlays(); await page.waitForTimeout(300); }
    await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]').click());
    await page.waitForSelector('[data-beat-quest]', { timeout: 15000 });
    await closeOverlays();
    await page.waitForTimeout(800);
    await shotCoach('クエストの画面');
    if (sc.name === 'ep10done') { await page.close(); continue; }
    // 案内が指している物を押して、その案内を終わらせる(遊ぶ人と同じ動き)
    //   el.click() では pointerdown が飛ばず、案内が「押した」と見ないので、本物の指の押し方で押す
    const clickCoachTarget = async (sel) => { try { await page.locator(sel).first().click({ timeout: 5000 }); return true; } catch (_) { return false; } };
    const closeSheet = () => page.evaluate(() => { const b = [...document.querySelectorAll('[role="dialog"] button, button')].find((x) => /^(閉じる|とじる|×|✕)$/.test((x.innerText || x.getAttribute('aria-label') || '').trim())); if (b) b.click(); return !!b; });
    if (sc.name === 'ep2done') {
      await clickCoachTarget('[data-beat-quest-techs-open]'); await page.waitForTimeout(800); await closeSheet(); await page.waitForTimeout(800);
    }
    await page.evaluate(() => document.querySelector('[data-beat-quest-story-open]').click());
    await page.waitForSelector('[data-beat-quest-map]', { timeout: 15000 });
    await page.waitForTimeout(1200);
    const ep = { fresh: 1, ep1done: 2, ep2done: 3 }[sc.name];
    await shotCoach('地図');
    // 次の話の点を押す(ep2-map の指す物)。修行の場が開いていれば、そのあと修行の場の案内が出る
    await clickCoachTarget(`[data-beat-quest-story-ep="${ep}"]`);
    await page.waitForTimeout(1200);
    await shotCoach('地図');
    // その話へ。お話を送って戦いまで
    await page.evaluate((n) => document.querySelector(`[data-beat-quest-story-ep="${n}"]`)?.click(), ep);
    await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('[data-beat-quest-map-go]')?.click());
    for (let i = 0; i < 200 && !(await page.locator('[data-beat-quest-battle]').count()); i++) {
      if (!(await clickText('^スキップ'))) await page.mouse.click(Math.round(W / 2), Math.round(H * 0.7));
      await page.waitForTimeout(250);
    }
    // 場面ごとに撮りたい案内(そろったら戦いを決着させる)
    const want = { fresh: ['ep1-pick', 'ep1-notes', 'ep1-finish', 'ep1-guard'], ep1done: ['ep2-guts', 'ep2-order'], ep2done: ['element'] }[sc.name];
    const where = `第${ep}話の戦い`;
    // 戦い: 案内が出たら撮って、指した物を押す。出ていなければ技を選んで攻撃・防ぐ
    const t0 = Date.now();
    while (Date.now() - t0 < BATTLE_SEC * 1000 && !want.every((x) => got.has(x))) {
      let id = await shotCoach(where);
      // 案内は 200ms ごとに探して出るので、押す前に毎回少し待つ(先に押すと次の案内が出ない)
      id = await shotCoach(where, 1200); // 前の案内が残っている間も待つ
      if (want.every((x) => got.has(x))) break;
      const clicked = await page.evaluate(() => {
        // 演出が上に重なっている物は押さない(遊ぶ人も押せない。押すと案内が出る前に進んでしまう)
        const q = (s) => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 24)); return t && (el.contains(t) || t.contains(el)) ? el : null; };
        const cover = document.querySelector('[data-beat-quest-scene]'); if (cover) { cover.click(); return ''; }
        if (q('[data-beat-quest-guard]')) { q('[data-beat-quest-guard]').click(); return ''; }
        const atk = q('[data-beat-quest-attack]');
        if (atk && atk.disabled) { const t = q('[data-beat-quest-techs] .bqv-tech:not([disabled])'); if (t) t.click(); return ''; }
        if (atk) { atk.click(); return 'atk'; }
        const nx = q('[data-beat-quest-next]') || q('[data-beat-quest-close]'); if (nx) nx.click();
        return '';
      });
      // 攻撃を押したら演奏が始まる。最初のノーツの案内は最初のノーツまでの短い間しか出ないので、細かく見張って撮る
      if (clicked === 'atk') for (let k = 0; k < 40; k++) { const c = await page.evaluate(coachNow); if (c && !got.has(c)) { await shotCoach(`${where}(演奏中)`); break; } await page.waitForTimeout(100); }
      await page.waitForTimeout(400);
    }
    if (sc.name === 'fresh') {
      // 第1話を勝ちで決着させて結果の画面へ(本体の決着の道 beatQuestTurnResolve・beatQuestTurnAfter を通す。落とし物は見る印の端末だけ出る)
      await page.waitForTimeout(1500);
      await page.evaluate(async () => { await BEAT_QUEST_STORE.update((s) => { const b = s.battle; const fin = { ...b, over: 'win', foe: { ...b.foe, hp: 0 }, dealt: 1234, run: { ...b.run, ended: true, settled: b.run.step, exp: 47, bossDealt: 1234, drop: typeof BEAT_QUEST_GEAR_BASES !== 'undefined' ? BEAT_QUEST_GEAR_BASES.slice(0, 3).map((x) => x.id) : [], dropTaken: '' } }; return beatQuestTurnResolve(s, fin); }); beatQuestTurnAfter(); });
      await page.waitForSelector('[data-beat-quest-run-result]', { timeout: 15000 });
      await page.waitForTimeout(2500); // 数字が数え上がり、札がめくれるのを待つ
      await shotCoach('結果');
      await clickCoachTarget('[data-beat-quest-run-result] .exps'); await page.waitForTimeout(1200);
      await shotCoach('結果');
      await clickCoachTarget('[data-beat-quest-loot-ready] [data-beat-quest-result-drop]'); await page.waitForTimeout(1500);
      await clickCoachTarget('[data-beat-quest-close]'); await page.waitForTimeout(1500);
      for (let i = 0; i < 40 && (await page.locator('[data-event-story]').count()); i++) { await clickText('^スキップ'); await page.waitForTimeout(300); }
      // 地図からクエストの画面へ戻ると「装備」の案内
      if (await page.locator('[data-beat-quest-map]').count()) { await page.evaluate(() => document.querySelector('[data-beat-quest-map] button[aria-label]')?.click()); await page.waitForTimeout(1500); }
      await shotCoach('クエストの画面');
    }
    await page.close();
  }
  const all = await (async () => { try { const s = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest-guide.jsx'), 'utf8'); return [...s.matchAll(/\{ id: '([a-z0-9-]+)', (?:t|who):/g)].map((m) => m[1]); } catch (_) { return []; } })();
  let md = `# ビートクエストの遊び方の案内 止め絵\n\n撮った日時: ${new Date().toISOString()}\n\n| 大きさ | 案内 | 出た場所 | 台詞 | 止め絵 |\n| --- | --- | --- | --- | --- |\n`;
  for (const r of rows) md += `| ${r.tag} | ${r.id} | ${r.where} | ${r.text} | ${r.file} |\n`;
  const seen = new Set(rows.map((r) => r.id));
  md += `\n## この道具では出なかった案内\n\n${all.filter((x) => !seen.has(x)).map((x) => `- ${x}`).join('\n') || 'なし'}\n`;
  md += `\n## ページのエラー\n\n${errors.length ? errors.map((e) => `- ${e}`).join('\n') : 'なし'}\n`;
  fs.writeFileSync(path.join(OUT, 'report.md'), md);
  console.log(md);
  await browser.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
