#!/usr/bin/env node
// 叩いた時の光の描き分け・サビ・曲の終わりの光(30-rhythm-hit-light.jsx・30-rhythm-scene-light.jsx)を、描かずに確かめる。
//
//   node tools/mode/rhythm-hit-light-check.js
//
// 見る物:
//   1. 2案 × 種類(タップ・長押しの終わり・フリック3向き・空中・モンスター・MISS)× 判定7段 × 時刻で、筆に渡る数が全部まともか(NaN・無限大・大きすぎる形が無い)
//   2. 種類どうしで形が同じになっていないか / 判定が良いほど光が多いか(MISS と BAD は別の形)
//   3. 光はかならず消える(決めた長さのあと、1つも描かない)
//   4. 本物の筆(GL の命令だけ受け流す)で、1コマに渡す点の数が入れ物(MAX)に収まるか・数でない値が混ざらないか(同時に10個叩いた時も)
//   5. サビ: 表の区間で入って出る / 終わり: どの段も決めた長さで消える
//   6. 印が無い・壊れているときは、切('')になる
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const P = path.join(__dirname, '../../monster-hero/src/parts');
const store = {}, ctx = { console, Math, Object, Array, Number, String, Float32Array, Uint32Array, Uint8Array, ArrayBuffer, isFinite, parseInt, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
  rhythmNoteIsNodeBand: () => false, rhythmNoteIsSlide: n => n.type === 'SLIDE', rhythmNoteHasBody: n => n.type !== 'TAP', rhythmCelebrateTierOf: a => (!a ? null : a.allMarvelous ? 'am' : a.allExcellent ? 'ae' : a.fullCombo ? 'fc' : null),
  RHYTHM_SONG_CLIMAX: { test: [[10000, 20000, 1], [40000, 50000, .7]] }, rhythmSongBeatGrid: () => ({ beatMs: 400, zeroMs: 0, bar: 4 }), rhythmBeatZeroAt: () => 0 };
vm.createContext(ctx);
vm.runInContext('"use strict";\n' + ['30-rhythm-hit-light.jsx', '30-rhythm-scene-light.jsx'].map(f => fs.readFileSync(path.join(P, f), 'utf8')).join('\n')
  + '\nthis.X={rhythmCreateHitLightGl,rhythmCreateHitLight,rhythmCreateSceneLight,rhythmCreateFinaleLight,rhythmSceneLightState,rhythmHitLightPreference,rhythmSceneLightPreference,RHYTHM_FINALE_MS,rhythmFinaleTierOf,RHYTHM_HIT_LIGHT_ATLAS,RHYTHM_FINALE_TITLES};', ctx);
const X = ctx.X, MAX = Number((fs.readFileSync(path.join(P, '30-rhythm-hit-light.jsx'), 'utf8').match(/const MAX=(\d+)/) || [])[1]); let bad = 0; const ng = m => { bad++; console.log('✗ ' + m); }, ok = m => console.log('✓ ' + m);

