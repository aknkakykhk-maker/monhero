#!/usr/bin/env node
// 物語の敵の技の演出を、本物の結果の場面で撮って1枚に並べる(溜め・当たり・当たりの後)。公開の印は切のまま。保存・Supabase には触れない(検査のブラウザの中だけ)。
//   node tools/mode/beat-quest-fx-foe-sheet.js --out <dir> [--eps 1,2,3] [--n 3] [--size 390x844] [--ally Pixie,Tiger]
//   --tech はり手,かみつき … 名指しの技だけ(--n より先)。--film … 当たりの前後を細かく9コマ撮る
//   --n = 1体で撮る技の数(技の表から等間隔に選ぶ)。--ally を付けると、味方の技を撮る(敵は --eps の1つ目)
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..'), A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const OUT = path.resolve(opt('--out', '.')), EPS = opt('--eps', '1').split(',').map(Number), N = Number(opt('--n', 3)), [W, H] = opt('--size', '390x844').split('x').map(Number), ALLY = opt('--ally', '').split(',').filter(Boolean); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const INIT = () => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua');
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1']) put(k, true);
  const seq = Array.from({ length: 12 }, (_, i) => i + 1); put('mh_beat_quest_story_v2', { v: 1, started: seq, cleared: seq }); localStorage.setItem('mh_beat_quest_preview_proto', '1'); put('mh_beat_quest_starter_v2', { v: 1, pick: 'Pixie', joined: ['Tiger', 'Suezo'] });
  put('mh_beat_quest_tutorial_v2', { v: 1, seen: ['ep1-pick', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'ep1-crit', 'ep2-guts', 'ep2-order', 'ep2-map', 'ep3-techs', 'drops', 'gear', 'element', 'play-guard'] }); window.__mhBeatQuestAllChapters = true; window.__mhBattleFxBoostPreview = true; };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); await new Promise((ok) => srv.listen(0, ok));
  const br = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await (await br.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await page.route(/^https?:\/\/(?!localhost)/, (r) => (/supabase/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort())); await page.addInitScript(INIT);
  await page.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
  for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => { const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$/.test((b.innerText || '').trim())); if (x) x.click(); return !!x; }))) break; await page.waitForTimeout(200); }
  await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]').click()); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]').click()); await page.waitForTimeout(1000); await page.evaluate(() => document.querySelector('[data-rhythm-hub-intro-ok]')?.click()); await page.waitForTimeout(300); await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]')?.click());
  await page.waitForFunction(() => typeof BEAT_QUEST_STORE === 'object' && typeof BeatQuestBattle === 'function' && document.querySelector('[data-beat-quest]'), null, { timeout: 60000 }); await page.waitForTimeout(500);
  const rows = [];
  for (const [ep, sp] of ALLY.length ? ALLY.map((s) => [EPS[0], s]) : EPS.map((e) => [e, ''])) {
    const list = await page.evaluate(([ep, sp]) => { document.querySelectorAll('[data-event-story]').forEach((e) => { e.style.display = 'none'; }); const f = beatQuestRunPlan({ party: { members: [{ sp: 'Pixie', exp: 900 }] }, boss: beatQuestStoryBossOf(ep), seed: 11 }).at(-1);
      const T = sp ? beatQuestTechsOf(sp) : beatQuestStoryFoeOriginals(f.id, f.sp, 'boss') || BEAT_QUEST_FOE_LOOK_TECHS[BEAT_QUEST_LOOK_TECH_OF[f.look] || f.look] || beatQuestTechsOf(f.sp); return T.map((t) => [t.chartId || t.id, t.name]); }, [ep, sp]);
    const want = opt('--tech', '').split(',').filter(Boolean), pick = want.length ? list.filter(([, n]) => want.includes(n)) : list.filter((_, i) => i % Math.max(1, Math.floor(list.length / N)) === 0).slice(0, N);
    for (const [id, name] of pick) {
      await page.evaluate(async ([ep, id, sp]) => { const members = [sp || 'Pixie', ...['Tiger', 'Suezo', 'Mocchi'].filter((s) => s !== sp).slice(0, 2)].map((s) => ({ sp: s, exp: 900 })), plan = beatQuestRunPlan({ party: { members }, boss: beatQuestStoryBossOf(ep), seed: 11 }), k = plan.length - 1;
        const b = beatQuestTurnStart({ party: { members }, boss: plan[k], tier: 2, equip: null, progression: true }); b.run = { step: k, foes: plan, exp: 0, bossDealt: 0, ended: false, gained: 0, seed: 11, story: ep, ch: 2 }; if (sp) b.members[0].techs = [id]; else b.foe = { ...b.foe, techs: [id] };
        const side = sp ? 'ally' : 'foe'; b.queue = [...b.queue].sort((p, q) => (q.who === side) - (p.who === side) || (p.i || 0) - (q.i || 0)); BEAT_QUEST_BOSS_SEEN.key = `11|${k}|0`; BEAT_QUEST_SCENE_SEEN.key = ''; window.__hit = 0; if (!window.__st) { window.__st = BEAT_QUEST_FX_STAGE.start; BEAT_QUEST_FX_STAGE.start = (o) => { const r = window.__st(o); window.__hit = r ? performance.now() + r.hit : -1; return r; }; }
        await BEAT_QUEST_STORE.update(() => ({ battle: null })); await new Promise((r) => setTimeout(r, 60)); await BEAT_QUEST_STORE.update(() => ({ battle: b })); }, [ep, id, sp]);
      await page.waitForFunction(() => BEAT_QUEST_FX_STAGE.ready(BEAT_QUEST_STORE.get().battle), null, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(900);
      await page.evaluate(([id, sp]) => { void beatQuestTurnDone({ judgments: { MARVELOUS: 28, GREAT: 6, MISS: 6 }, fullCombo: false, cleared: true, precise: 12 }, { turn: true, techId: sp ? id : null }); }, [id, sp]);
      await page.waitForFunction(() => window.__hit !== 0, null, { timeout: 5000, polling: 20 }).catch(() => {}); const cell = [];
      for (const d of A.includes('--film') ? [-330, -200, -90, 20, 90, 170, 270, 400, 560] : [-170, 40, 230]) { await page.evaluate((d) => new Promise((r) => setTimeout(r, Math.max(0, window.__hit + d - performance.now()))), d); const p = path.join(OUT, `${sp || ep}-${rows.length}-${cell.length}.jpg`); await page.screenshot({ path: p, type: 'jpeg', quality: 80 }); cell.push(p); }
      rows.push({ title: `${sp || ep} ${name}${(await page.evaluate(() => window.__hit)) < 0 ? '(新しい演出なし)' : ''}`, cell }); await page.waitForFunction(() => !document.querySelector('[data-beat-quest-scene]'), null, { timeout: 6000 }).catch(() => {});
    }
  }
  const html = `<body style="margin:0;font:700 15px sans-serif;display:grid;grid-template-columns:repeat(${A.includes('--film') ? 1 : 3},auto);gap:8px;width:max-content">${rows.map((r) => `<div><div>${r.title}</div>${r.cell.map((c) => `<img style="width:${W > H ? 300 : 150}px" src="data:image/jpeg;base64,${fs.readFileSync(c).toString('base64')}">`).join('')}</div>`).join('')}</body>`;
  const s = await br.newPage(); await s.setContent(html); await s.locator('body').screenshot({ path: path.join(OUT, `sheet-${ALLY.join('-') || EPS.join('-')}-${W}x${H}.jpg`), type: 'jpeg', quality: 85 });
  console.log(`${rows.length}技`, rows.filter((r) => /なし/.test(r.title)).map((r) => r.title), errs.length ? errs : 'エラー0'); await br.close(); srv.close(); process.exitCode = errs.length ? 1 : 0;
})();
