#!/usr/bin/env node
// モンヒロビートの演奏中の1コマで、メインスレッドの時間が何に使われているかを出す。前の版と今の版を、同じ条件で交互に測って比べる。
//
//   node tools/mode/rhythm-main-profile.js --songs almagest:HELL                 数字だけ(1回 約45秒)
//   node tools/mode/rhythm-main-profile.js --songs almagest:HELL --mode trace    内訳(JS・見た目の計算・配置・層・受け渡し・GC・待ち)
//   node tools/mode/rhythm-main-profile.js --songs almagest:HELL --mode cpu      関数ごと(自分の時間の上位・種類ごとの合計)
//   --base <ref>      その版と手元を交互に測る(元→先→先→元…)。--base root:<フォルダ> なら、前もって取った配信物の写しを元にする
//   --root <フォルダ> 手元の代わりに、その置き場の版を測る / --runs N(既定1) / --view 縦|横|回 / --raster 1(本当に描く。既定は描く命令を空にする)
//   --from <ms>       測り始め(既定はいちばん密な15秒の頭) / --len <ms>(既定15000) / --json <file> / --top N / --css '<…>' / --init '<js>' / --set '{"stageEffect":"VIVID"}'
//   --ls '{"mh_…":"1"}' 測る前に保存値を入れる(デバッグの切り替えの前後)
//
// 【なぜ要るか】(2026-12-22・社長「もっとちゃんと考えて軽量化と品質の良質をして」)
//   rhythm-perf-gate.js は「1コマの合計が増えたか」だけを見る。どこを直せば減るかは、中身を分けないと分からない。
// 【数字の読み方】
//   ・「仕事」… メインスレッドが仕事に入っていた時間(待ちを含む)。「CPU」… 本当に計算していた時間(/proc の schedstat・トレースの tdur)。差が待ち
//   ・この環境に GPU は無い。--raster 1 では、絵を CPU が1画素ずつ塗るので、その待ちがメインにも出る。iPhone の数字ではない
//   ・測っている間は、ほかの重い処理を同時に走らせない
'use strict';
const fs = require('fs'), path = require('path');
const S = require('./lib/rhythm-play-session');
const arg = (n, d = null) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : d; };
const MODE = arg('mode', 'plain'), RUNS = Number(arg('runs', 1)) || 1, LEN = Number(arg('len', 15000)) || 15000, TOP = Number(arg('top', 24)) || 24;
// --comp gpu … 重ね合わせを GPU の道でする(GPU の中身は CPU が真似る)。既定の software は、WebGL の絵を毎コマ読み戻してから重ねるので、
//   その読み戻しと待ちがメインに出る(実機には無い)。メインの中身を見るときは gpu、前からの数字と並べるときは software
const COMP = arg('comp', 'software');
const GPU_ARGS = arg('gpuargs') ? arg('gpuargs').split(' ') : ['--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-angle=vulkan', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--disable-gpu-driver-bug-workarounds'];
const RASTER = arg('raster', '0') === '1', VIEWS = String(arg('view', '縦')).split(','), BASE = arg('base', ''), OUT = arg('json', '');
const SONGS = String(arg('songs', 'almagest:HELL')).split(',').map(x => { const [song, diff = 'HELL', from] = x.split(':'); return { song, diff, from: Number(from) || 0 }; });
const json = s => { try { return JSON.parse(s); } catch { return null; } };
const sum = a => a.reduce((x, y) => x + y, 0), mean = a => a.length ? sum(a) / a.length : 0;
const median = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };
const pct = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))] : 0; };

