#!/usr/bin/env node
// ビートクエストの題の画面と旅の絵の音を、今ある音から1本ずつにまとめる(新しい音は作らない・外の物は足さない)。時刻は 39-beat-quest-title.jsx の BQ_TITLE_T・BQ_TRIP_T と同じ物差し
//   node tools/audio/beat-quest-title-mix.js [--check]   … ffmpeg が要る。--check は、並びの時刻が部品と合うかだけを見る
//   選んだ人: ネイロくん(2026-12-27)。歌 = 第0章のお母さんの歌と同じ所(116BPM)
'use strict';
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..'), A = path.join(ROOT, 'monster-hero/audio'), src = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest-title.jsx'), 'utf8');
const pick = (n) => new Function(`return ${src.match(new RegExp(`const ${n} = (Object\\.freeze\\(\\{.*?\\}\\));`))[1]}`)(), T = pick('BQ_TRIP_T'), S = pick('BQ_TITLE_T'), b = T.beat;
// [ファイル, 鳴らす秒, 大きさ dB, { from 元の頭, cut 止める秒, fade 止める長さ, inn 入れる長さ, rate }]
const MIX = {
  'se-bq-trip.mp3': [T.end, [
    ['bgm-matane-no-atode.mp3', 0, -8, { from: 17.9, cut: T.hushSong + 0.35, fade: 0.15 }],
    ['se-xmas-bell-toll-omen.mp3', T.bell, -9, { cut: T.fest + b, fade: 0.3 }], ['se-xmas-bell-toll-omen.mp3', T.fest + b, -10, { cut: T.hushBell + 0.35, fade: 0.1 }],
    ...['l', 's', 's', 'l'].map((k, i) => [`se-bq-h-drum-${k}.mp3`, T.fest - b + i * b, -6, i === 3 ? { cut: T.hushDrum + 0.35, fade: 0.08 } : {}]),
    ['nv-amb-wind-soft.mp3', T.hushSong + 0.3, 5, { cut: T.end, fade: 0.4, inn: 0.9 }],
    ...T.arm.map((t) => ['se-bq-bit-note.mp3', t, -11, {}]), ['se-bq-h-song-l.mp3', T.wave, -4, {}],
  ]],
  'se-bq-title.mp3': [4.2, [
    ['se-mb-x-ham-star.mp3', 0.05, -12, {}], ['se-mb-x-ham-star.mp3', 0.42, -15, {}],
    ...S.team.map(([, t]) => ['se-bq-h-drum-s.mp3', t + 0.34, -8, {}]), ...S.team.map(([, , t]) => ['se-bq-bit-note.mp3', t, -11, {}]), ['se-bq-h-song-l.mp3', S.logo + 0.3, -5, {}], ['se-bq-h-drum-l.mp3', S.logo + 0.3, -7, {}],
  ]],
};
let bad = 0;
for (const [out, [len, list]] of Object.entries(MIX)) {
  for (const [f, t] of list) if (!fs.existsSync(path.join(A, f)) || !(t >= 0 && t < len)) { bad++; console.log(`NG: ${out} の ${f}(${t}秒)`); }
  if (process.argv.includes('--check')) { const ok = fs.existsSync(path.join(A, out)); console.log(`${ok ? 'OK' : 'NG'}: ${out}`); if (!ok) bad++; continue; }
  const args = ['-y', '-loglevel', 'error'], fl = [];
  list.forEach(([f, t, db, o], i) => { args.push('-i', path.join(A, f)); const from = o.from || 0, dur = (o.cut || len) - t; fl.push(`[${i}:a]atrim=${from}:${from + dur},asetpts=PTS-STARTPTS${o.inn ? `,afade=t=in:d=${o.inn}` : ''}${o.fade ? `,afade=t=out:st=${Math.max(0, dur - o.fade)}:d=${o.fade}` : ''},volume=${db}dB,aresample=44100,aformat=channel_layouts=stereo,adelay=${Math.round(t * 1000)}:all=1[a${i}]`); });
  execFileSync('ffmpeg', [...args, '-filter_complex', `${fl.join(';')};${list.map((_, i) => `[a${i}]`).join('')}amix=inputs=${list.length}:normalize=0:duration=longest,volume=6dB,alimiter=limit=0.89:level=0,apad,atrim=0:${len}[o]`, '-map', '[o]', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '160k', path.join(A, out)]);
  console.log(`${out} ${len}秒 ${Math.round(fs.statSync(path.join(A, out)).size / 1024)}KB`);
}
process.exit(bad ? 1 : 0);
