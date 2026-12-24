#!/usr/bin/env node
// ビートクエストの「戦いのあいだ武器を持つ」(39-beat-quest-wield.jsx)を、本物の戦いの画面で 武器なし・あり を並べて撮る。公開の印は切のまま(撮るブラウザの中だけ窓の旗で出す)。
//   node tools/mode/beat-quest-wield-shots.js --out <dir> [--sizes 390x844,320x568,844x390] [--party Pixie:spear,Mia:sword,Undine:staff] [--tier 1] [--ep 1]
//     [--scenes stand,tech,own,foe] [--only on|off] [--at -300,-60,60,260] [--patch] [--perf]
//   stand 選ぶ画面 / tech 先頭の子が武器の技 / own 先頭の子が自分の技 / foe 敵の技を受ける(--own はり手 で技の名前)
//   --patch … 組み立てずに、いまの 39-beat-quest-wield.jsx を画面へ流し込む(表と描き方の調整用)/ --perf … 撮らずに重さを測る(CPU を4倍遅く・武器なし/あり)
// 時計をこちらで送って撮るので、機械の遅さは写らない。保存は撮るブラウザの中だけ・通信は止める
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..'), A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; }, has = (k) => A.includes(k);
const OUT = path.resolve(opt('--out', '.')), SIZES = opt('--sizes', '390x844').split(',').map((s) => s.split('x').map(Number)), PARTY = opt('--party', 'Pixie:spear,Mia:sword,Undine:staff').split(',').map((s) => s.split(':')), SCENES = opt('--scenes', 'stand,tech,own,foe').split(','), AT = opt('--at', '-300,-60,60,260').split(',').map(Number), ONLY = opt('--only', '');
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const INIT = () => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua');
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1']) put(k, true);
  const seq = Array.from({ length: 12 }, (_, i) => i + 1); put('mh_beat_quest_story_v2', { v: 1, started: seq, cleared: seq }); localStorage.setItem('mh_beat_quest_preview_proto', '1'); put('mh_beat_quest_starter_v2', { v: 1, pick: 'Pixie', joined: ['Tiger', 'Suezo'] });
  put('mh_beat_quest_tutorial_v2', { v: 1, seen: ['ep1-pick', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'ep1-crit', 'ep2-guts', 'ep2-order', 'ep2-map', 'ep3-techs', 'drops', 'gear', 'element', 'play-guard', 'ex-gauge', 'ex-full'] }); window.__mhBeatQuestAllChapters = true; window.__mhBattleFxBoostPreview = true; };
