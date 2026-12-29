#!/usr/bin/env node
// ビートクエストのクリティカルの場面(BeatQuestScene・台帳 r1218-002)を撮る。本物のゲームを開き、物語の戦いの状態を作って
// 「普通のクリティカル」「スーパークリティカル」のフィニッシュの場面を出す(戦いの計算は通さず、記録の1行だけ作る)。
//   node tools/mode/beat-quest-critical-shots.js --out <フォルダ> [--sizes 390x844,320x568,844x390] [--video] [--reduce]
// 【出す物】 <種類>-<幅>x<高さ>.jpg(着弾の 0.45 秒後の止め絵)/ --video のとき <種類>-<幅>x<高さ>.webm(場面の頭から 3.2 秒)
//   --reduce … 端末の「動きを減らす」設定で撮る。保存データは撮るブラウザの中だけ。Supabase へは送らない
//   --rotate … ゲーム内の「横画面」(RHYTHM_VIEW_ROTATION・強制横)で回した器の中に場面を出して撮る(縦の大きさで使う)
//   --foe <話> [--foe-before] … 物語の山場の敵の絵で撮る(第3章の見た目 look の確かめ)
//   --kinds crit,super,ko,big … 撮る種類(ko = 撃破の札・big = 高い桁の数字。既定は crit,super)/ --big <数> … big で出す数字(既定 9876543)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path = require('path'), http = require('http'), fs = require('fs'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', '.')), PORT = Number(argOf('--port', 9431));
const SIZES = String(argOf('--sizes', '390x844')).split(',').map((s) => s.split('x').map(Number));
const VIDEO = args.includes('--video'), REDUCE = args.includes('--reduce'), ROTATE = args.includes('--rotate');
const BIG_V = Number(argOf('--big', 9876543)); // big で出す数字
// --foe <話の番号> … 物語のその話の山場の敵(BEAT_QUEST_STORY_FOES・見た目の look も)で撮る / --foe-before … look を外して撮る(絵を替える前の形)
const FOE_NO = Number(argOf('--foe', 0)) || 0, FOE_BEFORE = args.includes('--foe-before');
const KINDS = String(argOf('--kinds', 'crit,super')).split(',').filter(Boolean);
const SUF = `${REDUCE ? '-reduce' : ''}${ROTATE ? '-rotated' : ''}${FOE_NO ? `-ep${FOE_NO}${FOE_BEFORE ? '-before' : ''}` : ''}`;
fs.mkdirSync(OUT, { recursive: true });

const INIT = () => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_intro_done', true); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_assistant_selected_v1', 'mua'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_play_defaults_restored_v1', true); put('mh_rhythm_six_lane_seen_v1', true); put('mh_rhythm_look_intro_seen_v1', true);
  put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_inherited_unique_level_compensation_v1', true);
  put('mh_rhythm_dungeon_intro_seen_v1', true);
  put('mh_beat_quest_open_story_v2', { v: 1, started: [1, 2, 3], cleared: [1, 2, 3] });
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  localStorage.setItem('mh_beat_quest_open_starter_v2', JSON.stringify({ v: 1, pick: 'Kyubi', joined: ['Tiger', 'Suezo'] }));
};

