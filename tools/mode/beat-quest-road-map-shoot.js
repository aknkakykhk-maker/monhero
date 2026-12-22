#!/usr/bin/env node
// ビートクエストの「色と音が戻る地図」(第1章)を、公開の印を切ったまま本物の画面で撮る。
//   node tools/mode/beat-quest-road-map-shoot.js --out <dir> [--sizes 390x844,320x568,844x390] [--done 3] [--look] [--video] [--scale 2] [--swap 元の絵の名前=差し替える絵の道]
// --done N … 第N話までクリアした保存で始める / --look … 修行の場・もう一度・まだの話・章の終わりの止め絵
// 既定は、次の話へ進む → 戦い(すぐ勝つ)→ 結果 → 色と音が戻る → 次の場所。保存は撮るブラウザの中だけ
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const ROOT = process.env.BQ_ROOT || path.resolve(__dirname, '..', '..');
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const OUT = path.resolve(opt('--out', '.')), SIZES = opt('--sizes', '390x844').split(',').map((s) => s.split('x').map(Number));
const OLD = A.includes('--old'), EP = Number(opt('--ep', 12)), VIDEO = A.includes('--video'), SOLO = A.includes('--solo'), SHOW = A.includes('--show'), SCALE = Number(opt('--scale', 1)), STEP = Number(opt('--step', 0)), PARTY = opt('--party', 'Pixie,Tiger,Suezo').split(','), RATE = Number(opt('--rate', 0.9));
const MODE = opt('--mode', 'keep'), TAG = OLD ? 'before' : MODE, PORT = 9500 + Math.floor(Math.random() * 400);
fs.mkdirSync(OUT, { recursive: true });
// --fx … バトル部の技の演出(枝 claude/battle-fx-boost-proto)で撮る。部品は git から作業用の場所へ取り出すだけで、この枝には入れない
const FX = A.includes('--fx'), FXREF = opt('--fx-ref', 'origin/claude/battle-fx-boost-proto'), FXDIR = FX ? fs.mkdtempSync(path.join(require('os').tmpdir(), 'bqfx-')) : '';
if (FX) execFileSync('sh', ['-c', `git -C "${ROOT}" archive ${FXREF} tools/battle/fx-boost | tar -x -C "${FXDIR}"`]);
const { chromium } = require('playwright');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const INIT = (o) => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi');
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_rhythm_play_defaults_restored_v1', 'mh_rhythm_six_lane_seen_v1', 'mh_rhythm_look_intro_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_rhythm_dungeon_intro_seen_v1', 'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1', 'mh_first_battle_done_v1']) put(k, true);
  put('mh_assistant_selected_v1', 'mua');
  const seq = Array.from({ length: o.done }, (_, i) => i + 1);
  put('mh_beat_quest_story_v2', { v: 1, started: seq, cleared: seq });
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  put('mh_beat_quest_starter_v2', { v: 1, pick: 'Pixie', joined: ['Tiger', 'Suezo'] });
  put('mh_beat_quest_tutorial_v2', { v: 1, seen: ['ep1-pick', 'train', 'ep2-map', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'ep1-crit', 'ep2-guts', 'ep2-order', 'ep2-map', 'ep3-techs', 'drops', 'gear', 'element', 'play-guard'] });
  window.__mhBeatQuestAllChapters = true; window.__mhBeatQuestPolish = o.mode;
};
(async () => {
  const srv = http.createServer((q, r) => { const u0 = decodeURIComponent(q.url.split('?')[0]), f = path.join(FX && u0.startsWith('/tools/battle/fx-boost/') ? FXDIR : ROOT, u0); if (!(f.startsWith(ROOT) || (FXDIR && f.startsWith(FXDIR))) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(PORT);
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all(SIZES.map(async ([W, H]) => {
    const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const page = await ctx.newPage(); const sz = `${W}x${H}`; const errs = [];
    page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
    await page.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    if (opt('--swap', '')) { const [a, b] = opt('--swap', '').split('='); await page.route(new RegExp(`${a}\\.(jpg|webp)`), (r) => r.fulfill({ status: 200, contentType: 'image/jpeg', body: fs.readFileSync(b) })); } // 新しい絵を、本体に入れずに本物の地図へ仮にはめる
    { const Z = require(path.join(ROOT, 'tools', 'boot', 'quiet-boot-seed')); for (const f of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(Z[f]()); } // ほかの遊びの初回の案内を出さない
    await page.addInitScript(INIT, { mode: 'new', done: Number(opt('--done', 3)) });
    // 第100話から先までクリアした保存で撮る時だけ、進み具合の読み込みの上限(99話)を、撮るブラウザの中で外す(ゲームのファイルは変えない。本体が直れば何もしない)
    if (Number(opt('--done', 3)) > 99) await page.route(/\.js(\?|$)/, async (r) => { const f = path.join(ROOT, decodeURIComponent(new URL(r.request().url()).pathname)); const t = fs.existsSync(f) && /80-screen-rhythm-quest\.js$|game-system\.compiled\.js$/.test(f) ? fs.readFileSync(f, 'utf8') : ''; if (!t) return r.continue(); const i = t.indexOf('beatQuestStoryNormalize ='); return r.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: i < 0 ? t : t.slice(0, i) + t.slice(i).replace(/n ?<= ?99/, 'n<=120') }); });
    const txt = (p) => page.evaluate((s) => { const rx = new RegExp(s); const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && rx.test((b.innerText || '').replace(/\s+/g, ' ').trim())); if (!x) return false; x.click(); return true; }, p);
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 });
    await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
    await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
    for (let i = 0; i < 8; i++) { if (!(await txt('^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$'))) break; await page.waitForTimeout(250); }
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 });
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]').click()); await page.waitForTimeout(1200);
    await page.evaluate(() => document.querySelector('[data-rhythm-hub-intro-ok]')?.click()); await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]')?.click());
    await page.waitForFunction(() => typeof BEAT_QUEST_STORE === 'object' && typeof BeatQuestBattle === 'function' && document.querySelector('[data-beat-quest]'), null, { timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(800);
    await page.evaluate(() => { window.__bqSe = []; if (typeof Audio_ === 'object') Audio_.fgPlaySeFile = (src) => { window.__bqSe.push([performance.now(), src, 1]); return Promise.resolve(null); }; });
    let stopRec = null;
    if (VIDEO) { // 画面のコマを時刻つきでためて、あとで等間隔の動画にする
      const cdp = await ctx.newCDPSession(page), fr = []; cdp.on('Page.screencastFrame', (e) => { fr.push([e.metadata.timestamp, Buffer.from(e.data, 'base64')]); cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}); });
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88 });
      stopRec = async () => { await cdp.send('Page.stopScreencast'); const d = fs.mkdtempSync(path.join(OUT, 'fr-')); const l = fr.map((f, i) => { const p = path.join(d, `${i}.jpg`); fs.writeFileSync(p, f[1]); return `file '${p}'\nduration ${Math.max(0.001, i + 1 < fr.length ? fr[i + 1][0] - f[0] : 0.4).toFixed(4)}`; }); fs.writeFileSync(path.join(d, 'l.txt'), l.join('\n')); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(d, 'l.txt'), '-vf', 'fps=30,pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', path.join(OUT, `video-${sz}-${TAG}.mp4`)]); fs.rmSync(d, { recursive: true }); console.log(sz, 'コマ', fr.length);
        const S0 = fr[0][0], se = await page.evaluate(() => window.__bqSe.map(([t, f, g]) => [(performance.timeOrigin + t) / 1000, f, g])), V = path.join(OUT, `video-${sz}-${TAG}.mp4`), dur = fr[fr.length - 1][0] - S0 + 0.4;
        const L = se.map(([t, f, g]) => [Math.max(0, t - S0), f === 'thump' ? 'thump' : f[0] === '@' ? path.join(ROOT, 'tools/art-sources/se-library/opengameart', f.slice(1)) : path.join(ROOT, 'monster-hero', f), g]).filter(([, f]) => f === 'thump' || fs.existsSync(f));
        const inp = [], flt = []; let n = 1; const add = (a, f) => { inp.push(...a); flt.push(`[${n}:a]${f}[a${n}]`); n += 1; };
        const bgm = opt('--bgm', ''); if (bgm) add(['-t', String(dur), '-i', path.join(ROOT, bgm)], `volume=0.22`);
        for (const [t, f, g] of L) { const ms = Math.round(t * 1000); if (f === 'thump') add(['-f', 'lavfi', '-t', '0.34', '-i', "aevalsrc='0.85*exp(-11*t)*sin(2*PI*(42*t+90/22*(1-exp(-22*t))))':s=44100"], `volume=${(g * 0.8).toFixed(2)},adelay=${ms}|${ms}`); else add(['-t', '3.2', '-i', f], `volume=${(g * 0.7).toFixed(2)},adelay=${ms}|${ms}`); }
        if (n > 1) { const o = V.replace('.mp4', '-s.mp4'); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', V, ...inp, '-filter_complex', `${flt.join(';')};${Array.from({ length: n - 1 }, (_, i) => `[a${i + 1}]`).join('')}amix=inputs=${n - 1}:normalize=0:duration=longest,alimiter=limit=0.95,apad[o]`, '-map', '0:v', '-map', '[o]', '-shortest', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', o]); fs.renameSync(o, V); } console.log('音', L.length); };
    }
    const who = [], shot = (n) => VIDEO ? null : page.screenshot({ path: path.join(OUT, `${n}-${sz}.png`) }), wait = (ms) => page.waitForTimeout(ms);
    const cl = (q) => page.evaluate((x) => { const b = [...document.querySelectorAll(x)].find((e) => e.offsetParent && !e.disabled); if (b) b.click(); return !!b; }, q);
    await cl('[data-beat-quest-story-open]'); await page.waitForSelector('[data-beat-quest-road]', { timeout: 9000 }); await wait(1800); await shot('1-next');
    if (A.includes('--perf')) { // CPU 4倍の重さで、進む動きのコマの間隔と、1枚を焼く時間
      const c = await ctx.newCDPSession(page); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      const run = async (q) => { await page.evaluate(() => { window.__m = []; let p = 0; window.__on = true; const f = (t) => { if (p) window.__m.push(t - p); p = t; if (window.__on) requestAnimationFrame(f); }; requestAnimationFrame(f); }); await cl(q); await wait(1500); return page.evaluate(() => { window.__on = false; const d = window.__m.slice().sort((x, y) => x - y); return `平均${(d.reduce((x, y) => x + y, 0) / d.length).toFixed(1)}ms 34ms超${d.filter((x) => x > 34).length}/${d.length} 最大${d[d.length - 1].toFixed(0)}`; }); };
      who.push({ はじめて通る: await run('[data-beat-quest-story-ep="2"]'), 戻る: await run('[data-beat-quest-story-ep="4"]'), もう一度: await run('[data-beat-quest-story-ep="2"]') });
      who.push(await page.evaluate(async () => { const t = performance.now(); for (let i = 0; i < 4; i++) await beatQuestRoadBake('images/story-bg/bq_great_rock.jpg', 0.7, 460 + i, 436, 60, true); return `1枚を焼く ${Math.round((performance.now() - t) / 4)}ms`; }));
    } else if (A.includes('--strip')) { // その章の10か所を、色つきと色あせで順に撮る(--ch 2 --done 15 で半分まで)
      const C = opt('--ch', '1'); await cl(`[data-beat-quest-map-ch="${C}"]`); await wait(900);
      for (let e = 1; e <= 10; e++) { await page.evaluate((i) => { const v = document.querySelector('.road-view'), k = (v.scrollWidth) / 10.8; v.scrollLeft = k * i + k / 2 - v.clientWidth / 2; }, e - 1); await wait(650); await shot(`s${C}-${String(e).padStart(2, '0')}`); }
    } else if (A.includes('--look')) { // 止め絵: 修行の場・もう一度・まだの話・章の終わり
      await cl('[data-beat-quest-train="c1_windmill"]'); await wait(1600); await shot('2-train-lock'); await cl('[data-beat-quest-train="c1_gate"]'); await wait(1700); await shot('3-train');
      await cl('[data-beat-quest-story-ep="3"]'); await wait(1700); await shot('4-again'); await cl('[data-beat-quest-story-ep="7"]'); await wait(1700); await shot('5-lock');
      await page.evaluate(() => { const v = document.querySelector('.road-view'); v.scrollLeft = 99999; }); await wait(900); await shot('6-end'); await page.evaluate(() => { const v = document.querySelector('.road-view'); v.scrollLeft = v.clientWidth * 1.3; }); await wait(900); await shot('7-seam');
      who.push(await page.evaluate(() => { const r = (q) => [...document.querySelectorAll(q)].filter((e) => e.offsetWidth).map((e) => [e.offsetWidth, e.offsetHeight]); return { sign: r('.road-sign')[0], train: r('.road-train')[0], dot: r('.road-dots button')[0], imgs: document.querySelectorAll('.rt img').length }; }));
    } else { // 進む → 戦い(すぐ勝つ)→ 結果 → 色と音が戻る → 次へ。そのあと、もう一度・修行・章の切り替え
      if (VIDEO) await wait(700); await cl('[data-beat-quest-map-go]');
      let won = false; for (let k = 0; k < 90 && !won; k++) {
        await wait(200); await txt('^スキップ'); await cl('[data-beat-quest-coach] button'); await cl('[data-beat-quest-look-skip]');
        const st = await page.evaluate(async () => { const b = BEAT_QUEST_STORE.get().battle; if (!b) return 'none'; if (document.querySelector('[data-beat-quest-run-result]')) return 'result'; if (document.querySelector('[data-beat-quest-scene]')) return 'scene'; if (b.over) { document.querySelector('[data-beat-quest-drops] button:not([disabled])')?.click(); document.querySelector('[data-beat-quest-next]')?.click(); return 'over'; } if (!document.querySelector('[data-beat-quest-battle]')) return 'wait'; await BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, foe: { ...s.battle.foe, hp: 1 } } })); const now = beatQuestTurnNow(BEAT_QUEST_STORE.get().battle), m = now && now.who === 'ally' ? BEAT_QUEST_STORE.get().battle.members[now.i] : null; await beatQuestTurnDone({ judgments: { MARVELOUS: 36, GREAT: 4, MISS: 0 }, fullCombo: true, cleared: true, precise: 20 }, { turn: true, techId: m ? m.techs[0] : null }); return 'hit'; });
        won = st === 'result';
      }
      who.push('勝ち ' + won); await wait(2600); await shot('8-result');
      for (let k = 0; k < 25 && !(await page.evaluate(() => !!document.querySelector('[data-beat-quest-road]') && !document.querySelector('[data-event-story]'))); k++) { await page.evaluate(() => document.querySelector('[data-beat-quest-drops] button:not([disabled])')?.click()); await txt('^受け取らない'); await txt('^(地図へ|次へ|閉じる|OK|分かった)'); await txt('^スキップ'); await wait(250); }
      for (const [n, ms] of [['9-back-a', 350], ['9-back-b', 500], ['9-go', 1500], ['9-arrive', 1500]]) { await wait(ms); await shot(n); }
      if (VIDEO) { await wait(700); await cl('[data-beat-quest-story-ep="3"]'); await wait(2100); await cl('[data-beat-quest-train="c1_windmill"]'); await wait(2100); await cl('[data-beat-quest-story-ep="5"]'); await wait(500); await page.evaluate(() => document.querySelector('.road-view').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await wait(1100); await cl('[data-beat-quest-map-ch="2"]'); await wait(1300); await cl('[data-beat-quest-map-ch="1"]'); await wait(1300); await stopRec(); }
    }
    console.log(sz, JSON.stringify(who), errs.length ? errs : 'エラー0'); await ctx.close();
  }));
  await br.close(); srv.close();
})();