// 1戦を作る。side = 次に動く側・tech = 先頭の子の技(wa = 武器の技・ほかは名前)
const BATTLE = async ([party, tier, ep, side, tech, on]) => {
  window.__mhBeatQuestWield = on; document.querySelectorAll('[data-event-story]').forEach((e) => { e.style.display = 'none'; });
  const members = party.map(([sp]) => ({ sp, exp: 900 })), items = party.map(([, form], i) => ({ uid: `a${i}`, form, rarity: 'N', tier, plus: 0, dup: 0 })), plan = beatQuestRunPlan({ party: { members }, boss: beatQuestStoryBossOf(ep), seed: 11 }), k = plan.length - 1;
  const b = beatQuestTurnStart({ party: { members }, boss: plan[k], tier: 2, equip: { arms: { v: 3, items }, armWield: Object.fromEntries(members.map((m, i) => [beatQuestMemberKey(m), [`a${i}`, null, null, null]])), armSlots: 1 }, progression: true });
  b.foe.hp = b.foe.hpMax = 99999; b.run = { step: k, foes: plan, exp: 0, bossDealt: 0, ended: false, gained: 0, seed: 11, story: ep, ch: 1 };
  const own = beatQuestTechsOf(members[0].sp), id = tech === 'wa' ? 'wa:a0' : ((own.find((t) => t.name === tech) || own[0]).chartId || (own.find((t) => t.name === tech) || own[0]).id); b.members[0].techs = tech === 'wa' ? ['wa:a0', own[0].chartId || own[0].id] : [id, 'wa:a0'];
  if (side === 'foe') { const f = b.foe, T = beatQuestStoryFoeOriginals(plan[k].id, plan[k].sp, 'boss') || BEAT_QUEST_FOE_LOOK_TECHS[BEAT_QUEST_LOOK_TECH_OF[f.look] || f.look] || beatQuestTechsOf(f.sp), t = T.find((x) => x.name === tech) || T[0]; b.foe = { ...f, techs: [t.chartId || t.id] }; }
  if (!b.queue.some((q) => q.who === side)) b.queue.push({ who: side, i: 0 });
  b.queue = [...b.queue].sort((p, q) => (q.who === side) - (p.who === side) || (p.i || 0) - (q.i || 0)); BEAT_QUEST_BOSS_SEEN.key = `11|${k}|0`; BEAT_QUEST_SCENE_SEEN.key = ''; window.__hit = 0;
  if (!window.__st) { window.__st = BEAT_QUEST_FX_STAGE.start; BEAT_QUEST_FX_STAGE.start = (o) => { const r = window.__st(o); window.__hit = r ? performance.now() + r.hit : -1; window.__end = r ? r.end - r.hit : 0; return r; }; }
  await BEAT_QUEST_STORE.update(() => ({ battle: null })); await new Promise((r) => setTimeout(r, 60)); await BEAT_QUEST_STORE.update(() => ({ battle: b })); return id;
};
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const br = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0;
  await Promise.all(SIZES.map(async ([W, H]) => {
    const page = await (await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: Number(opt('--scale', 2)), hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
    await page.route(/^https?:\/\/(?!localhost)/, (r) => (/supabase/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort())); await page.addInitScript(INIT); if (has('--perf')) await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => raf((t) => { const o = !!document.querySelector('.bqbout'), a = performance.now(); f(t); if (window.__tick) window.__tick(performance.now() - a, o); }); const G = WebGLRenderingContext.prototype, put = G.texSubImage2D; G.texSubImage2D = function (...a) { const im = a[a.length - 1]; if (window.__pf && im && im.width) window.__pf.px += (im.width + 2) * (im.height + 2); return put.apply(this, a); }; }); else await page.clock.install();
    await page.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
    for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => { const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$/.test((b.innerText || '').trim())); if (x) x.click(); return !!x; }))) break; await page.waitForTimeout(250); }
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]').click()); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]').click()); await page.waitForTimeout(900); await page.evaluate(() => document.querySelector('[data-rhythm-hub-intro-ok]')?.click()); await page.waitForTimeout(300); await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]')?.click());
    await page.waitForFunction(() => typeof BEAT_QUEST_STORE === 'object' && typeof BeatQuestBattle === 'function' && document.querySelector('[data-beat-quest]'), null, { timeout: 60000 }); await page.waitForTimeout(300);
    if (has('--patch')) await page.addScriptTag({ content: `Object.assign(BEAT_QUEST_WIELD,(()=>{${fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest-wield.jsx'), 'utf8')};return BEAT_QUEST_WIELD})())` });
    const judge = { MARVELOUS: 28, GREAT: 6, MISS: 6 }, tier = Number(opt('--tier', 1)), ep = Number(opt('--ep', 1));
    for (const sc of SCENES) for (const on of [false, true]) {
      if (ONLY && (ONLY === 'on') !== on) continue; const tag = `${sc}-${W}x${H}-${on ? 'on' : 'off'}`, tech = sc === 'tech' ? 'wa' : opt('--own', ''), id = await page.evaluate(BATTLE, [PARTY, tier, ep, sc === 'foe' ? 'foe' : 'ally', tech, on]);
      await page.waitForTimeout(700); await page.waitForFunction(() => !document.querySelector('.bqx-box'), null, { timeout: 8000 }).catch(() => {});
      if (sc === 'stand') { await page.waitForTimeout(500); await page.screenshot({ path: path.join(OUT, `${tag}.jpg`), type: 'jpeg', quality: 90 }); continue; }
      if (has('--perf')) { // CPU を4倍遅くして、場面を N 回: 用意の時間・1コマの描く計算(rAF の中)・絵を置く面に増えた広さ・1コマの四角の数
        const cdp = await page.context().newCDPSession(page), all = [], ready = []; let put = 0; await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
        for (let k = 0; k < Number(opt('--n', 3)); k++) {
          if (k) { await page.evaluate(BATTLE, [PARTY, tier, ep, sc === 'foe' ? 'foe' : 'ally', tech, on]); await page.waitForTimeout(900); }
          await page.evaluate((id) => { const D = window.__pf = { d: [], px: 0, on: false, end: false, t0: performance.now(), ready: 0 }; window.__tick = (ms, o) => { if (o && !D.on) { D.on = true; D.ready = performance.now() - D.t0; } if (o) D.d.push(ms); else if (D.on) D.end = true; }; void beatQuestTurnDone({ judgments: { MARVELOUS: 28, GREAT: 6, MISS: 6 }, fullCombo: false, cleared: true, precise: 12 }, { turn: true, techId: id }); }, sc === 'foe' ? null : id);
          await page.waitForFunction(() => window.__pf.end, null, { timeout: 40000 }); const r = await page.evaluate(() => { const D = window.__pf; return { d: D.d, ready: D.ready, px: D.px }; }); all.push(...r.d.slice(2)); ready.push(r.ready); put = r.px; await page.waitForTimeout(300);
        }
        await cdp.send('HeapProfiler.collectGarbage'); const heap = (await cdp.send('Runtime.getHeapUsage')).usedSize; await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await cdp.detach(); all.sort((x, y) => x - y); ready.sort((x, y) => x - y);
        console.log(`${tag}: 用意 ${ready[ready.length >> 1].toFixed(0)}ms・1コマの計算 中央 ${all[all.length >> 1].toFixed(2)}ms・遅い5% ${all[Math.floor(all.length * 0.95)].toFixed(2)}ms(${all.length}コマ)・面へ置いた絵 ${(put / 2048 / 2048 * 100).toFixed(1)}%・JSメモリ ${(heap / 1048576).toFixed(1)}MB`); continue;
      }
      await page.evaluate(() => { const M = new Map(); window.__css = (dt) => { for (const a of document.getAnimations()) { let m = M.get(a); if (m === undefined) { m = Number(a.currentTime) || 0; try { a.pause(); } catch (e) {} } else m += dt * (a.playbackRate || 1); M.set(a, m); try { a.currentTime = m; } catch (e) {} } }; });
      await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 100))); await page.evaluate(([id, J]) => { window.__hit = 0; void beatQuestTurnDone({ judgments: J, fullCombo: false, cleared: true, precise: 12 }, { turn: true, techId: id }); }, [sc === 'foe' ? null : id, judge]);
      const go = async (ms) => { await page.clock.runFor(ms); await page.evaluate((m) => window.__css(m), ms); }; let still = false, hit = 0; for (let i = 0; i < 120 && !hit; i++) { await go(33); await page.waitForTimeout(25); const s = await page.evaluate(() => [window.__hit, !!document.querySelector('.bqbout-still .fig'), performance.now()]); hit = s[0]; if (s[1] && !still && i > 4 && has('--still')) { still = true; await page.screenshot({ path: path.join(OUT, `${tag}-still.jpg`), type: 'jpeg', quality: 90 }); } }
      if (!(hit > 0)) { console.log(tag, '舞台で描けていない', hit, errs, await page.evaluate(() => { const b = BEAT_QUEST_STORE.get ? BEAT_QUEST_STORE.get().battle : null, l = b && b.log && b.log[b.log.length - 1]; let x = null; try { x = b && BEAT_QUEST_BOUT.of(b); } catch (e) { x = String(e); } return JSON.stringify([l && [l.k, l.tech, l.target, l.v], x && (x.name || x), b && BEAT_QUEST_BOUT.state(b)]); }).catch((e) => String(e).slice(0, 200))); bad++; await page.clock.resume(); continue; }
      let n = await page.evaluate(() => performance.now()); for (const [i, a] of AT.entries()) { while (n < hit + a - 1) { const m = Math.max(1, Math.min(33, Math.round(hit + a - n))); await go(m); n += m; } await page.screenshot({ path: path.join(OUT, `${tag}-${String(i).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 90 }); }
      await go(2500); await page.clock.resume();
    }
    if (errs.length) { bad++; console.log(`${W}x${H} エラー`, errs); } else console.log(`${W}x${H} エラー0`);
  }));
  await br.close(); srv.close(); process.exitCode = bad ? 1 : 0;
})();
