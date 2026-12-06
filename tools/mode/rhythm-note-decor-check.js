#!/usr/bin/env node
// スライドに付ける飾りの線(判定なし・rhythmDecorChart・2026-12-06 ココ☆ナツ)を見張る。
//
//   node tools/mode/rhythm-note-decor-check.js
//
// 【なぜ要るか】社長「(飾りノーツを)足してほしいんだけど、押さないといかない感じに見えるから、どこかに繋げて一緒に判定がいいとおもう」(台帳 r1206-016 追記3)。
//   飾りは叩くスライドの体の一部として描くだけで、どこにも数えない。次の4つが崩れると「押さなきゃいけない物」「数がずれる」「付け忘れ」になる。
//   1. 飾りの表(<曲>_DECOR)に書いた線が、全部どれかのスライドに付いている(時刻・最初のレーンの書き違いで黙って消えない)
//   2. 飾りを持つのは SLIDE だけ。飾りの時刻はそのスライドの始まり〜終わりの間(スライドと一緒に流れて、一緒に消える)
//   3. 飾りはノーツの数に入らない(totalNotes = notes の数)。飾りの点がノーツとして並んでいない
//   4. 演奏(判定)の部品は飾りを読まない(30-rhythm-play.jsx に decor の字が無い)。描くのは canvas の描き手だけ
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const DATA = path.join(ROOT, 'monster-hero', 'data', 'rhythm-mode.js');
const PLAY = path.join(ROOT, 'monster-hero', 'src', 'parts', '30-rhythm-play.jsx');
let ng = 0;
const ok = (label, cond, detail = '') => { if (cond) console.log(`OK: ${label}`); else { ng++; console.log(`NG: ${label}${detail ? ' — ' + detail : ''}`); } };

const source = fs.readFileSync(DATA, 'utf8');
const tables = [...source.matchAll(/^const (\w+_DECOR)=Object\.freeze\(/gm)].map(m => m[1]);
const ctx = { Object, Number, Math, JSON, Array, String, Date, __MH_RHYTHM_CHART_SWITCH: null };
vm.runInNewContext(`${source}\nthis.out={RHYTHM_SONGS,RHYTHM_HELL_CHARTS:typeof RHYTHM_HELL_CHARTS!=='undefined'?RHYTHM_HELL_CHARTS:{},decor:{${tables.map(t => `${t}`).join(',')}}};`, ctx);
const { RHYTHM_SONGS, RHYTHM_HELL_CHARTS, decor } = ctx.out;

// 曲ごとの譜面(5難易度と HELL)
const charts = [];
for (const song of RHYTHM_SONGS) for (const [diff, chart] of Object.entries(song.difficulties || {})) if (chart && Array.isArray(chart.notes)) charts.push({ id: `${song.songId}/${diff}`, song: song.songId, diff, chart });
for (const [songId, chart] of Object.entries(RHYTHM_HELL_CHARTS || {})) if (chart && Array.isArray(chart.notes)) charts.push({ id: `${songId}/HELL`, song: songId, diff: 'HELL', chart });

// 1. 表の線が全部付いている
const attachedBySong = {};
for (const c of charts) for (const n of c.chart.notes) if (Array.isArray(n.decor)) attachedBySong[`${c.song}/${c.diff}`] = (attachedBySong[`${c.song}/${c.diff}`] || 0) + n.decor.length;
const missing = [];
for (const t of tables) {
  const songId = t.replace(/_DECOR$/, '').toLowerCase();
  for (const [diff, list] of Object.entries(decor[t] || {})) {
    const want = (list || []).reduce((x, e) => x + (e.strokes || []).length, 0);
    const got = attachedBySong[`${songId}/${diff}`] || 0;
    if (want !== got) missing.push(`${songId}/${diff} 表 ${want}本・付いた ${got}本`);
  }
}
ok(`飾りの表(${tables.join('・') || 'なし'})の線が、全部どれかのスライドに付いている`, missing.length === 0, missing.join(' / '));

// 2. SLIDE だけ・時刻はスライドの間
const bad = [];
for (const c of charts) for (const n of c.chart.notes) {
  if (!Array.isArray(n.decor)) continue;
  if (n.type !== 'SLIDE') { bad.push(`${c.id} ${n.timeMs} ${n.type}`); continue; }
  for (const st of n.decor) for (const p of st) if (!(p.timeMs >= n.timeMs && p.timeMs <= n.endTimeMs)) bad.push(`${c.id} ${n.timeMs}: ${p.timeMs}`);
}
ok('飾りを持つのは SLIDE だけで、飾りの時刻はそのスライドの始まり〜終わりの間', bad.length === 0, bad.slice(0, 5).join(' / '));

// 3. 数に入らない
const countBad = charts.filter(c => c.chart.totalNotes !== c.chart.notes.length).map(c => c.id);
ok('飾りはノーツの数に入らない(どの譜面も totalNotes = notes の数)', countBad.length === 0, countBad.slice(0, 5).join(' / '));
const withDecor = [...new Set(charts.filter(c => c.chart.notes.some(n => Array.isArray(n.decor))).map(c => c.song))];
ok(`飾りを持つ曲は表を書いた曲だけ(${withDecor.join('・') || 'なし'})`, withDecor.every(s => tables.includes(`${s.toUpperCase()}_DECOR`)), withDecor.join(','));

// 4. 判定の部品は飾りを読まない
ok('演奏(判定)の部品 30-rhythm-play.jsx は飾り(decor)を読まない', !/\bdecor\b/.test(fs.readFileSync(PLAY, 'utf8')));
ok('描き手(rhythm-mode.js)が飾りを描く(drawDecor)', /const drawDecor=/.test(source) && /if\(geo\.decor\)drawDecor\(geo,o\);/.test(source));

// 物差しの確かめ: わざと時刻を外へ出した飾りは拾う
{
  const fake = { type: 'SLIDE', timeMs: 1000, endTimeMs: 2000, decor: [[{ timeMs: 900 }, { timeMs: 1500 }]] };
  const caught = fake.decor.some(st => st.some(p => !(p.timeMs >= fake.timeMs && p.timeMs <= fake.endTimeMs)));
  ok('物差し: スライドの外へはみ出した飾りを拾う', caught);
}
console.log(ng ? `\n✗ ${ng}件NG` : '\nすべてOK');
process.exit(ng ? 1 : 0);
