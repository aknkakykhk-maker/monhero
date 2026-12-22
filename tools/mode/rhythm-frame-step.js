#!/usr/bin/env node
// モンヒロビートの演奏画面を、時計を止めて1コマずつ進め、「板(WebGL)の絵が1画素も変わっていないか」と「1コマの重さ」を2つの版で突き合わせる。
//
//   node tools/mode/rhythm-frame-step.js --songs almagest:HELL                         手元の版の重さ(描く命令の数・送った量・塗った広さ・作ったごみ)
//   node tools/mode/rhythm-frame-step.js --songs almagest:HELL --base origin/main      前の版と絵を突き合わせ、重さを並べる(絵が違えば終了コード 1)
//   --frames N(既定480=8秒ぶん) --from <ms>(既定はいちばん密な所) --view 縦|横|回 --runs N(重さの回数) --dump <フォルダ>(違ったコマの絵を書く) --alloc 1(ごみの内訳)
//   --set / --ls は rhythm-main-profile.js と同じ
//
// 【なぜ要るか】(2026-12-22)
//   ふつうに流して測ると、コマの数・叩いた数が回ごとに変わり、5%くらいの差は見分けられない。絵の一致も目で見るしかなかった。
//   時計・乱数・曲の時刻を止めて同じ場面を同じ順に進めると、絵はそのまま比べられ、重さは同じ仕事どうしで比べられる。
// 【数字の読み方】
//   JS … コマの合図を呼んでいた時間(毎コマの処理・ボットの入力を含む) / 描き終わり … 描く命令を頼んでから GPU 役が塗り終えるまで(この環境は CPU が真似る。iPhone の数字ではない)
//   広さ … 塗った画素の合計を画面の広さで割った物(三角形の面積の合計。1.0 = 画面1枚ぶん)
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const S = require('./lib/rhythm-play-session'), { denseStart, baseOf } = require('./rhythm-main-profile');
const arg = (n, d = null) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : d; };
const FRAMES = Number(arg('frames', 480)) || 480, RUNS = Number(arg('runs', 1)) || 1, DT = Number(arg('dt', 1000 / 60)), BASE = arg('base', ''), DUMP = arg('dump', '');
const SONGS = String(arg('songs', 'almagest:HELL')).split(',').map(x => { const [song, diff = 'HELL', from] = x.split(':'); return { song, diff, from: Number(from) || Number(arg('from', 0)) || 0 }; });
const json = s => { try { return JSON.parse(s); } catch { return null; } };
const f2 = x => (x || 0).toFixed(2);