// ---- トレースの仕事の名前 → 種類 ----
const KIND = [
  ['GC(ごみ集め)', /GC|Scavenger|Heap::|IncrementalMarking|Evacuate|cppgc/i],
  ['見た目の計算(スタイル)', /^(UpdateLayoutTree|RecalculateStyles|ScheduleStyleRecalculation|Document::(updateStyle|recalcStyle|UpdateStyle)|ParseAuthorStyleSheet|StyleEngine|StyleRecalc|InvalidateLayout)/],
  ['配置(レイアウト)', /^(Layout|LocalFrameView::(performLayout|layout|UpdateLayout)|UpdateLayout|IntersectionObserver)/],
  ['塗りの準備(PrePaint・Paint)', /^(PrePaint|Paint|PaintImage|UpdateLayer|UpdateLayerTree|Decode Image|ImageDecodeTask|LocalFrameView::RunPaint)/],
  ['層の組み立て(Layerize)', /^(Layerize|PaintArtifactCompositor|CompositeLayers|UpdateCompositing)/],
  ['合成への受け渡し(Commit)', /^(Commit|LayerTreeHost::|ProxyMain|SingleThreadProxy|BeginMainThreadFrame|ActivateLayerTree)/],
  ['当たり判定(HitTest)', /^HitTest/],
  ['描く命令の待ち(GPU)', /^(CommandBuffer|GLES2|ImplementationBase|TransferBuffer|DrawingBuffer|WebGL|SharedImage|ClientSharedImage|GpuChannel|gpu::|RasterImplementation|CanvasResource|Canvas2D)/],
  ['JS', /^(FunctionCall|EvaluateScript|FireAnimationFrame|TimerFire|EventDispatch|RunMicrotasks|v8\.|V8\.|XHR|FireIdleCallback|RequestAnimationFrame|TimerInstall|TimerRemove|CancelAnimationFrame|UserTiming|performance|blink\.user_timing)/],
];
const kindOf = name => { for (const [k, re] of KIND) if (re.test(name)) return k; return 'その他(仕事の出し入れなど)'; };

// メインスレッドの入れ子から「自分の時間」を出す(ms)。wall=待ち込み・cpu=本当の計算
function selfTimes(events) {
  const ev = events.filter(e => e.ph === 'X' && e.dur > 0).sort((a, b) => a.ts - b.ts || b.dur - a.dur);
  const by = {}, stack = [];
  const close = s => { const b = by[s.e.name] || (by[s.e.name] = { wall: 0, cpu: 0, n: 0 }); b.wall += Math.max(0, s.e.dur - s.cw) / 1000; b.cpu += Math.max(0, (s.e.tdur || 0) - s.cc) / 1000; b.n++; };
  for (const e of ev) {
    while (stack.length && stack[stack.length - 1].e.ts + stack[stack.length - 1].e.dur <= e.ts) close(stack.pop());
    if (stack.length) { const p = stack[stack.length - 1]; p.cw += e.dur; p.cc += e.tdur || 0; }
    stack.push({ e, cw: 0, cc: 0 });
  }
  while (stack.length) close(stack.pop());
  return by;
}

async function readStream(cdp, handle) { let out = ''; for (;;) { const r = await cdp.send('IO.read', { handle, size: 1 << 20 }); out += r.base64Encoded ? Buffer.from(r.data, 'base64').toString('utf8') : r.data; if (r.eof) break; } await cdp.send('IO.close', { handle }); return out; }
const TRACE_CATS = ['toplevel', 'devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink', 'blink.user_timing', 'blink_gc', 'cc', 'gpu', 'v8', 'disabled-by-default-v8.gc'];

// 関数の持ち主(CPU プロフィール)。本体は1本につながっているので、行番号から部品の名前へ戻す
let chunkLines = null;
const partOf = line => {
  if (!chunkLines) { const dir = path.join(S.ROOT, 'monster-hero/game'), html = fs.readFileSync(path.join(S.ROOT, 'monster-hero/index.html'), 'utf8'), m = html.match(/var GAME_CHUNKS = (\[\[.*?\]\]);/); let at = 0; chunkLines = (m ? JSON.parse(m[1]) : []).map(([f]) => { const from = at; at += fs.readFileSync(path.join(dir, path.basename(f)), 'utf8').split('\n').length - 1; return [from, path.basename(f, '.js')]; }); }
  let name = '本体'; for (const [from, f] of chunkLines) { if (from > line) break; name = f; } return name;
};
const placeOf = cf => /game-system\.compiled/.test(cf.url || '') ? partOf(cf.lineNumber) : path.basename(cf.url || '').split('?')[0].replace(/\.js$/, '');
const ownerOf = (cf, fn) => { const p = placeOf(cf), url = cf.url || '';
  return /react-dom/.test(p) ? 'React(react-dom)' : /^react\./.test(p) ? 'React(react)' : /rhythm-list|rhythm-mode/.test(p) ? '描き手・判定(rhythm-mode)' : /^30-rhythm-play$/.test(p) ? '演奏画面(30-rhythm-play)'
    : /stage-canvas/.test(p) ? '演奏画面(stage-canvas)' : /lane-svg|geometry/.test(p) ? '道の絵(lane-svg)' : /^14-/.test(p) ? '音(14-audio)' : /sky\.test/.test(url) ? `ほかのゲーム部品(${p})` : url ? '測る側(ボットなど)' : fn; };

