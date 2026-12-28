#!/usr/bin/env node
// 技の舞台の立ち位置と背景の重なり(窓口 2026-12-28)を、計算だけで見張る。ブラウザは使わない。
//   node tools/mode/beat-quest-bout-ground-check.js
//   見る事: ①敵の全体攻撃で、奥の2体の足もとが地面の高さにある(前は画面の35%まで上げて、宙に浮いて見えた)・3体とも画面の中・敵の体に大きく重ならない
//   ②背景の絵が、どの大きさでも舞台の外まで足りている ③背の高い物(かかし・風車・塔など)のまん中が、立っている2体の頭の後ろに来ない
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.resolve(__dirname, '..', '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let ng = 0; const ok = (n, v, more = '') => { if (!v) ng++; console.log(`${v ? 'OK' : 'NG'} ${n}${more ? ` (${more})` : ''}`); };
const src = read('monster-hero/src/parts/39-beat-quest-bout.jsx'), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw Error(`見つからない: ${a}`); return src.slice(i, j); };
const Q = vm.runInNewContext(`${cut('const beatQuestBoutPlace = ', '// 横のダメージの数字の置き場所')}\n${cut('const BEAT_QUEST_BOUT_BG_AT', 'const beatQuestBoutNumAt')};({ beatQuestBoutPlace, beatQuestBoutPlaceAll, BEAT_QUEST_BOUT_BG_AT, beatQuestBoutBgRect })`, { Math, Object, Number });
const SIZES = [[844, 390], [667, 375], [568, 320], [932, 430], [390, 844], [390, 664], [375, 553], [360, 640], [320, 568], [430, 740]];
// 体の形: 縦長・ふつう・横長(絵の横÷縦)
const BODY = [0.6, 0.77, 0.9, 1.1, 1.4].map((w) => ({ w, h: 1, tall: 60 }));
{ const bad = []; let up = 0;
  for (const [W, H] of SIZES) for (const a of BODY) for (const f of BODY) for (const boss of [false, true]) { const P = Q.beatQuestBoutPlaceAll(W, H, { A: a, B: f, M: [a, a] }, boss), L = [{ x: P.A, y: 0, h: P.hA, w: P.hA * a.w }, ...P.all], n = `${W}x${H} 体${a.w} 敵${f.w}`;
    for (const z of L) { up = Math.max(up, -z.y / H); if (z.x - z.w / 2 < -W * 0.005) bad.push(`${n}: 左の端で切れる`); if (-z.y > H * 0.14 || P.G + z.y < H * 0.62) bad.push(`${n}: 足もとが地面より上`); if (P.G + z.y - z.h < H * 0.1) bad.push(`${n}: 頭が上の札にかかる`); }
    if (P.G > H * (W > H ? 0.94 : 0.8)) bad.push(`${n}: 足もとが下すぎる`); }
  ok('敵の全体攻撃: 3体とも画面の中で、足もとが地面の高さ', !bad.length, `上げる量は最大 ${(up * 100).toFixed(1)}%${bad.length ? ` / ${bad.length}件: ${bad.slice(0, 3).join(' / ')}` : ''}`); }
{ const files = fs.readdirSync(path.join(ROOT, 'monster-hero/images/story-bg')).map((f) => f.replace(/\.\w+$/, '')), lost = Object.keys(Q.BEAT_QUEST_BOUT_BG_AT).filter((k) => !files.includes(k)); ok('寄せる背景の名前が、絵のファイルにある', !lost.length, lost.join()); }
{ const bad = []; for (const [W, H] of SIZES) for (const k of [...Object.keys(Q.BEAT_QUEST_BOUT_BG_AT), 'bq_great_rock']) for (const [iw, ih] of [[1254, 1254], [1600, 1600], [900, 1600], [1600, 900]]) { const R = Q.beatQuestBoutBgRect(`images/story-bg/${k}.webp?v=1`, W, H, iw, ih); if (R.x > -W * 0.08 + 0.6 || R.x + R.w < W * 1.08 - 0.6 || R.y > -H * 0.04 + 0.6 || R.y + R.h < H * 1.04 - 0.6 || Math.abs(R.w / R.h - iw / ih) > 1e-6) bad.push(`${k} ${W}x${H} ${iw}x${ih}`); }
  ok('背景の絵が、舞台の外の余白まで足りている(すき間が見えない)・縦横の比が変わらない', !bad.length, bad.slice(0, 4).join(' / ')); }
{ const bad = []; for (const [W, H] of SIZES) for (const [k, at] of Object.entries(Q.BEAT_QUEST_BOUT_BG_AT)) { if (at[W > H ? 1 : 2] === null) continue; const R = Q.beatQuestBoutBgRect(`${k}.webp`, W, H, 1254, 1254), x = R.x + at[0] * R.w; for (const a of BODY.slice(1, 4)) { const P = Q.beatQuestBoutPlace(W, H, { A: a, B: BODY[1], M: [] }, false, false); if (Math.abs(x - P.A) < W * 0.1) bad.push(`${k} ${W}x${H} 体${a.w}: ${Math.round(x)} と ${Math.round(P.A)}`); } }
  ok('背の高い物のまん中が、攻める側の頭の後ろに来ない', !bad.length, bad.slice(0, 4).join(' / ')); }
{ const st = src.slice(src.indexOf('const BeatQuestBoutStill = ')); ok('用意の間の絵も、舞台と同じ計算で敷く', /field: async[\s\S]{0,400}beatQuestBoutBgRect\(/.test(src) && /beatQuestBoutBgRect\(/.test(st) && /ref=\{bgAt\} onLoad=\{bgAt\}/.test(st)); }
console.log(ng ? `\nNG ${ng}件` : '\nすべてOK'); process.exit(ng ? 1 : 0);
