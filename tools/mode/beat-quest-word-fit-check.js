#!/usr/bin/env node
// ビートクエストの技の場面で、大きく出る字(「毎ラウンド回復」などの効果の字・ダメージの数字・CRITICAL!)が、出た瞬間も画面の端(左右と下)で切れないか。
//   計算だけを見る(ブラウザは使わない)。見た目は node tools/mode/beat-quest-fx-foe-sheet.js --ally Suezo --arm bell --steps --out <dir>
//   node tools/mode/beat-quest-word-fit-check.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const P = path.join(__dirname, '..', '..', 'monster-hero', 'src', 'parts'), read = (f) => fs.readFileSync(path.join(P, f), 'utf8');
let bad = 0; const ok = (v, t, more = '') => { if (!v) bad++; console.log(`${v ? 'OK' : 'NG'} ${t}${v ? '' : ` — ${more}`}`); };
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`見つからない: ${a}`); return s.slice(i, j); };
const aura = read('39-beat-quest-aura.jsx'), more = read('39-beat-quest-aura-more.jsx'), fx = read('39-beat-quest-fx.jsx'), bout = read('39-beat-quest-bout.jsx');

// ── 効果の字 ── 本物の word / seen を動かし、置いた絵の左右を、カメラで寄った後の画面の位置へ直して見る
const put = [], ctx = { MSX_FX_TEX: {}, BEAT_QUEST_AURA_H: () => 0.5, msxPic: (c, k, x, y, h) => put.push([k, x, y, h]), Object, Math };
ctx.msxCl = (v) => Math.max(0, Math.min(1, v)); ctx.msxLp = (a, b, u) => a + (b - a) * u; ctx.msxPr = (q, a, l) => ctx.msxCl((q - a) / l); ctx.msxO3 = (v) => 1 - (1 - ctx.msxCl(v)) ** 3; ctx.msxBk = (v) => { const u = ctx.msxCl(v) - 1; return 1 + 2.70158 * u ** 3 + 1.70158 * u * u; };
vm.createContext(ctx);
vm.runInContext(`${cut(aura, 'const BEAT_QUEST_AURA_WORDS', '// ---- 技の演出の長さ')}\n${cut(aura, 'const beatQuestAuraKit', '// ---- 効果4つ')}\n${cut(more, 'Object.assign(BEAT_QUEST_AURA_WORDS', '\n});')}\n});\nthis.Z = { W: BEAT_QUEST_AURA_WORDS, word: beatQuestAuraWord, K: beatQuestAuraKit };`, ctx);
const Z = ctx.Z, ids = Object.keys(Z.W); let n = 0; const out = [];
for (const [W, H] of [[320, 568], [390, 844], [568, 320], [844, 390]]) for (const id of ids) { Z.word(id); for (const z of [1, 1.16, 1.3]) for (const [tx, ty] of [[0, 0], [30, -20], [W - W * z - 30, H - H * z]]) for (const x of [0, W * 0.3, W * 0.7, W]) for (const y of [H * 0.6, H * 1.02]) for (let q = 0; q < 900; q += 15) {
  put.length = 0; Z.K.word({}, id, x, y, 44, q, 900, Z.K.seen(W, H, { z, tx, ty }, 8)); if (!put.length) continue; n++;
  const [k, px, py, h] = put[0], t = ctx.MSX_FX_TEX[k], half = h * t[0] / t[1] / 2, l = (px - half) * z + tx, r = (px + half) * z + tx, b = (py + h / 2) * z + ty; if (l < 7.9 || r > W - 7.9 || b > H - 7.9) out.push(`${id} ${W}x${H} 寄り${z} ${q}ms 左${l.toFixed(0)} 右${r.toFixed(0)} 下${b.toFixed(0)}`);
} }
ok(ids.length >= 15 && n > 1000 && !out.length, `効果の字 ${ids.length}種が、出た瞬間から消えるまで画面の中(${n}通り)`, out.slice(0, 4).join(' / '));
ok(/r\.cam = \{ z, tx, ty \}; if \(V9\) V9\.eye = r\.cam;/.test(read('56-monsuc-boutfx-stage.jsx')) && /K\.word\(c, id, [^\n]*K\.seen\(V\.W, V\.H, V\.eye, 8, \(L\.length - 1 - n\) \* 30\)\)/.test(aura), '本物の場面も、その1コマのカメラで見える幅を渡している');

// 字が2つ出る技(笛の「回復」と「復活」)は、低い画面でも上下にずれる
const at = (n, y) => { put.length = 0; Z.K.word({}, n ? 'revive' : 'heal', 160, y + n * 30, 32, 400, 900, Z.K.seen(320, 320, { z: 1.2, tx: 0, ty: -40 }, 8, (1 - n) * 30)); return put[0][2]; };
ok([200, 280, 330].every((y) => at(1, y) - at(0, y) >= 29), '字が2つの時、下の端で止まっても重ならない', [200, 280, 330].map((y) => (at(1, y) - at(0, y)).toFixed(0)).join('・'));

// ── 数字と CRITICAL! ── 上限の計算に、画面と字の四角を渡して見る
const fit = {}; vm.createContext(Object.assign(fit, { Math, parseFloat, getComputedStyle: (e) => ({ transformOrigin: `${e.o}px 0px` }), beatQuestCoachRectOf: (e) => e.rect })); vm.runInContext(`${cut(fx, 'const beatQuestPopFit', '\nconst beatQuestFxStart')}\nthis.F = beatQuestPopFit;`, fit);
const miss = []; let m = 0;
for (const W of [320, 390, 844]) for (const w of [60, 150, 230, W - 40]) for (const left of [8, W * 0.2, W - w - 20]) for (const o of [0, w / 2, w]) for (const z of [1.35, 1.8, 2.1]) {
  if (left < 0 || left + w > W) continue; const v = fit.F({ rect: { left: 0, width: W } }, { textContent: '0', o, offsetWidth: w, rect: { left, width: w, height: 90 } }, z, '608'); m++;
  const ox = left + o, l = ox - o * v, r = ox + (w - o) * v; if (v > z + 1e-9 || v < 1 || (v > 1 && (l < 0 || r > W))) miss.push(`幅${W} 字${w} 左${left} 倍率${v.toFixed(2)}`);
}
ok(m > 50 && !miss.length, `数字と CRITICAL! の弾む大きさが、画面の中で止まる(${m}通り)`, miss.slice(0, 4).join(' / '));
for (const [f, s] of [['39-beat-quest-fx.jsx', fx], ['39-beat-quest-bout.jsx', bout]]) ok((s.match(/beatQuestPopFit\(root, (?:num|lbl), /g) || []).length === 2, `${f} の弾みは、数字も CRITICAL! も上限を通る`);
console.log(bad ? `\nNG ${bad}件` : '\n全部 OK'); process.exit(bad ? 1 : 0);