async function profileOnce({ song, diff, from, view, overlay, root }) {
  await S.waitQuiet();
  const t0 = Date.now();
  const start = from || denseStart(song, diff);
  const p = await S.openPlay({ song, diff, view, raster: RASTER, overlay, root, from: start, css: arg('css', ''), init: arg('init', ''), settings: json(arg('set', '')), storage: json(arg('ls', '')) || {}, args: COMP === 'gpu' ? GPU_ARGS : [], dpr: Number(arg('dpr', 0)) || (COMP === 'gpu' ? .5 : 2) });
  try {
    const { page, cdp } = p;
    await page.evaluate(() => {
      const hook = () => window.__mhTestHooks?.rhythmSongMs?.();
      window.__ft = []; let last = performance.now();
      const loop = t => { const s = hook(); if (s != null) window.__ft.push([Math.round(s), Math.round((t - last) * 100) / 100]); last = t; requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    });
    // --off drawHits,drawSkyCover … 描き手の口をその場で空にする(どれが重いかの切り分け。見た目は壊れる)
    if (arg('off')) await page.evaluate(names => { for (const n of names) { const [o, k] = n.includes('.') ? n.split('.') : ['RHYTHM_CANVAS_RENDERER', n]; const t = (0, eval)(o); if (typeof t[k] !== 'function') throw new Error('描き手に無い口: ' + n); t[k] = () => {}; } }, arg('off').split(','));
    await cdp.send('Performance.enable', { timeDomain: 'timeTicks' });
    const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
    await p.until(a => (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) >= a, start, 120000);
    if (MODE === 'trace') await cdp.send('Tracing.start', { transferMode: 'ReturnAsStream', traceConfig: { recordMode: 'recordUntilFull', traceBufferSizeInKb: 400000, includedCategories: TRACE_CATS } });
    if (MODE === 'cpu') { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
    const m0 = await metrics(), c0 = S.threadCpu(p.pid), s0 = await p.songMs(); let heapMax = m0.JSHeapUsedSize || 0;
    while ((await p.songMs()) < start + LEN) { await page.waitForTimeout(500); if (MODE === 'plain') { const h = (await metrics()).JSHeapUsedSize || 0; if (h > heapMax) heapMax = h; } }
    const m1 = await metrics(), c1 = S.threadCpu(p.pid), s1 = await p.songMs();
    let trace = null, cpu = null;
    if (MODE === 'trace') { const done = new Promise(r => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); const { stream } = await done; trace = JSON.parse(await readStream(cdp, stream)); }
    if (MODE === 'cpu') cpu = (await cdp.send('Profiler.stop')).profile;
    const ft = (await page.evaluate(() => window.__ft)).filter(([s]) => s >= s0 && s <= s1).map(x => x[1]), n = Math.max(1, ft.length);
    const results = await page.evaluate(() => window.__mhTestHooks?.rhythmNoteResults?.() || []);
    const judged = results.filter(r => r.judgment), th = S.threadDiff(c0, c1), d = k => (m1[k] || 0) - (m0[k] || 0);
    const backend = await page.evaluate(() => document.querySelector('[data-rhythm-note-backend]')?.dataset.rhythmNoteBackend || '?');
    if (arg('shot')) await page.screenshot({ path: arg('shot') });
    const out = {
      song, diff, view, from: start, frames: n, backend, sec: (s1 - s0) / 1000, tookSec: Math.round((Date.now() - t0) / 1000),
      avgMs: mean(ft), p95: pct(ft, .95), p99: pct(ft, .99), max: Math.max(0, ...ft), over25: ft.filter(x => x > 25).length, over33: ft.filter(x => x > 33.4).length, over50: ft.filter(x => x > 50).length,
      main: d('TaskDuration') * 1000 / n, script: d('ScriptDuration') * 1000 / n, style: d('RecalcStyleDuration') * 1000 / n, layout: d('LayoutDuration') * 1000 / n,
      styleN: d('RecalcStyleCount') / n, layoutN: d('LayoutCount') / n, threads: Object.fromEntries(Object.entries(th).map(([k, v]) => [k, v / n])),
      heapStart: (m0.JSHeapUsedSize || 0) / 1e6, heapEnd: (m1.JSHeapUsedSize || 0) / 1e6, heapMax: heapMax / 1e6,
      judged: judged.length, miss: judged.filter(r => r.judgment === 'MISS').length, marvelous: judged.filter(r => r.judgment === 'MARVELOUS').length, errors: p.errors.slice(0, 3),
    };
    if (trace) out.trace = readTrace(trace, n);
    if (cpu) out.cpu = readCpu(cpu, n);
    if (trace && arg('raw')) fs.writeFileSync(arg('raw'), JSON.stringify(trace));
    if (cpu && arg('raw')) fs.writeFileSync(arg('raw'), JSON.stringify(cpu));
    return out;
  } finally { await p.browser.close(); }
}

function readTrace(trace, n) {
  const ev = trace.traceEvents || trace, names = {};
  for (const e of ev) if (e.ph === 'M' && e.name === 'thread_name') names[`${e.pid}:${e.tid}`] = e.args.name;
  // 演奏のページのメインスレッド = いちばん多くコマを呼んだ所
  const fire = {}; for (const e of ev) if (e.name === 'FireAnimationFrame') { const k = `${e.pid}:${e.tid}`; fire[k] = (fire[k] || 0) + 1; }
  const main = Object.entries(fire).sort((a, b) => b[1] - a[1])[0]?.[0]; if (!main) return { error: 'メインスレッドが見つからない' };
  const mine = ev.filter(e => `${e.pid}:${e.tid}` === main), by = selfTimes(mine);
  const kinds = {}; for (const [name, v] of Object.entries(by)) { const k = kindOf(name), o = kinds[k] || (kinds[k] = { wall: 0, cpu: 0, n: 0 }); o.wall += v.wall / n; o.cpu += v.cpu / n; o.n += v.n / n; }
  const list = Object.entries(by).map(([name, v]) => ({ name, wall: v.wall / n, cpu: v.cpu / n, n: v.n / n })).sort((a, b) => b.wall - a.wall);
  // 33ms を超えた仕事のかたまり(1つの RunTask)が何でできていたか
  const tasks = mine.filter(e => e.ph === 'X' && /RunTask$/.test(e.name) && e.dur > 16700).map(e => ({ ms: e.dur / 1000, cpu: (e.tdur || 0) / 1000, ts: e.ts, dur: e.dur }));
  const heavy = tasks.map(t => { const inner = selfTimes(mine.filter(e => e.ts >= t.ts && e.ts + (e.dur || 0) <= t.ts + t.dur)); const k = {}; for (const [name, v] of Object.entries(inner)) k[kindOf(name)] = (k[kindOf(name)] || 0) + v.wall; return { ms: +t.ms.toFixed(1), cpu: +t.cpu.toFixed(1), kinds: Object.fromEntries(Object.entries(k).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([x, y]) => [x, +y.toFixed(1)])) }; }).sort((a, b) => b.ms - a.ms);
  return { kinds, list: list.slice(0, 60), heavyTasks: heavy.slice(0, 40), heavyCount: heavy.length };
}

function readCpu(profile, n) {
  const nodes = new Map(profile.nodes.map(x => [x.id, x])), self = new Map();
  const dt = profile.timeDeltas, samples = profile.samples;
  for (let i = 0; i < samples.length; i++) self.set(samples[i], (self.get(samples[i]) || 0) + (dt[i + 1] || dt[i] || 0) / 1000);
  const parent = new Map(); for (const x of profile.nodes) for (const c of x.children || []) parent.set(c, x.id);
  const fn = {}, own = {}, incl = {};
  for (const [id, ms] of self) {
    const x = nodes.get(id), cf = x.callFrame, name = cf.functionName || '(名前なし)', key = `${name} ${placeOf(cf)}:${cf.lineNumber + 1}`;
    // 絵を描く命令・DOM の読み書きのような「中の関数」は、呼んだ JS の持ち主とは別に数える
    const native = !cf.url && !/^\(/.test(name);
    const f = fn[key] || (fn[key] = { ms: 0, native }); f.ms += ms / n;
    const o = native ? `中の関数: ${nativeKind(name)}` : ownerOf(cf, name); own[o] = (own[o] || 0) + ms / n;
    const seen = new Set(); let k = id; while (k !== undefined) { const c = nodes.get(k).callFrame, kk = `${c.functionName || '(名前なし)'} ${placeOf(c)}:${c.lineNumber + 1}`; if (!seen.has(kk)) { seen.add(kk); incl[kk] = (incl[kk] || 0) + ms / n; } k = parent.get(k); }
  }
  const sorted = o => Object.entries(o).sort((a, b) => (b[1].ms ?? b[1]) - (a[1].ms ?? a[1]));
  return { own: Object.fromEntries(sorted(own)), self: sorted(fn).slice(0, 80).map(([k, v]) => [k, +v.ms.toFixed(4)]), incl: sorted(incl).slice(0, 120).map(([k, v]) => [k, +v.toFixed(4)]) };
}
const GL = /^(draw(Arrays|Elements)|buffer(Data|SubData)|bind|uniform|vertexAttrib|enable|disable|blend|stencil|color(Mask)|clear|viewport|scissor|useProgram|tex|activeTexture|createBuffer|createTexture|framebuffer|flush|finish|readPixels|getError|pixelStore|generateMipmap|isContextLost)/;
const nativeKind = name => GL.test(name) ? '描く命令(WebGL)' : /drawImage|fill|stroke|beginPath|lineTo|moveTo|arc|closePath|setTransform|save|restore|clip|gradient|measureText/i.test(name) ? '描く命令(2D)' : /getBoundingClientRect|getComputedStyle|offset|client(Width|Height)|getAnimations/.test(name) ? '位置・見た目を読む' : /setAttribute|removeAttribute|setProperty|textContent|appendChild|insertBefore|removeChild|classList|dataset|style|querySelector|closest|animate/i.test(name) ? 'DOM を読み書き' : /currentTime|getOutputTimestamp|createBufferSource|start|connect|gain|AudioParam/i.test(name) ? '音' : 'ほか';

// いちばん密な15秒の始まり(ms)。編集元の全曲版から数える
let chartCtx = null;
function denseStart(song, diff) {
  const vm = require('vm');
  if (!chartCtx) { chartCtx = vm.createContext({}); new vm.Script(fs.readFileSync(path.join(S.ROOT, 'monster-hero/data/rhythm-mode.js'), 'utf8')).runInContext(chartCtx); }
  const at = vm.runInContext(`(()=>{const s=RHYTHM_SONGS.find(x=>x.songId===${JSON.stringify(song)});const c=${JSON.stringify(diff)}==='HELL'?RHYTHM_HELL_CHARTS[${JSON.stringify(song)}]:s&&s.difficulties[${JSON.stringify(diff)}];if(!c)return -1;const t=c.notes.map(n=>n.timeMs).sort((a,b)=>a-b);let best=0,at=0,j=0;for(let i=0;i<t.length;i++){while(t[i]-t[j]>${LEN})j++;if(i-j+1>best){best=i-j+1;at=t[j];}}return at;})()`, chartCtx);
  if (at < 0) throw new Error(`譜面が見つからない(${song} ${diff})`);
  return Math.max(3000, Math.round(at));
}

const f2 = x => (x || 0).toFixed(2);
const line = r => `仕事 ${f2(r.main)} (CPU ${f2(r.threads.main)}) JS ${f2(r.script)} 型 ${f2(r.style)}/${f2(r.styleN)}回 配置 ${f2(r.layout)}/${f2(r.layoutN)}回 | 合成 ${f2(r.threads.compositor)} 塗り ${f2(r.threads.raster)} GPU役 ${f2((r.threads.gpuMain || 0) + (r.threads.viz || 0) + (r.threads.gpuOther || 0))} ms/コマ | 間隔 ${f2(r.avgMs)} 95% ${r.p95.toFixed(1)} 25超${r.over25} 33超${r.over33} 50超${r.over50} (${r.frames}コマ) | JSのメモリ ${r.heapStart.toFixed(0)}→${r.heapEnd.toFixed(0)}MB(山${r.heapMax.toFixed(0)}) | 判定 ${r.judged} ミス${r.miss} ${r.tookSec}秒${r.errors.length ? ' エラー ' + r.errors.join('|') : ''}`;

function show(r, tag) {
  console.log(`${tag} ${line(r)}`);
  if (r.trace && r.trace.kinds) {
    console.log('  内訳(1コマあたり・自分の時間): 種類 / 仕事 ms / CPU ms / 回数');
    for (const [k, v] of Object.entries(r.trace.kinds).sort((a, b) => b[1].wall - a[1].wall)) console.log(`   ${v.wall.toFixed(3).padStart(8)} ${v.cpu.toFixed(3).padStart(8)} ${v.n.toFixed(2).padStart(8)}  ${k}`);
    console.log('  仕事の名前の上位:'); for (const x of r.trace.list.slice(0, TOP)) console.log(`   ${x.wall.toFixed(3).padStart(8)} ${x.cpu.toFixed(3).padStart(8)} ${x.n.toFixed(2).padStart(8)}  ${x.name}  [${kindOf(x.name)}]`);
    console.log(`  16.7ms を超えた仕事のかたまり ${r.trace.heavyCount}個: ${r.trace.heavyTasks.slice(0, 8).map(t => `${t.ms}(CPU${t.cpu}) ${Object.entries(t.kinds).map(([k, v]) => k.split('(')[0] + v).join('・')}`).join(' / ')}`);
  }
  if (r.cpu) {
    console.log('  持ち主ごと(1コマあたり ms・自分の時間):'); for (const [k, v] of Object.entries(r.cpu.own)) if (v >= .005) console.log(`   ${v.toFixed(3).padStart(8)}  ${k}`);
    console.log('  関数の上位(自分の時間):'); for (const [k, v] of r.cpu.self.slice(0, TOP)) console.log(`   ${v.toFixed(3).padStart(8)}  ${k}`);
    console.log('  関数の上位(中で呼んだ物も含む):'); for (const [k, v] of r.cpu.incl.slice(0, TOP)) console.log(`   ${v.toFixed(3).padStart(8)}  ${k}`);
  }
}

// 比べる元: git の版(rhythm-perf-gate と同じ差し替え)か、写しの置き場(root:<フォルダ>)
const baseOf = base => !base ? {} : base.startsWith('root:') ? { root: path.resolve(base.slice(5)) } : { overlay: require('./rhythm-perf-gate').overlayFor(base) };

async function main() {
  const { overlay, root: baseRoot } = baseOf(BASE), all = [];
  try {
    for (const s of SONGS) for (const view of VIEWS) {
      const got = { 元: [], 先: [] };
      for (let i = 0; i < RUNS; i++) for (const which of BASE ? (i % 2 ? ['先', '元'] : ['元', '先']) : ['先']) {
        const r = await profileOnce({ ...s, view, overlay: which === '元' ? overlay : null, root: which === '元' ? baseRoot : arg('root') });
        got[which].push(r); all.push({ ...r, which }); show(r, `${s.song} ${s.diff} ${view} ${BASE ? which : ''}#${got[which].length}`);
        if (OUT) fs.writeFileSync(OUT, JSON.stringify(all));
      }
      const row = a => ({ main: median(a.map(r => r.main)), cpu: median(a.map(r => r.threads.main)), script: median(a.map(r => r.script)), look: median(a.map(r => r.style + r.layout)), gpu: median(a.map(r => (r.threads.gpuMain || 0) + (r.threads.viz || 0) + (r.threads.gpuOther || 0))), over33: median(a.map(r => r.over33)), heap: median(a.map(r => r.heapMax)) });
      const width = (a, f) => a.length > 1 ? `${f2(Math.min(...a.map(f)))}〜${f2(Math.max(...a.map(f)))}` : '';
      const h = row(got.先); if (!BASE) { if (RUNS > 1) console.log(`= ${s.song} ${s.diff} ${view}: 仕事 ${f2(h.main)}(${width(got.先, r => r.main)}) CPU ${f2(h.cpu)}(${width(got.先, r => r.threads.main)}) JS ${f2(h.script)} 見た目 ${f2(h.look)} 33超 ${h.over33}`); continue; }
      const b = row(got.元), pc = (x, y) => `${f2(x)} → ${f2(y)}(${y >= x ? '+' : ''}${((y / x - 1) * 100).toFixed(1)}%)`;
      console.log(`= ${s.song} ${s.diff} ${view}: 仕事 ${pc(b.main, h.main)} / CPU ${pc(b.cpu, h.cpu)} / JS ${pc(b.script, h.script)} / 見た目 ${pc(b.look, h.look)} / GPU役 ${pc(b.gpu, h.gpu)} / 33超 ${b.over33} → ${h.over33} / メモリの山 ${b.heap.toFixed(0)} → ${h.heap.toFixed(0)}MB | 幅 元 ${width(got.元, r => r.threads.main)} 先 ${width(got.先, r => r.threads.main)}`);
    }
  } finally { if (overlay) fs.rmSync(overlay.dir, { recursive: true, force: true }); }
  return 0;
}
module.exports = { baseOf, profileOnce, selfTimes, kindOf, readTrace, readCpu, denseStart, partOf };
if (require.main === module) main().then(c => process.exit(c), e => { console.error('✗ 測れませんでした —', e && e.stack || e); process.exit(2); });