// ページの中: 板の WebGL を包んで、命令の数・送った量・塗った広さを数える。
// 広さは、三角形の頂点(1つ目の属性)に uM0・uM1 の行列を掛けて求める(GL2D の描き方だけ。帯・板の別シェーダーは数だけ)
const countGl = () => {
  const cv = document.querySelector('[data-rhythm-note-canvas]'), gl = cv.getContext('webgl'), C = window.__mhGl = { calls: 0, draws: 0, verts: 0, bytes: 0, area: 0, tex: 0, by: {}, byProg: {}, byKind: {} };
  let prog = null, progN = 0, buf = null, mode = 0, m0 = [1, 0, 0], m1 = [0, 1, 0], tex = null, sten = false, atop = false; const ids = new WeakMap(), names = new WeakMap(), sizes = new WeakMap();
  prog = gl.getParameter(gl.CURRENT_PROGRAM); if (prog) ids.set(prog, ++progN); // 包む前から結び付いている物
  let clip = null; // 切り取り(scissor)の四角 [左, 上, 右, 下]
  const clipPoly = (P, b) => { for (const [ax, lim, sign] of [[0, b[0], 1], [0, b[2], -1], [1, b[1], 1], [1, b[3], -1]]) { const out = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], a = (p[ax] - lim) * sign, c = (q[ax] - lim) * sign; if (a >= 0) out.push(p); if ((a >= 0) !== (c >= 0)) { const k = a / (a - c); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } } P = out; if (!P.length) return P; } return P; };
  const polyArea = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; };
  const areaOf = (from, count) => { if (!(buf instanceof Float32Array)) return 0; const box = clip || [0, 0, cv.width, cv.height]; let a = 0; for (let i = from; i < from + count; i += 3) { const p = [0, 1, 2].map(k => { const o = (i + k) * 4, x = buf[o], y = buf[o + 1]; return [x * m0[0] + y * m0[1] + m0[2], x * m1[0] + y * m1[1] + m1[2]]; }); a += polyArea(clipPoly(p, box)); } return a / (cv.width * cv.height); };
  for (const k in gl) {
    let fn; try { fn = gl[k]; } catch (e) { continue; } if (typeof fn !== 'function') continue;
    const o = fn.bind(gl);
    gl[k] = function (...a) {
      C.calls++; C.by[k] = (C.by[k] || 0) + 1;
      if (k === 'useProgram') { prog = a[0]; if (prog && !ids.has(prog)) ids.set(prog, ++progN); }
      if (k === 'bufferData' || k === 'bufferSubData') C.bytes += (a[1] && a[1].byteLength) || (a[2] && a[2].byteLength) || 0;
      if (k === 'bufferData') buf = a[1];
      if (k === 'getUniformLocation') { const r = o(...a); if (r) names.set(r, a[1]); return r; }
      if (k === 'uniform1i' && a[0] && window.__mhModeLoc === a[0]) mode = a[1];
      if (k === 'uniform3f') { const v = [a[1], a[2], a[3]]; if (a[0] === window.__mhM0) m0 = v; else if (a[0] === window.__mhM1) m1 = v; }
      if (k === 'bindTexture') tex = a[1];
      if (k === 'stencilFunc') sten = a[0] !== gl.ALWAYS;
      if (k === 'scissor') clip = [a[0], cv.height - a[1] - a[3], a[0] + a[2], cv.height - a[1]];
      if (k === 'disable' && a[0] === gl.SCISSOR_TEST) clip = null;
      if (k === 'blendFunc') atop = a[0] === gl.DST_ALPHA; if (k === 'blendFuncSeparate') atop = false;
      if (k === 'texImage2D' || k === 'texSubImage2D') { C.tex++; const src = a[a.length - 1]; if (tex && src && src.width) sizes.set(tex, `${src.width}x${src.height}`); }
      if (/^draw/.test(k)) {
        C.draws++; C.verts += k === 'drawArrays' ? a[2] : a[1]; const id = prog ? ids.get(prog) || 0 : 0; C.byProg[id] = (C.byProg[id] || 0) + 1;
        const main = prog === window.__mhMainProg, kind = main ? (mode === 1 ? 'グラデーション' : mode === 2 ? '絵' : '1色') + (atop ? '・空中の面' : '') : `別のシェーダー${id}`, b = C.byKind[kind] || (C.byKind[kind] = { n: 0, area: 0 }); b.n++; if (main && k === 'drawArrays') { const x = areaOf(a[1], a[2]); b.area += x; C.area += x; }
      }
      return o(...a);
    };
  }
};