// 本物の筆を、GL の命令を受け流す相手につないだ物。渡った点の数・数でない値・入りきらなかった形を見る
const realPen = where => {
  const r = { most: 0, where };
  const gl = new Proxy({}, { get: (o, k) => (k === 'getShaderParameter' || k === 'getProgramParameter' ? () => true : k === 'bufferData' ? (target, v) => { const f = new Float32Array(v.buffer, v.byteOffset, v.byteLength / 4); for (let i = 0; i < f.length; i += 7) for (let j = 0; j < 5; j++) if (!Number.isFinite(f[i + j]) || Math.abs(f[i + j]) > 9000) { if (!r.bad) ng(`${r.where}: 筆が渡した点に、おかしい値がある(${f[i + j]})`); r.bad = true; } }
    : k === 'drawArrays' ? (mode, first, n) => { r.most = Math.max(r.most, n); } : /^[A-Z][A-Z_0-9]+$/.test(String(k)) ? 1 : () => ({})) });
  r.pen = X.rhythmCreateHitLightGl(gl, { lost: () => false, texture: () => ({ tex: 1 }), flush() {}, stencil() {}, view: () => [780, 1688], claim() {}, restore() {} }); r.pen.scale = 2;
  r.end = () => { const s = r.pen.stats(); if (s.dropped) ng(`${r.where}: 入りきらずに描かなかった形が ${s.dropped} 個(最大 ${r.most} 点・入れ物 ${MAX} 点)`); return r.most; };
  return r;
};
// 描かない筆: 形を数えるだけ
const makePen = () => {
  const p = { quads: 0, sum: 0, sig: {}, now: {}, where: '' }; // sig … 形ごとに、1コマに同時に使った数の最大
  const num = (...a) => { for (const v of a) if (!Number.isFinite(v)) { ng(`${p.where}: 数でない値が筆に渡った`); return false; } return true; };
  const add = (n, x, y, size, g, kind) => { if (!num(x, y, size, g)) return; if (g > 0.004) { p.quads += n; p.sum += n * Math.min(1, g) * Math.max(1, size); p.now[kind] = (p.now[kind] || 0) + 1; p.sig[kind] = Math.max(p.sig[kind] || 0, p.now[kind]); } if (Math.abs(x) > 4000 || Math.abs(y) > 4000 || size > 4000) ng(`${p.where}: 形が大きすぎる(${x.toFixed(0)}, ${y.toFixed(0)}, ${size.toFixed(0)})`); };
  const name = c => { const at = X.RHYTHM_HIT_LIGHT_ATLAS.strips.indexOf(c); return at >= 0 ? '帯' + at : Object.keys(X.RHYTHM_HIT_LIGHT_ATLAS.cells).find(k => X.RHYTHM_HIT_LIGHT_ATLAS.cells[k] === c) || '?'; };
  p.pen = { ink(c) { if (!Array.isArray(c) || !num(c[0], c[1])) ng(`${p.where}: 色が無い`); }, quad(...a) { if (num(...a)) p.quads++; }, flush() {},
    sprite(c, x, y, w, h, rot, g) { if (!c) return ng(`${p.where}: 絵が無い`); if (num(rot)) add(1, x, y, Math.max(w, h), g, name(c)); },
    beam(s, x0, y0, h0, x1, y1, h1, g0, g1) { if (num(h0, h1, x1, y1, g0, g1)) add(1, x0, y0, Math.hypot(x1 - x0, y1 - y0), Math.max(g0, g1), '線' + name(s)); },
    ring(s, cx, cy, rx, ry, hx, hy, g, back) { if (num(ry, hx, hy, back === undefined ? 1 : back)) add(Math.max(14, Math.min(64, Math.ceil(Math.PI * Math.sqrt(Math.max(0, rx) * 1.8)))), cx, cy, rx, g, '輪' + name(s)); },
    wheel(s, cx, cy, rx, ry, hx, hy, g, back, inks) { if (num(ry, hx, hy, back) && inks.length >= 6) add(30, cx, cy, rx, g, '虹の輪' + name(s)); },
    disc(s, cx, cy, rx, ry, g) { if (num(ry)) add(1, cx, cy, rx, g, '丸' + name(s)); },
    arc(s, cx, cy, rx, ry, hx, hy, a0, a1, segs, g, o) { if (num(ry, hx, hy, a0, a1, segs)) add(segs, cx, cy, rx, g, '弧' + name(s)); },
    curve(s, x0, y0, cx, cy, x1, y1, hw, from, to, segs, g) { if (num(cx, cy, x1, y1, hw, from, to)) add(to > from ? segs : 0, x0, y0, Math.hypot(x1 - x0, y1 - y0), g, '曲線' + name(s)); },
    ribbon(s, pts, n, wide, g0, g1) { add(n - 1, pts[0], pts[1], pts[2], Math.max(g0, g1), '帯'); } };
  return p;
};
const KINDS = { タップ: {}, 長押しの終わり: { finish: true, tone: 'HOLD' }, 'フリック上': { flick: 'up' }, 'フリック左': { flick: 'left' }, 'フリック右': { flick: 'right' }, 空中: { sky: true, skyHeight: 1 }, モンスター: { big: true } };
const JUDGE = [['MARVELOUS', true], ['MARVELOUS', false], ['EXCELLENT', false], ['GREAT', false], ['GOOD', false], ['BAD', false], ['MISS', false]];
for (const id of ['a', 'b']) {
  const shape = {}, light = {};
  for (const [size, W, H] of [['縦', 390, 844], ['横', 844, 390], ['小さい縦', 320, 568]]) for (const [kind, o] of Object.entries(KINDS)) for (const [j, precise] of JUDGE) {
    const p = makePen(), L = X.rhythmCreateHitLight(id, p.pen); p.where = `案${id} ${size} ${kind} ${j}${precise ? '(ぴったり)' : ''}`;
    L.size(W, H, H * .8, H * .16, W * .81 / 6, { amount: 1, still: false });
    L.push({ center: .4, width: .16, judgment: o.big ? '' : j, precise, sky: false, ...o, at: 1000 }, 0, false);
    let last = 0; for (let t = 0; t <= 1400; t += 16.67) { const before = p.quads; p.now = {}; L.draw(t); if (p.quads > before) last = t; }
    { const r = realPen(p.where), M = X.rhythmCreateHitLight(id, r.pen); M.size(W, H, H * .8, H * .16, W * .81 / 6, { amount: 1, still: false }); M.push({ center: .4, width: .16, judgment: o.big ? '' : j, precise, sky: false, ...o, at: 1000 }, 0, false); for (let t = 0; t <= 1400; t += 16.67) { M.draw(t); r.pen.flush(); } r.end(); }
    if (size === '縦') { light[kind + '|' + j + precise] = p.sum; if (j === 'MARVELOUS' && !precise) shape[kind] = Object.entries(p.sig).sort().map(([k, n]) => k + '×' + n).join(' '); }
    if (!p.quads) ng(`${p.where}: 何も描かれない`); if (last > 1200) ng(`${p.where}: 1.2秒たっても消えない`);
  }
  const names = Object.keys(shape).filter(k => !/左|右/.test(k)), same = names.filter((k, i) => names.findIndex(q => shape[q] === shape[k]) !== i);
  same.length ? ng(`案${id}: 形の組が同じ種類がある: ${same.join('・')}`) : ok(`案${id}: 種類ごとに、使う形の組が違う(${names.length}種類)`);
  for (const kind of ['タップ', '長押しの終わり', 'フリック上', '空中']) { const v = JUDGE.slice(0, 5).map(([j, p]) => light[kind + '|' + j + p]), down = v.every((x, i) => !i || x < v[i - 1]); if (!down) ng(`案${id} ${kind}: 判定が良いほど光が多い順になっていない(${v.map(x => x.toFixed(0)).join(' > ')})`); }
  { // 混んだ所: 同時に10個 + 長押し4本(帯つき)+ 同時押しのつなぎ + モンスター
    const r = realPen(`案${id} 混んだ所`), L = X.rhythmCreateHitLight(id, r.pen); L.size(390, 844, 673, 135, 52, { amount: 1.3, still: false });
    for (let i = 0; i < 10; i++) L.push({ center: .1 + .08 * i, width: .16, judgment: 'MARVELOUS', precise: true, flick: i % 3 === 0 ? 'up' : '', finish: i % 3 === 1, at: Math.floor(i / 2) * 50 }, i * 12, false);
    L.push({ center: .5, width: .16, judgment: '', big: true, at: 9e5 }, 130, false);
    const notes = [{}, {}, {}, {}], pts = new Float32Array(64 * 3); for (let i = 0; i < 64; i++) { pts[i * 3] = 60 + i; pts[i * 3 + 1] = 673 - i * 9; pts[i * 3 + 2] = 52 - i * .5; }
    for (let t = 0; t < 900; t += 16.67) { L.draw(t); notes.forEach((n, i) => { L.trace(pts, 64, 'HOLD', 1, t); L.hold(n, 60 + i * 80, 673, 52, 'HOLD', 1, t); }); r.pen.flush(); }
    const most = r.end(); if (most <= MAX) ok(`案${id}: 混んだ所でも1コマに渡す点は最大 ${most}(入れ物は ${MAX})`);
  }
  { // サビ
    const p = makePen(), L = X.rhythmCreateSceneLight(id, p.pen), at = X.rhythmSceneLightState(), size = { W: 390, H: 844, line: 673, k: 1, edges: [150, 0, -5, 844, 240, 0, 395, 844] }; p.where = `案${id} サビ`; const seen = {};
    for (let t = 7000; t < 22000; t += 16.67) { const s = at('test', t), b = p.quads; L.draw(s, t, size, false); const key = s.phase || (s.level > 0 ? '出る' : 'ふつう'); seen[key] = Math.max(seen[key] || 0, p.quads - b); }
    if (seen['ふつう'] || !seen.high || !seen.pre || !seen['出る']) ng(`案${id}: サビの出入りがおかしい ${JSON.stringify(seen)}`); else ok(`案${id}: サビの直前・サビ・出る所で光り、ふつうの所では何も描かない(サビの1コマの四角 最大 ${seen.high} 個)`);
    const r = realPen(p.where), M = X.rhythmCreateSceneLight(id, r.pen); for (let t = 7000; t < 22000; t += 16.67) { M.draw(at('test', t), t, size, false); r.pen.flush(); } r.end();
  }
  for (const tier of Object.keys(X.RHYTHM_FINALE_MS)) for (const [W, H] of [[390, 844], [844, 390], [320, 568]]) { const p = makePen(), L = X.rhythmCreateFinaleLight(id, p.pen); p.where = `案${id} 終わり ${tier} ${W}×${H}`; let most = 0; for (let t = 0; t <= X.RHYTHM_FINALE_MS[tier]; t += 16.67) { p.quads = 0; L.draw(tier, t, { W, H, line: H * .8, k: 1, edges: [W * .4, 0, -5, H, W * .6, 0, W + 5, H] }, false); most = Math.max(most, p.quads); } if (most < 5) ng(`${p.where}: ほとんど何も描かれない(四角 ${most} 個)`); const r = realPen(p.where), M = X.rhythmCreateFinaleLight(id, r.pen); for (let t = 0; t <= X.RHYTHM_FINALE_MS[tier]; t += 16.67) { M.draw(tier, t, { W, H, line: H * .8, k: 1, edges: [W * .4, 0, -5, H, W * .6, 0, W + 5, H] }, false); r.pen.flush(); } r.end(); }
}
// 印と段
for (const v of [undefined, '', 'c', '{}', 'null']) { if (v === undefined) delete store.mh_rhythm_hit_light_proto_v1; else store.mh_rhythm_hit_light_proto_v1 = store.mh_rhythm_scene_light_proto_v1 = v; if (X.rhythmHitLightPreference() !== '' || X.rhythmSceneLightPreference() !== '') ng(`印が ${v} のとき、切にならない`); }
store.mh_rhythm_hit_light_proto_v1 = 'b'; if (X.rhythmHitLightPreference() !== 'b') ng('印 b が読めない');
const tiers = [[null, 'clear'], [{ cleared: true }, 'clear'], [{ cleared: false, fullCombo: false }, 'fail'], [{ cleared: true, fullCombo: true }, 'fc'], [{ cleared: true, fullCombo: true, allExcellent: true, allMarvelous: true }, 'am']];
for (const [r, want] of tiers) if (X.rhythmFinaleTierOf(r) !== want) ng(`終わりの段: ${JSON.stringify(r)} が ${X.rhythmFinaleTierOf(r)}(正しくは ${want})`);
if (!bad) ok('印の読み取り・終わりの段・消えること・値の正しさ');
console.log(bad ? `NG ${bad}件` : 'OK 光の部品'); process.exit(bad ? 1 : 0);