(async () => {
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(ROOT, u === '/' ? '/monster-hero/index.html' : u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const t = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' }[path.extname(f).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': t }); fs.createReadStream(f).pipe(res);
  }).listen(PORT);
  const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [];
  for (const [W, H] of SIZES) {
    const tag = `${W}x${H}`;
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, reducedMotion: REDUCE ? 'reduce' : 'no-preference', ...(VIDEO ? { recordVideo: { dir: OUT, size: { width: W, height: H } } } : {}) });
    const page = await ctx.newPage(); const tStart = Date.now(), marks = {};
    page.on('pageerror', (e) => errors.push(`${tag} ${String(e && e.message || e).slice(0, 200)}`));
    await page.route(/supabase\.co/, (r) => r.abort());
    await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(INIT);
    const clickText = (p) => page.evaluate((s) => { const rx = new RegExp(s); const x = [...document.querySelectorAll('button')].find((b) => rx.test((b.innerText || '').replace(/\s+/g, ' ').trim())); if (!x) return false; x.click(); return true; }, p);
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 });
    await passTitle(page, { timeout: 30000 });
    await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 });
    for (let i = 0; i < 8; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$'))) break; await page.waitForTimeout(300); }
    // ビートクエストの部品が読み込まれるまで(モードごとに分けて読む・r1217-001)
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click() || document.querySelector('button[aria-label="モンヒロビート"]')?.click());
    await page.waitForFunction(() => typeof BeatQuestScene === 'function' || !!document.querySelector('[data-rhythm-mode-hub]'), null, { timeout: 30000 });
    if (!(await page.evaluate(() => typeof BeatQuestScene === 'function'))) {
      await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
      await page.waitForTimeout(1500);
      await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]')?.click());
      await page.waitForFunction(() => typeof BeatQuestScene === 'function', null, { timeout: 60000 });
    }
    // 第1話の初戦の案内(演奏の頭の説明 ep1-crit)の止め絵
    await page.evaluate(() => {
      document.querySelectorAll('[data-event-story]').forEach((el) => { el.style.display = 'none'; });
      const host = document.createElement('div'); host.id = 'bq-gate-shot'; document.body.appendChild(host);
      BEAT_QUEST_PLAY_GATE.cur = { step: BEAT_QUEST_PLAY_GATE_STEPS.find((x) => x.id === 'ep1-crit'), quest: { ep: 1 }, resolve: () => {} };
      ReactDOM.createRoot(host).render(React.createElement(BeatQuestPlayGateView));
    });
    await page.waitForTimeout(600);
    { const f = path.join(OUT, `gate-ep1-crit-${tag}.png`); await page.screenshot({ path: f }); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-q:v', '4', f.replace(/\.png$/, '.jpg')]); fs.unlinkSync(f); }
    await page.evaluate(() => { BEAT_QUEST_PLAY_GATE.cur = null; beatQuestPlayGateEmit(); document.getElementById('bq-gate-shot').remove(); });
    if (ROTATE) { await page.evaluate(() => RHYTHM_VIEW_ROTATION.set(RHYTHM_VIEW_ROTATION.preferredAngle())); await page.waitForTimeout(1200); }
    for (const kind of KINDS) {
      const t0 = Date.now();
      await page.evaluate(([k, bigV, foeNo, foeBefore]) => {
        const old = document.getElementById('bq-crit-shot'); if (old) { old._root.unmount(); old.remove(); }
        const party = { members: [{ sp: 'Tiger', exp: 400 }, { sp: 'Kyubi', exp: 400 }, { sp: 'Suezo', exp: 400 }] };
        const b = beatQuestRunStart({ party, boss: BEAT_QUEST_TURN_BOSSES[0], tier: 2, seed: 7 });
        b.run.story = 3; b.foe = { ...b.foe, sp: 'Kyubi', name: 'キュウビ', hpMax: 9000, hp: 4000 };
        if (foeNo) b.run.story = foeNo; // 話ごとの戦いの背景(第2章など)もその話で出す
        if (foeNo) { const f = BEAT_QUEST_STORY_FOES[foeNo]; const { look: _l, ...rest } = b.foe; b.foe = { ...rest, sp: f.sp, name: f.name, ...(f.look && !foeBefore ? { look: f.look } : {}) }; }
        // ko … 当てた数字で敵の体力が0になる(撃破の札)/ big … 7けたの数字(高い桁)
        if (k === 'ko') { b.foe = { ...b.foe, hp: 0 }; b.over = 'win'; } // 撃破の札は体力0で勝った時だけ(beatQuestSceneKo)
        if (k === 'big') b.foe = { ...b.foe, hpMax: 99999999, hp: 50000000 };
        const v = k === 'big' ? bigV : 2220;
        b.log = [...b.log, { k: 'ally', i: 0, tech: 'かみつき', id: 'x', habit: 'heavy', rate: 100, v, crit: true, ...(k !== 'crit' ? { superCrit: true } : {}) }];
        const host = document.createElement('div'); host.id = 'bq-crit-shot'; host.style.cssText = 'position:fixed;inset:0;z-index:99999;color:#fff';
        (document.querySelector('[data-mh-view-rotation="true"]') || document.body).appendChild(host);
        const root = ReactDOM.createRoot(host); host._root = root;
        root.render(React.createElement(React.Fragment, null, React.createElement('style', null, BEAT_QUEST_BATTLE_CSS), React.createElement(BeatQuestScene, { b, onDone: () => {} })));
      }, [kind, BIG_V, FOE_NO, FOE_BEFORE]);
      marks[kind] = (t0 - tStart) / 1000;
      // 着弾の瞬間(筆の斬撃と当たった所の光)
      await page.waitForTimeout(1350 + 60);
      { const f = path.join(OUT, `${kind}-hit-${tag}${SUF}.png`); await page.screenshot({ path: f }); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-q:v', '4', f.replace(/\.png$/, '.jpg')]); fs.unlinkSync(f); }
      await page.waitForTimeout(Math.max(0, (kind === 'ko' ? 2900 : 1800) - (Date.now() - t0))); // 撃破は「撃破!」が出た後
      const f = path.join(OUT, `${kind}-${tag}${SUF}.png`);
      await page.screenshot({ path: f });
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-q:v', '4', f.replace(/\.png$/, '.jpg')]); fs.unlinkSync(f);
      await page.waitForTimeout(kind === 'ko' ? 1500 : 2600);
    }
    const v = page.video(); await ctx.close();
    if (v) { fs.renameSync(await v.path(), path.join(OUT, `video-${tag}${REDUCE ? '-reduce' : ''}.webm`)); fs.writeFileSync(path.join(OUT, `video-${tag}${REDUCE ? '-reduce' : ''}.json`), JSON.stringify(marks)); } // 場面が始まった秒(動画の頭から・目安)
  }
  await browser.close(); server.close();
  console.log(errors.length ? `画面のエラー ${errors.length} 件\n${errors.join('\n')}` : '画面のエラー 0 件');
})();