async function runVersion(o, ver, mode) {
  const from = o.from || denseStart(o.song, o.diff);
  const p = await S.openPlay({ ...o, from, lead: 700, raster: true, step: true, overlay: ver && ver.overlay, root: ver ? ver.root : arg('root'), settings: json(arg('set', '')), storage: json(arg('ls', '')) || {}, css: arg('css', ''), init: WATCH_GL(String(arg('skipgl', '')).split(',').filter(Boolean)) + ';' + arg('init', '') });
  try {
    const { page, cdp } = p;
    await page.evaluate(ms => window.__mhStep.start(ms), from);
    if (mode === 'count' || mode === 'fit') await page.evaluate(countGl);
    if (mode === 'alloc') await cdp.send('HeapProfiler.startSampling', { samplingInterval: 512, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
    const wanted = mode === 'dump' ? o.dump : null;
    const out = await page.evaluate(async ({ N, DT, mode, wanted, from }) => {
      const V = window.__mhStep, cv = document.querySelector('[data-rhythm-note-canvas]'), gl = cv.getContext('webgl'), one = new Uint8Array(4), R = V.real;
      const W = cv.width, H = cv.height, px = mode === 'hash' || mode === 'dump' ? new Uint8Array(W * H * 4) : null, u32 = px ? new Uint32Array(px.buffer) : null;
      const js = [], gpu = [], hash = [], shots = [], per = []; let ink = 0;
      let i = 0;
      V.after = () => {
        if (px) { gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); let h = 2166136261, n = 0; for (let k = 0; k < u32.length; k++) { const v = u32[k]; if (v) { h = Math.imul(h ^ v, 16777619) ^ k; n++; } } hash.push(h >>> 0); ink += n / u32.length;
          if (wanted && wanted.includes(i)) { let s = ''; for (let k = 0; k < px.length; k += 32768) s += String.fromCharCode.apply(null, px.subarray(k, k + 32768)); shots.push([i, btoa(s)]); } }
        else { const t = R.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); gpu.push(R.now() - t); }
      };
      for (; i < N; i++) {
        if (mode === 'fit') window.__mhGl.byKind = {}; js.push(await V.frame(DT));
        if (mode === 'fit') per.push(Object.fromEntries(Object.entries(window.__mhGl.byKind).map(([k, v]) => [k, [v.n, v.area]])));
      }
      V.after = null;
      const run = window.__mhTestHooks.__mhPerfRun(), done = run.notes.filter(n => n._rhythmFinalJudgment);
      // その間に画面にいたノーツを種類ごとに数える(絵の一致を確かめた範囲を示すため)
      const kinds = {}, at = {}, end = from + N * DT;
      for (const n of run.notes) {
        const t = Number(n.timeMs), e = Number(n.endTimeMs) || t; if (e < from - 200 || t > end + 700) continue;
        const slide = rhythmNoteIsSlide(n), k = [rhythmNoteMonsterSlot(n) ? 'モンスター' : '', rhythmNoteIsSky(n) ? '空中の' : slide && rhythmSlideHasSky(n) ? '空中を通る' : '', n._rhythmOriginalType || n.type, n.flickDir ? '(横)' : '', n.endFlick ? '+終点フリック' : '', n.scrollGroup ? '+速さ変化' : ''].join('');
        kinds[k] = (kinds[k] || 0) + 1; if (!rhythmNoteMonsterSlot(n)) at[t] = (at[t] || 0) + 1;
      }
      const same = Object.values(at).filter(v => v > 1).length; if (same) kinds['同時押し'] = same;
      return { kinds, W, H, js, gpu, hash, shots, per, ink: ink / N, gl: window.__mhGl || null, judged: done.length, miss: done.filter(n => n._rhythmFinalJudgment === 'MISS').length, score: run.score, combo: run.combo, active: window.__mhGlErr || 0 };
    }, { N: FRAMES, DT, mode, wanted, from });
    if (mode === 'alloc') out.alloc = (await cdp.send('HeapProfiler.stopSampling')).profile;
    out.errors = p.errors.slice(0, 3); out.from = from; return out;
  } finally { await p.browser.close(); }
}
// GL2D の主シェーダーと uniform の場所を、作られる時に控える(数えるときに使う)。塗りの種類ごとに止める口もここ(--skipgl 1 … グラデーションの塗りをしない)
const WATCH_GL = skip => `(() => {
  const G = WebGLRenderingContext.prototype, gu = G.getUniformLocation, ui = G.uniform1i, da = G.drawArrays, up = G.useProgram, SKIP = ${JSON.stringify(skip)};
  const seen = new WeakMap(); G.getUniformLocation = function (p, n) { const r = gu.call(this, p, n), o = seen.get(p) || {}; seen.set(p, o); o[n] = r; if (n === 'uStops' || n === 'uStop0') { window.__mhMainProg = p; window.__mhModeLoc = o.uMode || o.uKind; window.__mhM0 = o.uM0; window.__mhM1 = o.uM1; } return r; };
  if (SKIP.length) { let prog = null, mode = 0;
    G.useProgram = function (p) { prog = p; return up.call(this, p); };
    G.uniform1i = function (l, v) { if (l && l === window.__mhModeLoc) mode = v; return ui.call(this, l, v); };
    G.drawArrays = function (a, b, c) { if (SKIP.includes(prog === window.__mhMainProg ? String(mode) : 'x')) return; return da.call(this, a, b, c); }; }
})()`;
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const median = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };
const pct = (a, q) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : 0; };

// 画素の絵を PNG に(下から上に並んでいるのを直す)
function png(W, H, b64, file) {
  const px = Buffer.from(b64, 'base64'), raw = Buffer.alloc((W * 4 + 1) * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = ((H - 1 - y) * W + x) * 4, d = y * (W * 4 + 1) + 1 + x * 4, a = px[s + 3]; for (let c = 0; c < 3; c++) raw[d + c] = Math.min(255, px[s + c] + Math.round(18 * (255 - a) / 255)); raw[d + 3] = 255; }
  const crcT = png.t || (png.t = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }));
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t, 'latin1'), d]); let c = 0xFFFFFFFF; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); const l = Buffer.alloc(4), e = Buffer.alloc(4); l.writeUInt32BE(d.length); e.writeUInt32BE((c ^ 0xFFFFFFFF) >>> 0); return Buffer.concat([l, b, e]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
function allocOf(profile, n) {
  const by = {}; let all = 0; const { partOf } = require('./rhythm-main-profile');
  // 中の関数(配列の values など)は、呼んだ関数の名前を付ける
  const nameOf = c => `${c.functionName || '(名前なし)'} ${/game-system/.test(c.url) ? partOf(c.lineNumber) : path.basename(c.url || '').split('?')[0]}:${c.lineNumber + 1}`;
  const walk = (x, up) => { const c = x.callFrame, own = nameOf(c), k = c.url ? own : `${c.functionName || '(名前なし)'} ← ${up}`; by[k] = (by[k] || 0) + x.selfSize; all += x.selfSize; x.children.forEach(y => walk(y, c.url ? own : up)); }; walk(profile.head, '');
  return { perFrame: all / n, top: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, Number(arg('top', 30))).map(([k, v]) => [k, v / n]) };
}

