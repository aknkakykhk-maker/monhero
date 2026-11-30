#!/usr/bin/env node
// 事件簿の影絵(79-xmas-novel-silhouettes.jsx)を、人 × 姿勢の一覧にして撮る(描き下ろしの形を目で確かめる用)
// 使い方: node tools/novel/xmas-novel-sil-sheet.js <出力.png> [--who atsu,myua] [--pose prone,sit]
//         node tools/novel/xmas-novel-sil-sheet.js <出力.png> --pairs 'atsu:reach:hat:題,shirase:sit::題'  人:姿勢:小物(+区切り):題 を横に並べる(見せる用・暗い地に赤い縁)
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const src = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-silhouettes.jsx'), 'utf8');
const pure = src.slice(0, src.indexOf('const XmasNovelSil ='));
const api = new Function(`${pure}\nreturn { xmasNovelSilBuild, XMAS_NOVEL_SIL_TRAITS, XMAS_NOVEL_SIL_POSES, xmasNovelSilF };`)();
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? String(process.argv[i + 1] || '').split(',').filter(Boolean) : null; };
const OUT = path.resolve(process.argv[2] || 'sil-sheet.png');
const WHO = arg('--who') || Object.keys(api.XMAS_NOVEL_SIL_TRAITS).slice(0, 15);
const POSES = arg('--pose') || Object.keys(api.XMAS_NOVEL_SIL_POSES).concat(['buried']);
const PROPS = arg('--props') || [];
const F = api.xmasNovelSilF;
const svg = (who, pose, props = PROPS, tone = '#111') => {
  const g = api.xmasNovelSilBuild(who, pose, props);
  const body = g.prims.map((q) => (q.c ? `<circle cx="${F(q.c[0])}" cy="${F(q.c[1])}" r="${F(q.r)}" stroke="none"/>`
    : q.l ? `<line x1="${F(q.l[0][0])}" y1="${F(q.l[0][1])}" x2="${F(q.l[1][0])}" y2="${F(q.l[1][1])}" stroke-width="${F(q.w)}" fill="none"/>`
      : `<path d="${q.d}" stroke-width="${q.poly ? 2.2 : 0.8}"/>`)).join('');
  return `<svg viewBox="${g.vb.map(F).join(' ')}" preserveAspectRatio="xMidYMax meet"><g transform="scale(1 ${g.k})" fill="${tone}" stroke="${tone}" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
};
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#cfc8bd;font:12px sans-serif}
table{border-collapse:collapse}td{width:170px;height:150px;border:1px solid #aaa;vertical-align:bottom;text-align:center;padding:2px}
td svg{width:160px;height:120px;display:block;margin:auto}th{font-size:11px;padding:2px}</style>
<table><tr><th></th>${POSES.map((p) => `<th>${p}</th>`).join('')}</tr>
${WHO.map((w) => `<tr><th>${w}</th>${POSES.map((p) => `<td>${svg(w, p)}</td>`).join('')}</tr>`).join('\n')}</table>`;
const PAIRS = arg('--pairs');
const pairHtml = PAIRS ? `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#0b0807;font:15px sans-serif;color:#e2d9c4}
.w{display:flex;flex-wrap:wrap;gap:10px;padding:12px;width:${3 * 330 + 40}px}.c{width:330px;height:250px;border-radius:8px;position:relative;background:radial-gradient(70% 40% at 50% 80%,rgba(120,0,14,.45),transparent 70%),radial-gradient(120% 90% at 50% 30%,#2a2522,#090606);box-shadow:0 0 0 1px rgba(163,22,31,.6)}
.c svg{position:absolute;left:5%;right:5%;bottom:14%;width:90%;height:62%;filter:drop-shadow(0 0 1.5px rgba(230,60,70,.9)) drop-shadow(0 0 14px rgba(150,0,16,.7))}.c b{position:absolute;left:10px;top:8px;font-size:14px}</style>
<div class="w">${PAIRS.map((q) => { const [w, p, pr, t] = q.split(':'); return `<div class="c"><b>${t || `${w} ${p}`}</b>${svg(w, p, (pr || '').split('+').filter(Boolean), '#000')}</div>`; }).join('')}</div>` : '';
(async () => {
  let pw; try { pw = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } catch (e) { pw = require('playwright'); }
  const b = await pw.chromium.launch();
  const pg = await b.newPage({ viewport: PAIRS ? { width: 1060, height: 300 } : { width: 200 + POSES.length * 172, height: 60 + WHO.length * 152 } });
  await pg.setContent(PAIRS ? pairHtml : html);
  await pg.screenshot({ path: OUT, fullPage: true });
  await b.close();
  console.log(`撮った: ${OUT}`);
})();
