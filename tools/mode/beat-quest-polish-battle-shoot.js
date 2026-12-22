#!/usr/bin/env node
// ビートクエストの戦いの画面を、公開の印を切ったまま本物の画面で撮る(磨きの見本の前後)。
//   node tools/mode/beat-quest-polish-battle-shoot.js --out <dir> [--sizes 390x844,320x568,844x390] [--old | --mode keep|new] [--ep 12] [--video] [--solo] [--scale 2]
// 戦いは物語の第 ep 話の1戦目を、撮るブラウザの中だけで始める。技の成績は 90%(演奏は通さない)。保存・Supabase には触れない。
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const ROOT = process.env.BQ_ROOT || path.resolve(__dirname, '..', '..');
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const OUT = path.resolve(opt('--out', '.')), SIZES = opt('--sizes', '390x844').split(',').map((s) => s.split('x').map(Number));
const OLD = A.includes('--old'), EP = Number(opt('--ep', 12)), VIDEO = A.includes('--video'), SOLO = A.includes('--solo'), SCALE = Number(opt('--scale', 1)), STEP = Number(opt('--step', 0)), RATE = Number(opt('--rate', 0.9));
const MODE = opt('--mode', 'keep'), TAG = OLD ? 'before' : MODE, PORT = 9500 + Math.floor(Math.random() * 400);
fs.mkdirSync(OUT, { recursive: true });
const { chromium } = require('playwright');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const INIT = (o) => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi');
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_rhythm_play_defaults_restored_v1', 'mh_rhythm_six_lane_seen_v1', 'mh_rhythm_look_intro_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_rhythm_dungeon_intro_seen_v1', 'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1', 'mh_first_battle_done_v1']) put(k, true);
  put('mh_assistant_selected_v1', 'mua');
  const seq = Array.from({ length: 12 }, (_, i) => i + 1);
  put('mh_beat_quest_story_v2', { v: 1, started: seq, cleared: seq });
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  put('mh_beat_quest_starter_v2', { v: 1, pick: 'Pixie', joined: ['Tiger', 'Suezo'] });
  put('mh_beat_quest_tutorial_v2', { v: 1, seen: ['ep1-pick', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'ep1-crit', 'ep2-guts', 'ep2-order', 'ep2-map', 'ep3-techs', 'drops', 'gear', 'element', 'play-guard'] });
  window.__mhBeatQuestAllChapters = true; window.__mhBeatQuestPolish = o.mode;
};
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(PORT);
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all(SIZES.map(async ([W, H]) => {
    const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const page = await ctx.newPage(); const sz = `${W}x${H}`; const errs = [];
    page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
    await page.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(INIT, { mode: OLD ? 'off' : MODE });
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
    await page.evaluate(([ep, solo, step, o]) => {
      document.querySelectorAll('[data-event-story]').forEach((e) => { e.style.display = 'none'; });
      const members = [{ sp: 'Pixie', exp: 900 }, { sp: 'Tiger', exp: 900 }, { sp: 'Suezo', exp: 900 }].slice(0, solo ? 1 : 3);
      const plan = beatQuestRunPlan({ party: { members }, boss: beatQuestStoryBossOf(ep), seed: 11 }), foe = plan[step === 0 ? plan.length - 1 : 0];
      const b = beatQuestTurnStart({ party: { members }, boss: foe, tier: 2, equip: null, progression: true });
      b.run = { step: step === 0 ? plan.length - 1 : 0, foes: plan, exp: 0, bossDealt: 0, ended: false, gained: 0, seed: 11, story: ep, ch: 2 };
      if (o.crit) for (let sd = 1; sd < 9000; sd++) if (beatQuestHash(`crit|${sd}|${ep}||${b.run.step}|1|0|${b.queue && b.queue[0].who === 'foe' ? 1 : 0}`) % 10000 < 300) { b.run.seed = sd; break; }
      if (o.ko) b.foe = { ...b.foe, hp: 300 };
      return BEAT_QUEST_STORE.update(() => ({ battle: b }));
    }, [EP, SOLO, STEP, { crit: A.includes('--crit'), ko: A.includes('--ko') }]);
    await page.waitForSelector('[data-beat-quest-battle]', { timeout: 15000 }).catch(async () => { errs.push('戦いが出ない ' + (await page.evaluate(() => document.body.innerText.slice(0, 200)))); });
    await page.waitForTimeout(1700);
    const shot = (n) => page.screenshot({ path: path.join(OUT, `${n}-${sz}-${TAG}.png`) });
    let stopRec = null;
    if (VIDEO && !A.includes('--perf')) { // 画面のコマを時刻つきでためて、あとで等間隔の動画にする
      const cdp = await ctx.newCDPSession(page), fr = []; cdp.on('Page.screencastFrame', (e) => { fr.push([e.metadata.timestamp, Buffer.from(e.data, 'base64')]); cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}); });
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88 });
      stopRec = async () => { await cdp.send('Page.stopScreencast'); const d = fs.mkdtempSync(path.join(OUT, 'fr-')); const l = fr.map((f, i) => { const p = path.join(d, `${i}.jpg`); fs.writeFileSync(p, f[1]); return `file '${p}'\nduration ${Math.max(0.001, i + 1 < fr.length ? fr[i + 1][0] - f[0] : 0.4).toFixed(4)}`; }); fs.writeFileSync(path.join(d, 'l.txt'), l.join('\n')); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(d, 'l.txt'), '-vf', 'fps=30,pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', path.join(OUT, `video-${sz}-${TAG}.mp4`)]); fs.rmSync(d, { recursive: true }); console.log(sz, 'コマ', fr.length); };
    }
    // --perf … CPU 4倍の重さで、結果の場面のあいだのコマの間隔を測る(止め絵は撮らない)
    if (A.includes('--perf')) { const c = await ctx.newCDPSession(page); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await page.evaluate(() => { window.__d = []; window.__w = []; let p = null; const f = (t) => { const sc = !!document.querySelector('[data-beat-quest-scene]'); if (p && p.sc === sc) (sc ? window.__d : window.__w).push(t - p.t); p = { t, sc }; requestAnimationFrame(f); }; requestAnimationFrame(f); }); }
    const turn = (rate, crit) => page.evaluate(async ([rt, c]) => {
      const b = BEAT_QUEST_STORE.get().battle, now = beatQuestTurnNow(b); let techId = null;
      if (now.who === 'ally') { const m = b.members[now.i]; techId = m.techs.find((id) => { const t = beatQuestTechById(m.sp, id, m); return t && beatQuestTechCost(t) <= m.guts; }); }
      const r = Math.random; Math.random = () => (c ? 0.001 : 0.999);
      const N = 40; try { await beatQuestTurnDone({ judgments: { MARVELOUS: Math.round(N * (rt - 0.15)), GREAT: 6, MISS: Math.max(0, N - Math.round(N * (rt - 0.15)) - 6) }, fullCombo: false, cleared: true, precise: 12 }, { turn: true, techId }); } finally { Math.random = r; }
      const L = BEAT_QUEST_STORE.get().battle.log.at(-1); return [L.k, L.v, !!L.crit];
    }, [rate, crit]);
    const who = []; let doneAlly = false, doneFoe = false;
    for (let k = 0; k < (VIDEO ? 4 : 6) && !(await page.evaluate(() => BEAT_QUEST_STORE.get().battle?.over)) && (VIDEO || !(doneAlly && doneFoe)); k++) {
      const w = await page.evaluate(() => beatQuestTurnNow(BEAT_QUEST_STORE.get().battle)?.who);
      if (VIDEO) await page.waitForTimeout(1300); else if (w === 'foe' ? !doneFoe : !doneAlly) await page.waitForTimeout(1150).then(() => shot(w === 'foe' ? '4-foe-pick' : '1-pick'));
      const t0 = Date.now(); who.push(await turn(VIDEO ? [0.9, 0.99, 0.8, 0.95][k % 4] : RATE, true));
      const at = async (n, ms) => { if (VIDEO) return; await page.waitForTimeout(Math.max(0, ms - (Date.now() - t0))); await shot(n); };
      if (w === 'ally' && !doneAlly) { await at('2-hit', OLD ? 1450 : 1120); if (!A.includes('--ko')) await at('3-total', OLD ? 3000 : 1750); doneAlly = true; }
      if (w === 'foe' && !doneFoe) { await at('5-foe-hit', OLD ? 1700 : 1350); doneFoe = true; }
      if (VIDEO) await page.waitForSelector('[data-beat-quest-scene]', { timeout: 3000 }).catch(() => {});
      await page.waitForFunction(() => !document.querySelector('[data-beat-quest-scene],[data-beat-quest-total]'), null, { timeout: 9000 }).catch(() => {});
      if (A.includes('--ko') && w === 'ally') { await at('6-ko', OLD ? 3000 : 1950); }
      who.push(`${Date.now() - t0}ms`); await page.waitForTimeout(250);
    }
    if (VIDEO && !A.includes('--perf')) { await page.waitForTimeout(900); await stopRec(); }
    if (A.includes('--perf')) console.log(sz, TAG, ...(await page.evaluate(() => ['__d', '__w'].map((k) => { const d = window[k].slice().sort((a, b) => a - b), n = d.length; return `${k === '__d' ? '結果の場面' : '選ぶ画面'} コマ${n} 平均${(d.reduce((a, b) => a + b, 0) / n).toFixed(1)}ms 95%点${d[Math.floor(n * 0.95)].toFixed(1)} 34ms超${d.filter((x) => x > 34).length} 最大${d[n - 1].toFixed(0)}`; }))));
    console.log(sz, TAG, JSON.stringify(who), errs.length ? errs : 'エラー0'); await ctx.close();
  }));
  await br.close(); srv.close();
})();
