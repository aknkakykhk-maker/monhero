#!/usr/bin/env node
// モンヒロビートの曲が始まる前後(決定を押す3秒前〜演奏画面に入って15秒後)のメモリの山を、0.05秒きざみで測る。
//
// 【なぜあるか】(2026-12-22 社長「プレイ中落ちる原因究明とその直しも進めたい」)
//   iPhone の落ちた記録の足あとは、演奏の途中ではなく、演奏画面に入った最初の1行で終わる物が多い。
//   続けて遊んでたまる物は tools/memory-soak.js で測る。こちらは「始まる瞬間に何を一度に作るか」を見る。
//
// 使い方(先に node tools/build.js):
//   node tools/mode/rhythm-start-mem.js --songs almagest:HARD,big_bridge_no_shitou:HARD [--warm 2] [--runs 1] [--json out.json]
//   --warm N  測る曲の前に、同じ組のほかの曲を N 回 始めて8秒でやめる(続けて遊んだ後の形。既定1)
//   --ref 版  作業ツリーの代わりに、その版の monster-hero/ を配る(前と後の比べ) / --dpr 倍率(既定3) / --after 秒(既定15) / --verbose 出来事を全部出す
// 合格・不合格の検査ではなく、数字を出す道具。
//
// 【出る数字】
//   全体・描画(renderer)・GPU … /proc の使用メモリ(MB)。★Chromium の数字で、iPhone(WebKit)の数字ではない。前と後・曲どうしの比べに使う
//   作った物 … canvas・WebGL の絵・解いた音・読んだ絵の大きさを、作られた時刻つきで数えた物(画素×4・音の長さ×4。ブラウザによらない)
//   WebGL面(枚・iPhoneの見積もり) … まだごみ集めされていない WebGL の canvas。iPhone は loseContext のあとも面が残るので、残った大きさで数える(WebKit のソースからの見積もり。実測ではない)
//   層 … 合成の層の面積×倍率²×4(iPhone も層ごとに面を持つので、比べの目安になる)
// iPhone と同じ道: UA を iPhone に・音は区切って鳴らす道・ノーツは WebGL。本物の Supabase へは送らない。
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : d; };
const SONGS = String(arg('songs', 'almagest:HARD')).split(',').map((s) => { const [song, diff] = s.split(':'); return { song, diff: diff || 'HARD' }; });
const WARM = Math.max(0, Number(arg('warm', 1)) || 0), RUNS = Math.max(1, Number(arg('runs', 1)) || 1), DPR = Number(arg('dpr', 3)) || 3;
const AFTER = Math.max(2, Number(arg('after', 15)) || 15), JSON_OUT = arg('json', ''), REF = arg('ref', ''), VERBOSE = process.argv.includes('--verbose');
const ONLY = process.argv.includes('--first'); // --first … 測るのは先頭の曲だけ(ほかは慣らしにだけ使う)
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1';
let chromium;
try { ({ chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'))); } catch (e) { try { ({ chromium } = require('playwright')); } catch (e2) { console.log('SKIP: playwright が入っていないので動かせません'); process.exit(0); } }
const { createFakeSupabase } = require(path.join(ROOT, 'tools/playbot/lib/fake-supabase.js'));
const MIME = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
let base = null;
const readFile = (rel) => {
  if (REF) return (base || (base = require('../site-revision').revision(REF))).get(rel) || null;
  const f = path.join(ROOT, rel); return f.startsWith(ROOT) && fs.existsSync(f) && !fs.statSync(f).isDirectory() ? fs.readFileSync(f) : null;
};
const seed = (ids) => `(() => {
  const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_rhythm_hell_story_seen_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
  localStorage.setItem('mh_rhythm_canvas_v1', 'webgl');
  put('mh_rhythm_owned_songs_v1', ${JSON.stringify(ids)});
  put('mh_rhythm_best_v1', Object.fromEntries(${JSON.stringify(ids)}.map(id => [id, Object.fromEntries(['EASY','NORMAL','HARD','EXPERT','MASTER'].map(d => [d, { bestScore: 900000, maxCombo: 10, played: true, clear: true }]))])));
})()`;
// 作られた物を時刻つきで控える見張り(ゲームの動きは変えない)。生きている物は WeakRef で数える
const PROBE = () => {
  window.__mhForceLowMemAudio = true;
  const S = window.__sm = { ev: [], canvases: new Set(), tex: new Map(), audio: new Set(), imgs: new Set() };
  const now = () => performance.timeOrigin + performance.now();
  const log = (kind, mb, note) => { if (mb >= 0.2) S.ev.push([now(), kind, Math.round(mb * 100) / 100, note || '']); };
  const MB = 1048576;
  const where = () => { try { return (new Error().stack || '').split('\n').slice(3, 7).map((l) => (l.match(/at (?:Object\.|new )?([^\s(]+)/) || [, ''])[1]).filter((x) => x && !/^https?:/.test(x)).slice(0, 3).join('<'); } catch (e) { return ''; } };
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...a) {
    const first = !this.__smCtx, c = gc.call(this, type, ...a);
    if (c && first) { this.__smCtx = /webgl/i.test(type) ? 'gl' : '2d';
      // iPhone(WebKit)で描き込み先が持つ面の見積もり(画素×4バイトの何倍か): 表示用の面3 + antialias なら4倍の色の面と、stencil があれば4倍のステンシルの面
      if (this.__smCtx === 'gl') { const at = c.getContextAttributes() || {}; this.__smMul = 3 + (at.antialias ? 4 : 0) + (at.stencil || at.depth ? (at.antialias ? 4 : 1) : 0); this.__smGl = new WeakRef(c); } S.canvases.add(new WeakRef(this)); log(`canvas:${this.__smCtx}`, this.width * this.height * 4 / MB, `${this.width}x${this.height} ${where()}`); }
    return c;
  };
  for (const k of ['width', 'height']) {
    const d = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, k);
    Object.defineProperty(HTMLCanvasElement.prototype, k, { ...d, set(v) { const b = d.get.call(this); d.set.call(this, v); if (this.__smCtx && k === 'height' && b !== d.get.call(this)) log(`canvas:${this.__smCtx}大きさ`, this.width * this.height * 4 / MB, `${this.width}x${this.height} ${where()}`); } });
  }
  for (const G of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!G) continue; const P = G.prototype, bind = P.bindTexture, ti = P.texImage2D, del = P.deleteTexture;
    P.bindTexture = function (t, x) { if (t === this.TEXTURE_2D) (this.__smB || (this.__smB = {}))[this.getParameter(this.ACTIVE_TEXTURE)] = x; return bind.call(this, t, x); };
    P.texImage2D = function (...a) {
      const r = ti.apply(this, a); let w, h; if (a.length >= 9) { w = a[3]; h = a[4]; } else { const s = a[a.length - 1]; w = s && (s.naturalWidth || s.width); h = s && (s.naturalHeight || s.height); }
      const x = (this.__smB || {})[this.getParameter(this.ACTIVE_TEXTURE)]; const mb = (w || 0) * (h || 0) * 4 / MB; if (x) S.tex.set(x, { mb, gl: new WeakRef(this) }); log('GPUの絵', mb, `${w}x${h} ${where()}`); return r;
    };
    P.deleteTexture = function (x) { S.tex.delete(x); return del.call(this, x); };
  }
  for (const k of ['getImageData', 'createImageData']) { const o = CanvasRenderingContext2D.prototype[k]; CanvasRenderingContext2D.prototype[k] = function (...a) { const r = o.apply(this, a); log(k, r.width * r.height * 4 / MB, where()); return r; }; }
  const tb = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function (...a) { log('toBlob', this.width * this.height * 4 / MB, `${this.width}x${this.height}`); return tb.apply(this, a); };
  const B = window.BaseAudioContext && BaseAudioContext.prototype, seen = new WeakSet();
  const note = (b, k) => { if (b && !seen.has(b)) { seen.add(b); S.audio.add(new WeakRef(b)); log(k, b.length * b.numberOfChannels * 4 / MB, `${Math.round(b.duration * 10) / 10}秒`); } return b; };
  if (B) {
    const dec = B.decodeAudioData; B.decodeAudioData = function (d, ok, ng) { log('音を解く(元)', d.byteLength / MB); const p = dec.call(this, d, ok ? (b) => ok(note(b, '音を解いた')) : undefined, ng); return p && p.then ? p.then((b) => note(b, '音を解いた')) : p; };
    const cb = B.createBuffer; B.createBuffer = function (...a) { return note(cb.apply(this, a), '音の入れ物'); };
  }
  const ab = Response.prototype.arrayBuffer; Response.prototype.arrayBuffer = function () { return ab.call(this).then((b) => { log('読んだ中身', b.byteLength / MB, String(this.url).split('/').pop().slice(0, 50)); return b; }); };
  const onImg = (im) => { if (!im.naturalWidth || im.__smSeen === im.currentSrc) return; im.__smSeen = im.currentSrc; S.imgs.add(new WeakRef(im)); log(im.isConnected ? '絵(画面)' : '絵(裏)', im.naturalWidth * im.naturalHeight * 4 / MB, `${im.naturalWidth}x${im.naturalHeight} ${String(im.currentSrc).slice(0, 5) === 'data:' ? 'data:' : String(im.currentSrc).split('/').pop().split('?')[0].slice(0, 50)}`); };
  document.addEventListener('load', (e) => { if (e.target instanceof HTMLImageElement) onImg(e.target); }, true);
  const OI = window.Image; window.Image = function (...a) { const im = new OI(...a); im.addEventListener('load', () => onImg(im)); return im; }; window.Image.prototype = OI.prototype;
  window.__smLive = () => {
    let c2 = 0, gl = 0, nc = 0, au = 0, ng = 0, est = 0;
    for (const [k, v] of S.tex) { const g = v.gl.deref(); if (!g || g.isContextLost()) S.tex.delete(k); } const urls = new Map();
    for (const r of S.canvases) { const c = r.deref(); if (!c) { S.canvases.delete(r); continue; } const mb = c.width * c.height * 4 / MB; if (mb > 0) nc++; if (c.__smCtx === 'gl') { gl += mb; ng++; est += mb * c.__smMul; } else c2 += mb; }
    for (const r of S.audio) { const b = r.deref(); if (!b) S.audio.delete(r); else au += b.length * b.numberOfChannels * 4 / MB; }
    for (const r of S.imgs) { const im = r.deref(); if (!im) S.imgs.delete(r); else if (im.naturalWidth) urls.set(im.currentSrc, im.naturalWidth * im.naturalHeight * 4 / MB); }
    const R = (x) => Math.round(x * 10) / 10; let held = []; try { held = MEM_HELD.list().filter((x) => x.mb >= 1); } catch (e) {}
    return { at: now(), c2: R(c2), nc, gl: R(gl), ng, est: R(est), tex: R([...S.tex.values()].reduce((a, b) => a + b.mb, 0)), au: R(au), img: R([...urls.values()].reduce((a, b) => a + b, 0)), dom: document.getElementsByTagName('*').length, held };
  };
};
// ブラウザのプロセスごとの使用メモリ(目印の引数で自分が開いた物だけ)
const procs = (tag) => {
  const all = [];
  for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue; try { const st = fs.readFileSync(`/proc/${d}/stat`, 'utf8'); all.push({ pid: +d, ppid: +st.slice(st.lastIndexOf(')') + 2).split(' ')[1], cmd: fs.readFileSync(`/proc/${d}/cmdline`, 'utf8') }); } catch (e) { /* 消えた */ } }
  const kids = new Set(all.filter((p) => p.cmd.includes(tag)).map((p) => p.pid)); let grew = true;
  while (grew) { grew = false; for (const p of all) if (!kids.has(p.pid) && kids.has(p.ppid)) { kids.add(p.pid); grew = true; } }
  return all.filter((p) => kids.has(p.pid)).map((p) => ({ pid: p.pid, kind: /--type=renderer/.test(p.cmd) ? 'renderer' : /--type=gpu-process/.test(p.cmd) ? 'gpu' : 'other' }));
};
// 自分だけの分と共有の分(RssAnon + RssShmem)。ファイルを写した分は数えない
const memOf = (list) => { const o = { renderer: 0, gpu: 0, other: 0 }; for (const p of list) { try { const s = fs.readFileSync(`/proc/${p.pid}/status`, 'utf8'); const g = (k) => Number((s.match(new RegExp(`${k}:\\s+(\\d+)`)) || [, 0])[1]); o[p.kind] += (g('RssAnon') + g('RssShmem')) / 1024; } catch (e) { /* 消えた */ } } return o; };