// 描き終わりの時間を「回数と広さ」で説明する(最小二乗)。1回あたり・画面1枚あたりの重さの目安
function fit(r) {
  const kinds = [...new Set(r.per.flatMap(p => Object.keys(p)))], cols = ['いつも', ...kinds.flatMap(k => [k + ' 回数', k + ' 広さ'])];
  const X = r.per.map(p => [1, ...kinds.flatMap(k => p[k] ? [p[k][0], Number.isFinite(p[k][1]) ? p[k][1] : 0] : [0, 0])]), y = r.gpu.map(v => Math.min(v, 80)), n = cols.length;
  const A = Array.from({ length: n }, () => new Array(n + 1).fill(0)); for (let i = 0; i < X.length; i++) for (let a = 0; a < n; a++) { for (let b = 0; b < n; b++) A[a][b] += X[i][a] * X[i][b]; A[a][n] += X[i][a] * y[i]; }
  for (let a = 0; a < n; a++) A[a][a] += 1e-6;
  for (let c = 0; c < n; c++) { let p = c; for (let k = c + 1; k < n; k++) if (Math.abs(A[k][c]) > Math.abs(A[p][c])) p = k; [A[c], A[p]] = [A[p], A[c]]; const d = A[c][c] || 1e-9; for (let k = 0; k < n; k++) if (k !== c) { const m = A[k][c] / d; for (let j = c; j <= n; j++) A[k][j] -= m * A[c][j]; } }
  const w = A.map((row, i) => row[n] / (row[i] || 1e-9)), avg = cols.map((_, j) => mean(X.map(x => x[j])));
  console.log('    描き終わりの内訳の見積もり(1コマあたり ms): ' + cols.map((c, i) => `${c} ${f2(w[i] * avg[i])}(1あたり ${w[i].toFixed(3)})`).join(' / '));
}

