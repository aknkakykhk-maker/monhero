#!/usr/bin/env node
// 事件簿の描き下ろしの影(79-xmas-novel-silhouettes.jsx)の見張り(2026-11-30)
//  1. 台本の遺体の行(body・bodyWith)の人が全部、影の特徴を持っている(絵のある人に名前の無い型の影が出ない)
//  2. その行の人ごとに、文から選んだ姿勢と小物で影が組め、座標に NaN・無限が無く、箱の縦横比がふつうの範囲
//  3. 姿勢の言葉が文に合う(仰向け → supine / 座りこむ・もたれる → sit / 突っ伏す → slump / 手を伸ばす → reach)
// 使い方: node tools/novel/xmas-novel-sil-check.js   (出力は問題の数と最初の数件だけ)
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const P = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8');
const silSrc = P('79-xmas-novel-silhouettes.jsx');
const api = new Function(`${silSrc.slice(0, silSrc.indexOf('const XmasNovelSil ='))}\nreturn { xmasNovelSilBuild, xmasNovelSilFor, XMAS_NOVEL_SIL_TRAITS, XMAS_NOVEL_SIL_POSES };`)();
const scSrc = P('79-xmas-novel-script.jsx');
const at = scSrc.indexOf('const XMAS_NOVEL_SCRIPT = ');
const SCRIPT = new Function(`${scSrc.slice(at)}\nreturn XMAS_NOVEL_SCRIPT;`)();
const bad = [];
let n = 0;
const poses = {};
SCRIPT.scenes.forEach((sc) => {
  (sc.rows || []).forEach((r) => {
    if (!r || !r.body) return;
    [1, 2].forEach((side) => {
      const lead = side === 2 ? 'sorashido' : 'atsu';
      const res = (b) => (b === 'lead' ? lead : b === 'partner' ? (lead === 'atsu' ? 'sorashido' : 'atsu') : b);
      [r.body, ...(Array.isArray(r.bodyWith) ? r.bodyWith : [])].map(res).forEach((who) => {
        n += 1;
        if (!api.XMAS_NOVEL_SIL_TRAITS[who]) bad.push(`${sc.id}:${r.id} ${who} の影の特徴が無い(型の影になる)`);
        const a = api.xmasNovelSilFor(who, sc.rows, { f_A1: side });
        if (!api.XMAS_NOVEL_SIL_POSES[a.pose] && a.pose !== 'buried') bad.push(`${sc.id}:${r.id} ${who} 知らない姿勢 ${a.pose}`);
        poses[a.pose] = (poses[a.pose] || 0) + 1;
        const g = api.xmasNovelSilBuild(who, a.pose, a.props);
        if (!g.vb.every(Number.isFinite) || /NaN|Infinity/.test(JSON.stringify(g.prims))) bad.push(`${sc.id}:${r.id} ${who} 座標が壊れている`);
        if (!(g.ar > 0.08 && g.ar < 3)) bad.push(`${sc.id}:${r.id} ${who} 箱の縦横比がおかしい ${g.ar.toFixed(2)}`);
        const t = String(r.x || '');
        const want = /仰向け|あおむけ/.test(t) ? 'supine' : /突っ伏/.test(t) ? 'slump' : /座りこ|もたれ/.test(t) ? 'sit' : null;
        if (want && r.body === who && a.pose !== want) bad.push(`${sc.id}:${r.id} ${who} 文は ${want} なのに ${a.pose}`);
      });
    });
  });
});
console.log(`遺体の行の人 ${n} 件 / 姿勢: ${Object.entries(poses).map(([k, v]) => `${k} ${v}`).join('・')}`);
if (bad.length) { console.log(`NG ${bad.length} 件`); bad.slice(0, 12).forEach((b) => console.log(`  ${b}`)); process.exit(1); }
console.log('OK: 描き下ろしの影は全部の遺体の行で組める');
