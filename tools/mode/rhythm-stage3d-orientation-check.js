#!/usr/bin/env node
// 1つの立体の舞台(試作)を、縦 / 端末を横 / 縦横ボタンで回した横 の3つで開き、
//   ① 舞台の板が演奏エリアと同じ大きさ ② 押した場所のサブレーンが光り、絵の上でもその場所が明るくなる
//   ③ 演奏の途中で向きを変えても、板と道が新しい大きさで取り直される ④ WebGL を失ったら、いまの描き方へ戻る
// を実ブラウザで確かめる(2026-12-22 社長「縦横ボタンで横にした画面の不具合が多いからそっちもちゃんと見るようにしてね」)。
//   node tools/mode/rhythm-stage3d-orientation-check.js [--shots <フォルダ>] [--only 縦,横,回]
// 本物の Supabase へは送らない。保存は撮るブラウザの中だけ。
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const { chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'));
const { createFakeSupabase } = require(path.join(ROOT, 'tools/playbot/lib/fake-supabase.js'));
const { eventStorySeed } = require(path.join(ROOT, 'tools/boot/quiet-boot-seed.js'));
const SHOTS = arg('shots', ''); if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let failed = 0; const ok = (name, cond, detail = '') => { console.log(`${cond ? '✓' : '✗'} ${name}${detail ? ' — ' + detail : ''}`); if (!cond) failed++; };
const mime = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const SEED = `(()=>{const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));put('mh_breeder_name','テスト');put('mh_breeder_icon','Mocchi');put('mh_onboarded',true);
  for(const k of ['mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_rhythm_tutorial_seen_v1','mh_quick_rhythm_intro_seen_v1','mh_quick_rhythm_bg_seen_v1','mh_rhythm_hell_story_seen_v1'])put(k,true);
  put('mh_monster_roster',['Suezo','Golem','Tiger','Ham','Pixie','Monol','Oboro','Mocchi']);put('mh_rhythm_owned_songs_v1',['almagest']);
  put('mh_rhythm_best_v1',{almagest:Object.fromEntries(['EASY','NORMAL','HARD','EXPERT','MASTER'].map(d=>[d,{bestScore:900000,maxCombo:10,played:true,clear:true}]))});
  localStorage.setItem('mh_rhythm_canvas_v1','webgl');localStorage.setItem('mh_rhythm_stage3d_proto_v1','mid');})()`;
// 準備の段階での失敗。それぞれ、ブラウザの側だけを壊す(ゲームは触らない)
const FAULTS = {
  まとめ描きなし: { init: () => { const g = WebGLRenderingContext.prototype.getExtension; WebGLRenderingContext.prototype.getExtension = function (n) { return n === 'ANGLE_instanced_arrays' ? null : g.call(this, n); }; } },
  舞台のシェーダーが作れない: { init: () => { const P = WebGLRenderingContext.prototype, src = P.shaderSource, st = P.getShaderParameter, at = P.attachShader, pp = P.getProgramParameter, bad = new WeakSet(); P.shaderSource = function (h, t) { if (/uniform vec4 uRoad/.test(t)) bad.add(h); return src.call(this, h, t); }; P.getShaderParameter = function (h, k) { return bad.has(h) && k === this.COMPILE_STATUS ? false : st.call(this, h, k); }; P.attachShader = function (p, h) { if (bad.has(h)) bad.add(p); return at.call(this, p, h); }; P.getProgramParameter = function (p, k) { return bad.has(p) && k === this.LINK_STATUS ? false : pp.call(this, p, k); }; } },
  WebGLが無い: { init: () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; }, backend: '2d' },
  準備の途中で失う: { init: () => { const g = WebGLRenderingContext.prototype.createBuffer; let n = 0; WebGLRenderingContext.prototype.createBuffer = function () { if (this.canvas?.matches?.('[data-rhythm-note-canvas]') && ++n === 6) this.getExtension('WEBGL_lose_context')?.loseContext(); return g.call(this); }; }, backend: '2d' },
  背景の絵が読めない: { block: /eclipse.*\.(webp|png|jpg)/ },
};
async function run(browser, name, viewport, rotate, fault) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const sb = createFakeSupabase();
  await context.route('**/*', route => {
    if (fault?.block?.test(route.request().url())) return route.abort();
    const u = route.request().url(), m = u.match(/^https:\/\/sky\.test\/(.*)$/);
    if (m) { const f = path.join(ROOT, decodeURIComponent(m[1].split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' }); return route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': mime[path.extname(f)] || 'application/octet-stream', 'access-control-allow-origin': '*' } }); }
    return /supabase\.co/.test(u) ? sb.handle(route) : route.abort();
  });
  await context.addInitScript(() => { window.__mhSupabaseStubbed = true; });
  if (fault?.init) await context.addInitScript(fault.init);
  await context.addInitScript(SEED); await context.addInitScript(eventStorySeed());
  const page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  const click = re => page.evaluate(p => { const b = [...document.querySelectorAll('button,summary')].find(x => new RegExp(p).test(x.textContent)); if (b) b.click(); return !!b; }, re);
  const down = s => page.evaluate(s => { const b = s.aria ? document.querySelector(`button[aria-label="${s.aria}"]`) : [...document.querySelectorAll('button')].find(x => x.textContent.includes(s.text)); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }, s);
  const shut = async n => { for (let i = 0; i < n; i++) { if (!(await click('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await page.waitForTimeout(300); } };
  await page.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), null, { timeout: 90000 }); await down({ text: 'TAP TO START' });
  await page.waitForFunction(() => !!document.querySelector('button[aria-label="トップ画面へ進む"]'), null, { timeout: 60000 }); await down({ aria: 'トップ画面へ進む' });
  await page.waitForTimeout(1800); await shut(12);
  await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForTimeout(1500); await shut(6);
  await click('ソロライブ'); await page.waitForTimeout(1800); await shut(3);
  // 縦横ボタンを押す(端末が向きの固定を断ったときの、自前の回転になる)
  if (rotate) { await page.evaluate(() => document.querySelector('[data-rhythm-orientation-toggle]')?.click()); await page.waitForTimeout(1200); }
  const angle = await page.evaluate(() => document.querySelector('[data-mh-view-rotation="true"]') ? 'rotated' : 'plain');
  ok(`${name}: ${rotate ? 'ボタンで自前の回転になった' : '回していない'}`, (angle === 'rotated') === !!rotate, angle);
  await page.evaluate(() => document.querySelector('[data-rhythm-song-row="almagest"]')?.click()); await page.waitForTimeout(900);
  await page.evaluate(() => document.querySelector('[data-rhythm-difficulty="HELL"]')?.click()); await page.waitForTimeout(500);
  if (!(await click('^(▶\\s*)?決定$'))) throw new Error('曲を始められない');
  await page.waitForFunction(() => window.__mhTestHooks?.rhythmSongMs?.() > 800, null, { timeout: 60000, polling: 100 });
  // 演奏エリアの中の位置(0〜1)→ 画面の点。回した横は、器の箱と向きから出す
  const geometry = () => page.evaluate(() => {
    const a = document.querySelector('[data-rhythm-play-area]'), c = document.querySelector('[data-rhythm-note-canvas]'), b = a.getBoundingClientRect(), r = RHYTHM_VIEW_ROTATION.rectOf(a), q = RHYTHM_VIEW_ROTATION.rectOf(c);
    const t = document.querySelector('[data-mh-view-rotation="true"]'), m = t ? getComputedStyle(t).transform : 'none';
    return { box: { l: b.left, t: b.top, r: b.right, b: b.bottom }, w: r.width, h: r.height, cw: q.width, ch: q.height, px: [c.width, c.height], on: a.dataset.rhythmStage3d || '', err: window.__mhStage3dError || '', m, line: RHYTHM_JUDGMENT_LINE_Y.ratio, vw: innerWidth, vh: innerHeight };
  });
  const toScreen = (g, x, y) => { const mm = /matrix\(([^)]*)\)/.exec(g.m), v = mm ? mm[1].split(',').map(Number) : [1, 0];
    if (Math.abs(v[1]) < .5) return [g.box.l + x * g.w, g.box.t + y * g.h];
    return v[1] > 0 ? [g.box.r - y * g.h, g.box.t + x * g.w] : [g.box.l + y * g.h, g.box.b - x * g.w]; };
  if (fault) {
    const look = () => page.evaluate(() => { const c = document.querySelector('[data-rhythm-note-canvas]'), a = document.querySelector('[data-rhythm-play-area]'); return { on: a.dataset.rhythmStage3d || '', road: getComputedStyle(document.querySelector('[data-rhythm-lane-svg]')).display, air: !!document.querySelector('[data-eclipse-air]'), bg: !!document.querySelector('[data-eclipse-scene]'), backend: c.dataset.rhythmNoteBackend || '', seen: getComputedStyle(c).visibility, ms: window.__mhTestHooks.rhythmSongMs() }; });
    await page.waitForTimeout(1800); const a = await look(); await page.waitForTimeout(500); const b = await look();
    ok(`${name}: いまの描き方で曲が続く`, !b.on && b.road !== 'none' && b.air && b.bg && b.seen !== 'hidden' && b.ms > a.ms && (!fault.backend || b.backend === fault.backend), JSON.stringify(b));
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png') });
    ok(`${name}: ページのエラーなし`, !errors.length, errors.slice(0, 2).join(' / ')); await context.close(); return;
  }
  let g = await geometry();
  ok(`${name}: 舞台が動いている`, !!g.on, g.on || g.err);
  ok(`${name}: 板と演奏エリアの大きさが同じ`, Math.abs(g.cw - g.w) < 1.5 && Math.abs(g.ch - g.h) < 1.5 && Math.abs(g.px[0] - g.w * 1.5) < 2, `エリア ${g.w.toFixed(0)}×${g.h.toFixed(0)} / 板 ${g.cw.toFixed(0)}×${g.ch.toFixed(0)} / 画素 ${g.px.join('×')}`);
  if (rotate) ok(`${name}: 横長の形になっている`, g.w > g.h);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png') });
  // ② 押した場所。サブレーン 1・4・7・10 の真ん中を判定線の上で押す
  const cdp = await context.newCDPSession(page), pick = [1, 4, 7, 10], wrong = [], dark = [], rise = [];
  for (const sub of pick) {
    const at = await page.evaluate(s => rhythmProjectBoundary((s + .5) / 2, RHYTHM_JUDGMENT_LINE_Y.ratio), sub), p = toScreen(g, at, g.line);
    // 絵の上での明るさは、判定線より少し手前の床(押した光が出る所)で見る
    const floor = await page.evaluate(s => rhythmProjectBoundary((s + .5) / 2, .94), sub), f = toScreen(g, floor, .94), clip = { x: Math.max(0, f[0] - 6), y: Math.max(0, f[1] - 6), width: 12, height: 12 };
    const once = async () => { const b = await page.screenshot({ clip }); return page.evaluate(async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let s = 0; for (let k = 0; k < d.length; k += 4) s += d[k + 2]; return s / (d.length / 4); }, 'data:image/png;base64,' + b.toString('base64')); };
    // 押した光は、押した直後の約0.14秒だけ強く、0.46秒で3割まで下がる(RHYTHM_STAGE_CANVAS の tapLevel。いまのゲームと同じ)。
    // 押した直後から続けて撮り、いちばん明るいコマどうしを、押す前の5枚と比べる(押す前にノーツが通って明るさが動いているときは、静かになるまで測り直す)
    const light = async () => { const v = []; for (let k = 0; k < 5; k++) v.push(await once()); return v; };
    let quiet = await light(); for (let k = 0; k < 8 && Math.max(...quiet) - Math.min(...quiet) > 15; k++) quiet = await light();
    const before = Math.max(...quiet);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p[0], y: p[1], id: 1, radiusX: 1, radiusY: 1 }] }); const after = Math.max(...await light());
    const lit = await page.evaluate(() => [...document.querySelectorAll('[data-rhythm-sublane-feedback]')].map((e, i) => (e._mhGlowWantPressed || e._mhGlowWantTouch || e.dataset.pressed === 'true') ? i : -1).filter(i => i >= 0));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(150);
    if (!lit.includes(sub) || lit.some(i => Math.abs(i - sub) > 1)) wrong.push(`${sub}→[${lit}]`); rise.push(`+${(after - before).toFixed(0)}`); if (!(after > before + 25)) dark.push(`${sub}: ${before.toFixed(0)}→${after.toFixed(0)}`);
  }
  ok(`${name}: 押した場所のサブレーンが光る`, !wrong.length, wrong.join(' ') || pick.join('・'));
  ok(`${name}: 絵の上でも、押した場所の床が明るくなる`, !dark.length, dark.join(' ') || rise.join(' '));
  // ③ 演奏の途中で向きを変える
  // 回した横では、実際に端末を横へ倒す(自前の回転をやめて、端末の向きに従うところまで見る)
  const was = g.box; await page.setViewportSize({ width: viewport.height, height: viewport.width });
  await page.waitForTimeout(1500); g = await geometry();
  ok(`${name}: 途中で向きを変えても、板の大きさがそろう`, Math.abs(was.r - g.box.r) > 100 && Math.abs(g.cw - g.w) < 1.5 && Math.abs(g.ch - g.h) < 1.5 && !!g.on, `エリア ${g.w.toFixed(0)}×${g.h.toFixed(0)} / 板 ${g.cw.toFixed(0)}×${g.ch.toFixed(0)}`);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '-向きを変えたあと.png') });
  // ④ WebGL を取り上げる
  await page.evaluate(() => document.querySelector('[data-rhythm-note-canvas]').getContext('webgl').getExtension('WEBGL_lose_context').loseContext()); await page.waitForTimeout(1500);
  const back = await page.evaluate(() => ({ on: document.querySelector('[data-rhythm-play-area]').dataset.rhythmStage3d || '', road: getComputedStyle(document.querySelector('[data-rhythm-lane-svg]')).display, air: !!document.querySelector('[data-eclipse-air]'), bg: !!document.querySelector('[data-eclipse-scene]'), backend: document.querySelector('[data-rhythm-note-canvas]').dataset.rhythmNoteBackend, ms: window.__mhTestHooks.rhythmSongMs() }));
  await page.waitForTimeout(400); const later = await page.evaluate(() => window.__mhTestHooks.rhythmSongMs());
  ok(`${name}: WebGL を失うと、いまの描き方へ戻って曲が続く`, !back.on && back.road !== 'none' && back.air && back.bg && back.backend === '2d' && later > back.ms, JSON.stringify(back));
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '-WebGLを失ったあと.png') });
  ok(`${name}: ページのエラーなし`, !errors.length, errors.slice(0, 2).join(' / '));
  await context.close();
}
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  const only = arg('only', '縦,横,回,失敗').split(',');
  try {
    const jobs = [['縦', { width: 390, height: 844 }, false], ['横', { width: 844, height: 390 }, false], ['回', { width: 390, height: 844 }, true]].filter(j => only.includes(j[0]));
    if (only.includes('失敗')) for (const k in FAULTS) jobs.push(['失敗・' + k, { width: 390, height: 844 }, false, FAULTS[k]]);
    // 失敗の形は、まとめて3つずつ同時に開く(明るさを測らないので混んでいても結果が変わらない)
    const quick = jobs.filter(j => j[3]), slow = jobs.filter(j => !j[3]);
    const one = async j => { try { await run(browser, ...j); } catch (e) { ok(`${j[0]}: 最後まで確かめられた`, false, String(e.message || e).slice(0, 300)); } };
    for (let i = 0; i < quick.length; i += 3) await Promise.all(quick.slice(i, i + 3).map(one));
    for (const j of slow) { try { await run(browser, ...j); } catch (e) { ok(`${j[0]}: 最後まで確かめられた`, false, String(e.message || e).slice(0, 300)); } }
  } finally { await browser.close(); }
  console.log(failed ? `✗ ${failed}件` : '✓ 問題なし'); process.exit(failed ? 1 : 0);
})();