async function run(target, warm) {
  const tag = `--mh-start-mem=${process.pid}-${Date.now()}`;
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required', tag, '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-angle=vulkan', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 797 }, deviceScaleFactor: DPR, hasTouch: true, isMobile: true, userAgent: UA });
    const sb = createFakeSupabase();
    await context.route('**/*', async (route) => {
      const r = route.request(), u = r.url(), m = u.match(/^https:\/\/sky\.test\/(.*)$/);
      if (m) { const rel = decodeURIComponent(m[1].split('?')[0]), b = readFile(rel); return b ? route.fulfill({ status: 200, body: b, headers: { 'content-type': MIME[path.extname(rel)] || 'application/octet-stream', 'access-control-allow-origin': '*' } }) : route.fulfill({ status: 404, body: '' }); }
      if (/supabase\.co/.test(u)) { if (r.method() === 'POST' && /\/rest\/v1\/(rhythm_play_logs|rhythm_touch_diagnostics)/.test(u)) return route.fulfill({ status: 400, headers: { 'content-type': 'application/json' }, body: '{"code":"23514"}' }); return sb.handle(route); }
      return route.abort();
    });
    await context.addInitScript(() => { window.__mhSupabaseStubbed = true; });
    await context.addInitScript(seed([...new Set([target, ...warm].map((x) => x.song))]));
    await context.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed());
    await context.addInitScript(PROBE);
    const page = await context.newPage(), cdp = await context.newCDPSession(page);
    const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    const clickText = (re) => page.evaluate((p) => { const b = [...document.querySelectorAll('button,summary')].find((x) => new RegExp(p).test(x.textContent)); if (b) b.click(); return !!b; }, re);
    const down = (s) => page.evaluate((q) => { const b = q.aria ? document.querySelector(`button[aria-label="${q.aria}"]`) : [...document.querySelectorAll('button')].find((x) => x.textContent.includes(q.text)); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return !!b; }, s);
    const closeDialogs = async (n) => { for (let i = 0; i < n; i++) { if (!(await clickText('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await page.waitForTimeout(400); } };
    await page.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), null, { timeout: 120000 }).catch(() => {});
    await down({ text: 'TAP TO START' }); await page.waitForTimeout(2000);
    await page.waitForFunction(() => !!document.querySelector('button[aria-label="トップ画面へ進む"]'), null, { timeout: 60000 });
    await down({ aria: 'トップ画面へ進む' }); await page.waitForTimeout(2000); await closeDialogs(12);
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForTimeout(2000); await closeDialogs(6);
    await clickText('ソロライブ'); await page.waitForTimeout(2000); await closeDialogs(3);
    // 曲と難しさを選ぶ(決定は押さない)
    const pick = async ({ song, diff }) => {
      const name = await page.evaluate((id) => (RHYTHM_SONGS.find((s) => s.songId === id) || {}).displayName || id, song);
      const ok = await page.evaluate((nm) => { const rows = [...document.querySelectorAll('[data-rhythm-song-row]')], r = rows.find((x) => (x.querySelector('[data-rhythm-song-row-title]')?.textContent || '').trim().startsWith(nm)); if (r) { r.scrollIntoView({ block: 'center' }); (r.matches('button') ? r : r.querySelector('button') || r).click(); } return !!r; }, name);
      if (!ok) throw new Error(`曲の行が見つからない(${name})`);
      await page.waitForTimeout(1000);
      await page.evaluate((id) => document.querySelector(`[data-rhythm-song-version="${id}"]`)?.click(), song); await page.waitForTimeout(500);
      await page.evaluate((d) => document.querySelector(`[data-rhythm-difficulty="${d}"]`)?.click(), diff);
    };
    const inPlay = () => page.waitForFunction(() => !!document.querySelector('[data-rhythm-play-area]'), null, { timeout: 60000, polling: 50 });
    for (const w of warm) {
      await pick(w); await page.waitForTimeout(1500);
      if (!(await clickText('^(▶\\s*)?決定$'))) throw new Error('慣らしの曲を始められない');
      await inPlay(); await page.waitForTimeout(8000);
      // 数え始めの間はポーズが効かないので、やめるボタンが出るまで押す
      for (let i = 0; i < 20 && !(await page.evaluate(() => { const x = document.querySelector('[data-rhythm-pause-exit]'); if (x) { x.click(); return true; } document.querySelector('[data-rhythm-pause]')?.click(); return false; })); i++) await page.waitForTimeout(600);
      await page.waitForFunction(() => !!document.querySelector('[data-rhythm-song-row]') && !document.querySelector('[data-rhythm-play-area]'), null, { timeout: 12000 }).catch(async () => { throw new Error(`慣らしの曲から曲えらびへ戻れない(${await page.evaluate(() => [...document.querySelectorAll('button')].map((b) => b.textContent.trim().slice(0, 12)).filter(Boolean).slice(0, 14).join('/'))})`); });
      await page.waitForTimeout(1500);
    }
    await pick(target);
    await page.waitForTimeout(500);
    const list = procs(tag), mem = [];
    if (!list.some((p) => p.kind === 'renderer')) throw new Error('ブラウザのプロセスが見つからない');
    const timer = setInterval(() => mem.push({ at: Date.now(), ...memOf(list) }), 50);
    // 合成の層: 0.05秒ごとに合計を控え、いちばん大きかった時の層を部品の名前つきで残す
    const layers = {}, layerRows = []; let layerNow = [], top = { mb: 0 }; const names = new Map();
    const nameOf = (id) => { if (!id || names.has(id)) return; names.set(id, ''); cdp.send('DOM.describeNode', { backendNodeId: id }).then(({ node }) => { const at = node.attributes || [], g = (k) => { const i = at.indexOf(k); return i >= 0 && i % 2 === 0 ? at[i + 1] : ''; }; const data = at.filter((x, i) => i % 2 === 0 && x.startsWith('data-'))[0] || ''; names.set(id, `${node.nodeName.toLowerCase()}${node.pseudoType ? '::' + node.pseudoType : ''}${data ? `[${data}]` : ''}.${g('class').split(' ').slice(0, 2).join('.')}`); }).catch(() => {}); };
    const sumLayers = () => { const d = layerNow.filter((l) => l.drawsContent); return { at: Date.now(), n: d.length, mb: Math.round(d.reduce((s, l) => s + l.width * l.height * DPR * DPR * 4, 0) / 1048576), list: d.map((l) => ({ w: Math.round(l.width), h: Math.round(l.height), id: l.backendNodeId })) }; };
    cdp.on('LayerTree.layerTreeDidChange', (e) => { if (!e.layers) return; layerNow = e.layers; for (const l of layerNow) if (l.drawsContent) nameOf(l.backendNodeId); if (playing) { const x = sumLayers(); if (x.mb > top.mb) top = x; } });
    let playing = false;
    await cdp.send('DOM.enable'); await cdp.send('LayerTree.enable');
    const layerTimer = setInterval(() => { const { at, n, mb } = sumLayers(); layerRows.push({ at, n, mb }); }, 50);
    // ページの中の数は 0.05秒ごとにページ側で控える
    await page.evaluate(() => { window.__smRows = []; window.__smT = setInterval(() => window.__smRows.push(window.__smLive()), 50); });
    await page.waitForTimeout(3000); layers['決定の前'] = sumLayers();
    const pressed = Date.now();
    if (!(await clickText('^(▶\\s*)?決定$'))) throw new Error(`曲を始められなかった(${target.song} ${target.diff})`);
    await inPlay(); const entered = Date.now(); playing = true;
    for (const t of [1, 3, 6, AFTER]) { await page.waitForTimeout(Math.max(0, entered + t * 1000 - Date.now())); layers[`${t}秒後`] = sumLayers(); }
    clearInterval(timer); clearInterval(layerTimer); layers['いちばん大きい時'] = top;
    for (const v of Object.values(layers)) v.list = (v.list || []).sort((x, y) => y.w * y.h - x.w * x.h).map((l) => `${l.w}x${l.h} ${names.get(l.id) || '?'}`);
    const got = await page.evaluate(() => { clearInterval(window.__smT); return { rows: window.__smRows, ev: window.__sm.ev, songMs: window.__mhTestHooks?.rhythmSongMs?.() ?? null, backend: document.querySelector('[data-rhythm-note-backend]')?.dataset.rhythmNoteBackend || '' }; });
    return { ...target, warm: warm.length, pressed, entered, mem, rows: got.rows, layerRows, ev: got.ev.filter((e) => e[0] >= pressed - 3000), layers, songMs: got.songMs, backend: got.backend, errors };
  } finally { await browser.close().catch(() => {}); }
}
const R = Math.round;
function show(r) {
  const T = (at) => (at - r.entered) / 1000, all = r.mem.map((m) => ({ t: T(m.at), ...m, sum: m.renderer + m.gpu + m.other }));
  const before = all.filter((m) => m.at < r.pressed), base = before.reduce((s, m) => s + m.sum, 0) / Math.max(1, before.length);
  const peak = all.reduce((a, b) => (b.sum > a.sum ? b : a)), end = all[all.length - 1];
  console.log(`\n■ ${r.song} ${r.diff}(慣らし ${r.warm}曲・${r.backend}・決定→演奏画面 ${((r.entered - r.pressed) / 1000).toFixed(1)}秒・終わりの曲の時刻 ${r.songMs == null ? '-' : (r.songMs / 1000).toFixed(1)}秒)${r.errors.length ? ` ※エラー ${r.errors[0]}` : ''}`);
  console.log(`  全体: 決定の前 ${R(base)}MB → 山 ${R(peak.sum)}MB(+${R(peak.sum - base)}・${peak.t.toFixed(1)}秒)→ ${AFTER}秒後 ${R(end.sum)}MB / 山の中身 描画 ${R(peak.renderer)}・GPU ${R(peak.gpu)}・他 ${R(peak.other)}`);
  const at = (arr, t) => arr.reduce((a, b) => (Math.abs(T(b.at) - t) < Math.abs(T(a.at) - t) ? b : a));
  console.log('  秒     全体  描画  GPU | 層    canvas  WebGL面(枚・iPhoneの見積もり) GPUの絵  音   絵  部品 | 握っている物');
  for (const t of [T(r.pressed) - .3, -.2, 0, .2, .4, .6, .8, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, AFTER]) {
    if (t > AFTER) continue; const m = at(r.mem, t), x = at(r.rows, t);
    console.log(`  ${t.toFixed(1).padStart(5)} ${String(R(m.renderer + m.gpu + m.other)).padStart(5)} ${String(R(m.renderer)).padStart(5)} ${String(R(m.gpu)).padStart(5)} | ${String(at(r.layerRows, t).mb).padStart(4)} ${String(x.c2).padStart(6)} ${String(x.gl).padStart(6)}(${x.ng}・${R(x.est)}) ${String(x.tex).padStart(6)} ${String(x.au).padStart(5)} ${String(x.img).padStart(6)} ${String(x.dom).padStart(5)} | ${x.held.map((h) => `${h.name}${h.mb}`).join(' ')}`);
  }
  for (const [k, v] of Object.entries(r.layers)) { console.log(`  層 ${k}: ${v.n}枚 ${v.mb}MB${v.at ? `(${T(v.at).toFixed(1)}秒)` : ''}`); if (VERBOSE || k === 'いちばん大きい時') for (const l of v.list.slice(0, 22)) console.log(`      ${l}`); }
  const kinds = {}; for (const e of r.ev) { if (e[0] < r.pressed) continue; const k = kinds[e[1]] || (kinds[e[1]] = { n: 0, mb: 0 }); k.n++; k.mb += e[2]; }
  console.log(`  決定から後に作った物の合計: ${Object.entries(kinds).sort((a, b) => b[1].mb - a[1].mb).map(([k, v]) => `${k} ${R(v.mb)}MB(${v.n})`).join(' / ')}`);
  const evs = r.ev.filter((e) => e[0] >= r.pressed);
  for (const e of VERBOSE ? evs : [...evs].sort((a, b) => b[2] - a[2]).slice(0, 18).sort((a, b) => a[0] - b[0])) console.log(`    ${T(e[0]).toFixed(2).padStart(6)}秒 ${e[1]} ${e[2]}MB ${e[3]}`);
}
(async () => {
  const out = [];
  for (let n = 0; n < RUNS; n++) for (const t of ONLY ? SONGS.slice(0, 1) : SONGS) {
    const others = SONGS.filter((x) => x !== t), warm = Array.from({ length: WARM }, (_, i) => (others.length ? others[i % others.length] : t));
    try { const r = await run(t, warm); show(r); out.push(r); } catch (e) { console.log(`\nNG: ${t.song} ${t.diff}: ${String(e && e.message || e).split('\n')[0]}`); process.exitCode = 1; }
  }
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(out));
})();