async function main() {
  const base = baseOf(BASE), overlay = base.overlay || null; let bad = 0;
  try {
    for (const s of SONGS) for (const view of String(arg('view', '縦')).split(',')) {
      const o = { ...s, view }, tag = `${s.song} ${s.diff} ${view}`;
      if (BASE) {
        const A = await runVersion(o, base, 'hash'), B = await runVersion(o, null, 'hash');
        const diff = A.hash.map((h, i) => h === B.hash[i] ? -1 : i).filter(i => i >= 0);
        const same = A.judged === B.judged && A.score === B.score && A.combo === B.combo && A.miss === B.miss;
        console.log(`${diff.length ? '✗' : '✓'} ${tag}: 絵 ${FRAMES}コマのうち違うコマ ${diff.length}(${A.W}×${A.H}・塗ってある所は画面の${(A.ink * 100).toFixed(1)}%) / 判定 ${A.judged}→${B.judged} 点 ${A.score}→${B.score} コンボ ${A.combo}→${B.combo} ミス ${A.miss}→${B.miss}${same ? '(同じ)' : ' ★違う'}${[...A.errors, ...B.errors].join('|')}`);
        console.log('   この間のノーツ: ' + Object.entries(B.kinds).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join('・'));
        if (diff.length) {
          bad++; const pick = [...new Set([diff[0], diff[Math.floor(diff.length / 2)], diff[diff.length - 1]])];
          const a = await runVersion({ ...o, dump: pick }, base, 'dump'), b = await runVersion({ ...o, dump: pick }, null, 'dump');
          for (let i = 0; i < a.shots.length; i++) {
            const x = Buffer.from(a.shots[i][1], 'base64'), y = Buffer.from(b.shots[i][1], 'base64'); let n = 0, max = 0, sum = 0, over = 0;
            for (let k = 0; k < x.length; k += 4) { let d = 0; for (let c = 0; c < 4; c++) d = Math.max(d, Math.abs(x[k + c] - y[k + c])); if (d) { n++; sum += d; if (d > max) max = d; if (d > 2) over++; } }
            console.log(`   コマ${a.shots[i][0]}: 違う画素 ${n}(${(n / (x.length / 4) * 100).toFixed(3)}%)・いちばん大きい差 ${max}/255・平均 ${(sum / Math.max(1, n)).toFixed(2)}・3以上の差 ${over}画素`);
            if (DUMP) { fs.mkdirSync(DUMP, { recursive: true }); png(a.W, a.H, a.shots[i][1], path.join(DUMP, `${s.song}-${view}-${a.shots[i][0]}-前.png`)); png(b.W, b.H, b.shots[i][1], path.join(DUMP, `${s.song}-${view}-${a.shots[i][0]}-後.png`)); }
          }
        } else if (!same) bad++;
        if (arg('only') === 'pixels') continue;
      }
      const got = { 元: [], 先: [] };
      const WHAT = String(arg('what', 'time,count')).split(','); // どれだけ回すか(片方だけなら半分の時間で済む)
      if (WHAT.includes('time')) for (let i = 0; i < RUNS; i++) for (const w of BASE ? (i % 2 ? ['先', '元'] : ['元', '先']) : ['先']) { const r = await runVersion(o, w === '元' ? base : null, 'time'); got[w].push(r); }
      for (const w of BASE ? ['元', '先'] : ['先']) {
        const T = got[w], js = T.map(r => mean(r.js)), g = T.map(r => mean(r.gpu)), F = FRAMES;
        if (T.length) console.log(`  ${tag} ${BASE ? w : ''}: JS ${f2(median(js))}${T.length > 1 ? `(${f2(Math.min(...js))}〜${f2(Math.max(...js))})` : ''}(95% ${f2(pct(T[0].js, .95))}・最長 ${f2(Math.max(...T[0].js))}) 描き終わり ${f2(median(g))}${T.length > 1 ? `(${f2(Math.min(...g))}〜${f2(Math.max(...g))})` : ''}(95% ${f2(pct(T[0].gpu, .95))}・最長 ${f2(Math.max(...T[0].gpu))}) ms/コマ | 判定 ${T[0].judged} ミス ${T[0].miss} 点 ${T[0].score}`);
        if (WHAT.includes('fit')) { const r = await runVersion(o, w === '元' ? base : null, 'fit'); if (arg('json')) fs.writeFileSync(arg('json') + (BASE ? '.' + w : ''), JSON.stringify({ gpu: r.gpu, js: r.js, per: r.per })); fit(r); }
        if (!WHAT.includes('count')) continue;
        const c = (await runVersion(o, w === '元' ? base : null, 'count')).gl;
        console.log(`  ${tag} ${BASE ? w : ''}: 命令 ${f2(c.calls / F)} うち描く ${f2(c.draws / F)}・点 ${(c.verts / F).toFixed(0)}・送る ${(c.bytes / F / 1024).toFixed(1)}KB・絵を渡す ${f2(c.tex / F)}・広さ ${f2(c.area / F)}枚`);
        console.log('    塗りの種類(1コマの回数・広さ=画面何枚ぶん): ' + Object.entries(c.byKind).sort((x, y) => y[1].area - x[1].area).map(([k, v]) => `${k} ${f2(v.n / F)}回・${(v.area / F).toFixed(3)}枚`).join(' / '));
        if (arg('calls')) console.log('    ' + Object.entries(c.by).sort((x, y) => y[1] - x[1]).slice(0, 24).map(([k, v]) => `${k} ${f2(v / F)}`).join(' / ') + ' | シェーダーごと ' + Object.entries(c.byProg).map(([k, v]) => `${k}: ${f2(v / F)}`).join(' '));
      }
      if (arg('alloc')) for (const w of BASE ? ['元', '先'] : ['先']) { const r = allocOf((await runVersion(o, w === '元' ? base : null, 'alloc')).alloc, FRAMES); console.log(`  ${tag} ${BASE ? w : ''}: 1コマに作るごみ ${(r.perFrame / 1024).toFixed(1)}KB`); for (const [k, v] of r.top) console.log(`     ${v.toFixed(0).padStart(7)}B  ${k}`); }
    }
  } finally { if (overlay) fs.rmSync(overlay.dir, { recursive: true, force: true }); }
  return bad ? 1 : 0;
}
if (require.main === module) main().then(c => process.exit(c), e => { console.error('✗ 進められませんでした —', e && e.stack || e); process.exit(2); });
