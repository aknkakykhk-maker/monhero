#!/usr/bin/env node
// 古い Android(Chrome 98 まで)に無い roundRect の代わり(monster-hero/index.html のいちばん先の script。編集元は tools/site-source.html)が、本物と同じ形を描くか(2026-12-28)。
//   node tools/boot/round-rect-fallback-check.js [--shots <フォルダ>]
// 見る事: ①ある端末では、関数が元のまま(何もしない) ②無い端末の形で、数字1つ・配列1〜4つ・はみ出す丸み・逆向きの幅が、本物と同じ絵になる
//   ③無い端末の形で、試合の技の絵(ゴースト・キュービ・ユグドラシル)とモンヒロビートのノーツ(ふだんの見た目と月蝕)が、止まらずに本物と同じ絵になる
// 保存は試しのブラウザの中だけ・外への通信は止める。
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '../..'), A = process.argv.slice(2), SHOTS = A.includes('--shots') ? A[A.indexOf('--shots') + 1] : '';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
let ng = 0; const ok = (n, v, more = '') => { if (!v) ng++; console.log(`${v ? 'OK' : 'NG'}: ${n}${more ? ` — ${more}` : ''}`); };
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); return; }
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((o) => srv.listen(0, o)); const br = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const open = async (old) => {
    const pg = await (await br.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage(), errs = []; pg.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
    await pg.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    // 古い端末の形: どの JS よりも先に、本物を消す
    if (old) await pg.addInitScript(() => { for (const C of [CanvasRenderingContext2D, Path2D, OffscreenCanvasRenderingContext2D]) delete C.prototype.roundRect; });
    await pg.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await pg.waitForFunction(() => typeof msxFxLoadMoves === 'function' && typeof msxFxTex === 'function' && typeof rhythmBuildCanvasRenderer === 'function', null, { timeout: 90000 }); return { pg, errs };
  };
  // どちらのブラウザでも同じ絵を描いて、画素を返す
  const draw = (pg) => pg.evaluate(async () => {
    const used = {}, count = (k) => { used[k] = calls; calls = 0; }; let calls = 0; const own = [CanvasRenderingContext2D, Path2D, OffscreenCanvasRenderingContext2D].map((C) => /\[native code\]/.test(String(C.prototype.roundRect)));
    for (const C of [CanvasRenderingContext2D, Path2D]) { const f = C.prototype.roundRect; C.prototype.roundRect = function (...a) { calls++; return f.apply(this, a); }; }
    const out = {}, shot = {}, put = (k, c) => { const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data; let s = ''; for (let i = 0; i < d.length; i += 8192) s += String.fromCharCode(...d.subarray(i, i + 8192)); out[k] = btoa(s); shot[k] = c.toDataURL(); };
    const make = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d', { willReadFrequently: true })); return c; };
    const S = [[10, 10, 80, 50, 12], [10, 10, 80, 50, [12]], [10, 10, 80, 50, [4, 20]], [10, 10, 80, 50, [4, 12, 24]], [10, 10, 80, 50, [2, 8, 16, 24]], [10, 10, 80, 50, 0], [10, 10, 80, 50], [10, 10, 80, 50, 400], [10, 10, 80, 50, [90, 10, 5, 30]], [90, 10, -80, 50, [2, 8, 16, 24]], [10, 60, 80, -50, [2, 8, 16, 24]], [90, 60, -80, -50, [2, 8, 16, 24]]];
    S.forEach((a, i) => { put(`形${i} 塗り`, make(100, 70, (x) => { x.fillStyle = '#e33'; x.beginPath(); x.roundRect(...a); x.fill(); })); put(`形${i} 線(Path2D)`, make(100, 70, (x) => { const p = new Path2D(); p.roundRect(...a); x.lineWidth = 3; x.strokeStyle = '#06c'; x.stroke(p); })); });
    count('形'); const before = new Set(Object.keys(MSX_FX_TEX)), tex = {}; for (const sp of ['Ghost', 'Kyubi', 'Yggdrasil']) { await msxFxLoadMoves(sp); tex[sp] = Object.keys(MSX_FX_TEX).filter((k) => !before.has(k)); tex[sp].forEach((k) => before.add(k)); }
    const bad = []; for (const sp in tex) for (const k of tex[sp]) { const f = String(MSX_FX_TEX[k][2]); if (MSX_FX_TEX[k].src || f.length < 1) continue; try { const c = msxFxTex(k); if (c && c.width) put(`${sp} ${k}`, c); } catch (e) { bad.push(`${k}: ${String(e).slice(0, 80)}`); } }
    count('技');
    // ノーツは、ふだんの見た目と月蝕の2つ。ふだんの地上の板が roundRect を使う
    for (const [name, opt] of [['ふだんのノーツ', {}], ['月蝕のノーツ', { eclipse: true }]]) try { const c = document.createElement('canvas'), r = rhythmBuildCanvasRenderer(), rect = { width: 390, height: 400 }; r.attach(c, opt); const t = { chartNowMs: 1000, visualTime: 1000, travelMs: 800, spawnY: -20, travelPx: 330 };
      const N = ['TAP', 'FLICK', 'HOLD', 'SLIDE'].map((type, i) => ({ type, timeMs: 1100 + i * 120, lane: i + 1, ...(type === 'HOLD' || type === 'SLIDE' ? { endTimeMs: 1900, endLane: i } : {}) }));
      r.begin(rect, { nowMs: 1000, dpr: 1, effect: 'FULL' }); for (const n of N) r.drawNote(n, rhythmNoteCanvasGeometry(n, 310, 2, rect, 20, null, { ...t, ...opt }), { alpha: 1, depthScale: 1, brightness: 1, pressed: false, pop: null }); r.end(); put(name, c); count(name); } catch (e) { bad.push(`${name}: ${String(e).slice(0, 160)}`); }
    return { out, shot, bad, tex: Object.fromEntries(Object.entries(tex).map(([k, v]) => [k, v.length])), own, used };
  });
  try {
    const [a, b] = await Promise.all([open(false), open(true)]), n = await draw(a.pg), o = await draw(b.pg);
    ok('ある端末では、関数が元のまま', n.own.every(Boolean)); ok('無い端末では、代わりが入る', o.own.every((x) => !x));
    ok('描く所で止まらない(ある端末)', !n.bad.length, n.bad.join(' / ')); ok('描く所で止まらない(無い端末)', !o.bad.length, o.bad.join(' / '));
    ok('試合の技の絵を調べた', Object.values(n.tex).every((x) => x > 5), JSON.stringify(n.tex)); ok('調べた絵が、roundRect を通っている', n.used['技'] > 5 && n.used['ふだんのノーツ'] > 0, JSON.stringify(n.used));
    const diff = []; for (const k in n.out) { if (!o.out[k]) { diff.push(`${k}: 絵が無い`); continue; } const p = Buffer.from(n.out[k], 'base64'), q = Buffer.from(o.out[k], 'base64'); let m = 0, c = 0, ink = 0; if (p.length !== q.length) { diff.push(`${k}: 大きさが違う`); continue; } for (let i = 0; i < p.length; i++) { const d = Math.abs(p[i] - q[i]); if (d > 24) c++; if (d > m) m = d; if (i % 4 === 3 && p[i]) ink++; } if (!ink && !/^形5|^形6/.test(k)) diff.push(`${k}: 何も描いていない`); if (c > p.length * 0.002) diff.push(`${k}: ${c}か所が違う(最大 ${m})`); }
    ok(`無い端末の絵が、本物と同じ(${Object.keys(n.out).length}枚)`, !diff.length, diff.slice(0, 8).join(' / ')); ok('画面の誤りなし', !a.errs.length && !b.errs.length, [...a.errs, ...b.errs].slice(0, 3).join(' / '));
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); for (const [t, x] of [['aru', n], ['nai', o]]) for (const k in x.shot) fs.writeFileSync(path.join(SHOTS, `${k.replace(/[ ()]/g, '_')}-${t}.png`), Buffer.from(x.shot[k].split(',')[1], 'base64')); }
  } finally { await br.close(); srv.close(); }
  console.log(ng ? `\nNG ${ng}件` : '\nすべてOK'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.log('NG', e); process.exit(1); });
