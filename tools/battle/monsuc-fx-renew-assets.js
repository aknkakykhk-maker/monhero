#!/usr/bin/env node
// モンサク(モンヒロサクセス)のバトルの演出と音の一新(台帳 r1205-056・社長「モンバトとかモンサクのバトルとかも一新したいね」)で、
// モンヒロバトルの一新(tools/battle/battle-fx-renew-assets.js)の絵と音に足りない分だけを作る道具。
//   絵と音の決めはモンヒロバトルの一新とそろえる: 素材は CC0 だけ(index.json の license が CC0 でなければ止まる)/
//   絵は1コマ 104〜120px を横に並べた帯(画面は transform の steps() でコマを送る)/
//   音は -18 LUFS・真のピーク -1 dBTP・倍率1つだけ・圧縮なし(0.4 秒より短い音はピークだけ合わせる)。44.1kHz ステレオ 192kbps・タグなし
//   ★黒いサンタで使った絵(Aura38・Effect95・Effect51・Explosion03・Alternative_1・aura_test・spell_bluetop)は使わない
//
//   出力: monster-hero/images/fx/battle/<id>.webp・monster-hero/audio/se-ms-<id>.mp3
//   使い方: node tools/battle/monsuc-fx-renew-assets.js [--only a,b] [--check]
//   作ったら node tools/build.js → node tools/image-asset-check.js
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const FX_SRC = path.join(ROOT, 'tools/art-sources/fx-library');
const SE_SRC = path.join(ROOT, 'tools/art-sources/se-library');
const IMG_OUT = path.join(ROOT, 'monster-hero/images/fx/battle');
const SE_OUT = path.join(ROOT, 'monster-hero/audio');

// 絵(モンヒロバトルの一新の8枚はそのまま使う。ここは足りない分だけ)
const SHEETS = [
  { id: 'sparkle-cyan', note: '水色の光の粒がはじける(かしこさ技の当たり。ピクシーの桃色と同じ素材の色違い)', grid: { file: 'opengameart/lots-of-game-effects/Effect36.png', cols: 4, rows: 4 }, frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], cell: 112, tint: { r: 120, g: 230, b: 255 } },
];
// 音。src: 素材(se-library 内)・at/dur: 切り出し(秒)・fadeIn/fadeOut(秒)・lufs: 目標(既定 -18)・peak: ピークの上限(既定 -1 dB)・pitch: 半音
const SOUNDS = [
  { id: 'boom', note: 'ランク5の大技が当たる(低い爆発)', src: 'opengameart/chunky-explosion/Chunky_Explosion.mp3', dur: 1.3, fadeOut: 0.6 },
  { id: 'ignite', note: '一撃入魂: 気が燃え上がる', src: 'opengameart/fireball-1/105016__julien-matthey__jm-fx-fireball-01.ogg', dur: 1.1, fadeOut: 0.4 },
  { id: 'cheer', note: 'キラキラ声援: 光がはじける', src: 'opengameart/magic-spell-sfx/magical_1.ogg', dur: 1.2, fadeOut: 0.4 },
  { id: 'swosh', note: '大技のカットインの帯が走る・速度線', src: 'opengameart/wind-hit-time-morph/qubodup-megaswosh1.wav' },
  { id: 'dark', note: '闇の技が当たる(低い魔法)', src: 'opengameart/80-cc0-rpg-sfx/spell_02.ogg', pitch: -3 },
  { id: 'splash', note: '水の技が当たる', src: 'opengameart/40-cc0-water-splash-slime-sfx/bubble_02.ogg' },
];

const args = process.argv.slice(2);
const only = (() => { const i = args.indexOf('--only'); return i >= 0 ? new Set(String(args[i + 1] || '').split(',').filter(Boolean)) : null; })();
const imgOut = (id) => path.join(IMG_OUT, `${id}.webp`);
const seOut = (id) => path.join(SE_OUT, `se-ms-${id}.mp3`);
if (args.includes('--check')) {
  const lost = [...SHEETS.map((s) => imgOut(s.id)), ...SOUNDS.map((s) => seOut(s.id))].filter((f) => !fs.existsSync(f));
  if (lost.length) { console.log(`✗ 無いファイル ${lost.length} 件:\n  ${lost.map((f) => path.relative(ROOT, f)).join('\n  ')}`); process.exit(1); }
  console.log(`✓ モンサクのバトルの絵 ${SHEETS.length} 枚・音 ${SOUNDS.length} 本がそろっている`);
  process.exit(0);
}
const listOf = (index) => (Array.isArray(index) ? index : Object.values(index));
const mustCc0 = (index, rel) => {
  const hit = listOf(index).find((x) => x && x.file === rel);
  if (!hit || hit.license !== 'CC0') throw new Error(`CC0 でない素材(${hit ? hit.license : '一覧に無い'}): ${rel}`);
};

const buildSheet = async (spec) => {
  const sharp = require(path.join(ROOT, 'tools/node_modules/sharp'));
  mustCc0(require(path.join(FX_SRC, 'index.json')), spec.grid.file);
  const cw = spec.cell, ch = spec.h || spec.cell;
  const file = path.join(FX_SRC, spec.grid.file);
  const meta = await sharp(file).metadata();
  const w = Math.floor(meta.width / spec.grid.cols), h = Math.floor(meta.height / spec.grid.rows);
  const fitted = [];
  for (const k of spec.frames) {
    const cell = await sharp(file).extract({ left: (k % spec.grid.cols) * w, top: Math.floor(k / spec.grid.cols) * h, width: w, height: h }).png().toBuffer();
    const { data, info } = await sharp(cell).ensureAlpha().resize(cw, ch, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).raw().toBuffer({ resolveWithObject: true });
    for (let p = 0; p < data.length; p += 4) {
      const lum = (data[p] * 0.3 + data[p + 1] * 0.59 + data[p + 2] * 0.11) / 255;
      const kk = Math.max(0, lum - 0.75) * 4; // 芯は白く残す
      data[p] = Math.round(spec.tint.r * lum * (1 - kk) + 255 * kk); data[p + 1] = Math.round(spec.tint.g * lum * (1 - kk) + 255 * kk); data[p + 2] = Math.round(spec.tint.b * lum * (1 - kk) + 255 * kk);
    }
    fitted.push(await sharp(data, { raw: info }).png().toBuffer());
  }
  fs.mkdirSync(IMG_OUT, { recursive: true });
  await sharp({ create: { width: cw * fitted.length, height: ch, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(fitted.map((input, i) => ({ input, left: i * cw, top: 0 })))
    .webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(imgOut(spec.id));
  console.log(`  絵 ${spec.id}.webp  ${fitted.length}コマ ${cw}×${ch}  ${Math.round(fs.statSync(imgOut(spec.id)).size / 1024)}KB`);
};

const ffmpeg = (a) => execFileSync('ffmpeg', ['-hide_banner', '-nostdin', '-y', ...a], { stdio: ['ignore', 'pipe', 'pipe'] });
const measure = (file) => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
  const err = r.stderr || '';
  const summary = err.slice(err.lastIndexOf('Summary:'));
  const i = Number((/I:\s*(-?[\d.]+|-inf) LUFS/.exec(summary) || [])[1]);
  const tp = Number((/Peak:\s*(-?[\d.]+|-inf) dBFS/.exec(summary) || [])[1]);
  const dur = Number((/Duration: (\d+):(\d+):([\d.]+)/.exec(err) || []).slice(1).reduce((s, v, k) => s + Number(v) * [3600, 60, 1][k], 0));
  return { i, tp, dur };
};
const buildSound = (spec) => {
  mustCc0(require(path.join(SE_SRC, 'opengameart/index.json')), spec.src);
  const tmp = path.join(os.tmpdir(), `ms-fx-${spec.id}-${process.pid}.wav`);
  const filters = [];
  if (spec.pitch) { const r = Math.pow(2, spec.pitch / 12); filters.push(`asetrate=44100*${r.toFixed(5)}`, 'aresample=44100'); }
  if (spec.fadeIn) filters.push(`afade=t=in:st=0:d=${spec.fadeIn}`);
  const cut = [];
  if (Number.isFinite(spec.at)) cut.push('-ss', String(spec.at));
  if (Number.isFinite(spec.dur)) cut.push('-t', String(spec.dur));
  if (spec.fadeOut && Number.isFinite(spec.dur)) filters.push(`afade=t=out:st=${Math.max(0, spec.dur - spec.fadeOut)}:d=${spec.fadeOut}`);
  ffmpeg([...cut, '-i', path.join(SE_SRC, spec.src), '-vn', '-map_metadata', '-1', '-ac', '2', '-ar', '44100', ...(filters.length ? ['-af', filters.join(',')] : []), '-c:a', 'pcm_s16le', tmp]);
  const m = measure(tmp);
  const byPeak = (Number.isFinite(spec.peak) ? spec.peak : -1) - (Number.isFinite(m.tp) ? m.tp : -1);
  const gain = m.dur >= 0.4 && Number.isFinite(m.i) ? Math.min((Number.isFinite(spec.lufs) ? spec.lufs : -18) - m.i, byPeak) : byPeak;
  ffmpeg(['-i', tmp, '-map_metadata', '-1', '-af', `volume=${gain.toFixed(2)}dB`, '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '192k', '-id3v2_version', '0', '-write_xing', '1', seOut(spec.id)]);
  fs.unlinkSync(tmp);
  const a = measure(seOut(spec.id));
  console.log(`  音 se-ms-${spec.id}.mp3  ${a.dur.toFixed(2)}秒  ${Number.isFinite(a.i) ? a.i.toFixed(1) : '-'} LUFS  ピーク ${Number.isFinite(a.tp) ? a.tp.toFixed(1) : '-'}  ${Math.round(fs.statSync(seOut(spec.id)).size / 1024)}KB`);
};

(async () => {
  for (const s of SHEETS) if (!only || only.has(s.id)) await buildSheet(s);
  for (const s of SOUNDS) if (!only || only.has(s.id)) buildSound(s);
  console.log('作り終えた');
})().catch((e) => { console.error('✗', e.message); process.exit(1); });
