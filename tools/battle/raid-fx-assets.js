#!/usr/bin/env node
// レイドボスの技の演出に使う絵(コマを横に並べた帯)と効果音を、集めた素材から作る道具(2026-12-05 社長「新しいSEやエフェクトを活用してレイドボスの技エフェクト一新強化」)。
//
//   素材: tools/art-sources/fx-library/(絵)・tools/art-sources/se-library/opengameart/(音)。どれも CC0 だけを使う(クレジット不要)。
//         CC0 でない素材を書くと止まる(index.json の license を見る)
//   出力: monster-hero/images/fx/raid/<id>.webp … 1コマ cell×cell(縦は h)を横に frames 枚並べた帯。画面は transform の steps() でコマを送る
//         monster-hero/audio/se-raid-<id>.mp3 … 効果音。音量は素材庫と同じ決め(-18 LUFS・真のピーク -1 dBTP・倍率1つだけ・圧縮なし。
//         0.4 秒より短い音はピークだけ合わせる)。44.1kHz ステレオ 192kbps・タグなし
//
//   使い方: node tools/battle/raid-fx-assets.js            … 全部作り直す
//           node tools/battle/raid-fx-assets.js --only a,b  … 指定した id だけ
//           node tools/battle/raid-fx-assets.js --check     … 一覧のファイルが全部あるかだけ見る(作らない)
//   作ったら node tools/build.js → node tools/image-asset-check.js
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const FX_SRC = path.join(ROOT, 'tools/art-sources/fx-library');
const SE_SRC = path.join(ROOT, 'tools/art-sources/se-library');
const IMG_OUT = path.join(ROOT, 'monster-hero/images/fx/raid');
const SE_OUT = path.join(ROOT, 'monster-hero/audio');

// ---- 絵 ----
//   grid: [列, 行] の1枚絵から frames(コマ番号の配列・左上から右へ0始まり)を取り出す / seq: 連番の1コマずつの絵
//   cell: 出力の1コマの幅、h: 高さ(省略で cell)。hue: 色相を回す(度)。tint: 白い絵を明るさに応じてその色で塗る。alpha: 透明度を何倍にするか(薄い絵を見えるように)
const SHEETS = [
  // 覚醒サンタ
  { id: 'aura-dark', note: '紫の気が立ちのぼる(溜め・ループ)', grid: { file: 'opengameart/explosion-effects-and-more/Aura38.png', cols: 8, rows: 4 }, frames: [0, 1, 2, 3, 4, 5, 6, 7], cell: 112, alpha: 2.4 },
  { id: 'ice-ring', note: '氷の輪がはじける(当たり)', grid: { file: 'opengameart/explosion-effects-and-more/Effect95.png', cols: 4, rows: 4 }, frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], cell: 112 },
  { id: 'dark-burst', note: '白から紫へ散る光(当たり・闇)', grid: { file: 'opengameart/lots-of-game-effects/Effect51.png', cols: 4, rows: 4 }, frames: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], cell: 112 },
  { id: 'blast', note: '爆ぜる炎(当たり・大技)', grid: { file: 'opengameart/explosion-effects-and-more/Explosion03.png', cols: 4, rows: 4 }, frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], cell: 112 },
  { id: 'slash-violet', note: '紫の三日月の斬り跡', seq: { pattern: 'opengameart/weapon-slash-effect/Alternative_1_%02d.png', from: 1, to: 14, step: 1 }, cell: 120, h: 144 },
  { id: 'gas', note: '緑のガスの雲(超宝屁)', seq: { pattern: 'opengameart/2d-spell-effects/aura_test_1_32_%d.png', from: 1, to: 31, step: 2 }, cell: 112, h: 94, tint: { r: 150, g: 235, b: 90 }, alpha: 1.3 },
  { id: 'bolt-violet', note: '紫の稲妻が落ちる(怪しこの夜)', seq: { pattern: 'opengameart/2d-spell-effects/spell_bluetop_1_%d.png', from: 1, to: 21, step: 2 }, cell: 60, h: 124, hue: 70 },
];

// ---- 音 ----
//   src: 素材(se-library 内)・at/dur: 切り出し(秒)・fadeIn/fadeOut(秒)・lufs: 目標(既定 -18)・pitch: 半音(速さごと変える)
const SOUNDS = [
  { id: 'punch', note: '重い拳の打撃', src: 'opengameart/thwack-sounds/thwack-08.wav' },
  { id: 'whoosh', note: '大きく振る風切り', src: 'opengameart/wind-hit-time-morph/qubodup-megaswosh1.wav' },
  { id: 'slash', note: '鋭い斬撃', src: 'opengameart/20-sword-sound-effects-attacks-and-clashes/sword.1.ogg' },
  { id: 'charge', note: '力を溜めるうなり', src: 'opengameart/electricity-game-sound-pack/charge.ogg', at: 0, dur: 1.3, fadeIn: 0.05, fadeOut: 0.35 },
  { id: 'dark', note: '闇の気がうねる', src: 'opengameart/weoh-weoh-weoh/quantum.flac', dur: 1.4, fadeOut: 0.4 },
  { id: 'ice', note: '凍りつく音', src: 'opengameart/freeze-spell-0/freeze.ogg', dur: 1.2, fadeOut: 0.4 },
  { id: 'boom', note: '短い爆発', src: 'opengameart/synthesized-explosion/synthetic_explosion_1.flac' },
  { id: 'boom-big', note: '大きな爆発', src: 'opengameart/chunky-explosion/Chunky_Explosion.mp3', dur: 2.2, fadeOut: 0.8 },
  { id: 'bell', note: 'ソリの鈴', src: 'opengameart/100-cc0-sfx/bell_02.ogg' },
  { id: 'gong', note: '低く響く鐘', src: 'opengameart/100-cc0-sfx/gong_01.ogg', pitch: -5 },
  { id: 'gas', note: 'ぷしゅうっと噴き出すガス', src: 'opengameart/100-cc0-sfx-2/sfx100v2_air_02.ogg', pitch: -3 },
];

const args = process.argv.slice(2);
const only = (() => { const i = args.indexOf('--only'); return i >= 0 ? new Set(String(args[i + 1] || '').split(',').filter(Boolean)) : null; })();
const checkOnly = args.includes('--check');

const fxIndex = require(path.join(FX_SRC, 'index.json'));
const seIndex = require(path.join(SE_SRC, 'opengameart/index.json'));
const licenseOf = (index, rel) => {
  const list = Array.isArray(index) ? index : Object.values(index);
  const hit = list.find((x) => x && x.file === rel);
  return hit ? hit.license : null;
};
const mustCc0 = (index, rel) => {
  const lic = licenseOf(index, rel);
  if (lic !== 'CC0') throw new Error(`CC0 でない素材(${lic || '一覧に無い'}): ${rel}`);
};
const fmt = (pattern, n) => pattern.replace(/%(0?)(\d?)d/, (_, z, w) => String(n).padStart(z ? Number(w) : 0, '0'));

const imgOut = (id) => path.join(IMG_OUT, `${id}.webp`);
const seOut = (id) => path.join(SE_OUT, `se-raid-${id}.mp3`);

if (checkOnly) {
  const lost = [...SHEETS.map((s) => imgOut(s.id)), ...SOUNDS.map((s) => seOut(s.id))].filter((f) => !fs.existsSync(f));
  if (lost.length) { console.log(`✗ 無いファイル ${lost.length} 件:\n  ${lost.map((f) => path.relative(ROOT, f)).join('\n  ')}`); process.exit(1); }
  console.log(`✓ レイドの技の絵 ${SHEETS.length} 枚・音 ${SOUNDS.length} 本がそろっている`);
  process.exit(0);
}

const buildSheet = async (spec) => {
  const sharp = require(path.join(ROOT, 'tools/node_modules/sharp'));
  const cw = spec.cell, ch = spec.h || spec.cell;
  const cells = [];
  if (spec.grid) {
    mustCc0(fxIndex, spec.grid.file);
    const file = path.join(FX_SRC, spec.grid.file);
    const meta = await sharp(file).metadata();
    const w = Math.floor(meta.width / spec.grid.cols), h = Math.floor(meta.height / spec.grid.rows);
    for (const k of spec.frames) {
      const left = (k % spec.grid.cols) * w, top = Math.floor(k / spec.grid.cols) * h;
      cells.push(await sharp(file).extract({ left, top, width: w, height: h }).png().toBuffer());
    }
  } else {
    for (let n = spec.seq.from; n <= spec.seq.to; n += spec.seq.step || 1) {
      const rel = fmt(spec.seq.pattern, n);
      mustCc0(fxIndex, rel);
      cells.push(fs.readFileSync(path.join(FX_SRC, rel)));
    }
  }
  const fitted = [];
  for (const buf of cells) {
    let img = sharp(buf).ensureAlpha().resize(cw, ch, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } });
    if (spec.hue) img = img.modulate({ hue: spec.hue });
    let out = await img.png().toBuffer();
    if (spec.tint || spec.alpha) {
      const { data, info } = await sharp(out).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      for (let p = 0; p < data.length; p += 4) {
        if (spec.tint) {
          const lum = (data[p] * 0.3 + data[p + 1] * 0.59 + data[p + 2] * 0.11) / 255;
          data[p] = Math.round(spec.tint.r * lum); data[p + 1] = Math.round(spec.tint.g * lum); data[p + 2] = Math.round(spec.tint.b * lum);
        }
        if (spec.alpha) data[p + 3] = Math.min(255, Math.round(data[p + 3] * spec.alpha));
      }
      out = await sharp(data, { raw: info }).png().toBuffer();
    }
    fitted.push(out);
  }
  fs.mkdirSync(IMG_OUT, { recursive: true });
  await sharp({ create: { width: cw * fitted.length, height: ch, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(fitted.map((input, i) => ({ input, left: i * cw, top: 0 })))
    .webp({ quality: 82, alphaQuality: 90, effort: 6 })
    .toFile(imgOut(spec.id));
  const kb = Math.round(fs.statSync(imgOut(spec.id)).size / 1024);
  console.log(`  絵 ${spec.id}.webp  ${fitted.length}コマ ${cw}×${ch}  ${kb}KB`);
  return fitted.length;
};

const ffmpeg = (a) => execFileSync('ffmpeg', ['-hide_banner', '-nostdin', '-y', ...a], { stdio: ['ignore', 'pipe', 'pipe'] });
const measure = (file) => {
  let err = '';
  try { execFileSync('ffmpeg', ['-hide_banner', '-nostdin', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { err = String(e.stderr || ''); }
  if (!err) { try { const r = require('child_process').spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }); err = r.stderr || ''; } catch (e) {} }
  const summary = err.slice(err.lastIndexOf('Summary:'));
  const i = Number((/I:\s*(-?[\d.]+|-inf) LUFS/.exec(summary) || [])[1]);
  const tp = Number((/Peak:\s*(-?[\d.]+|-inf) dBFS/.exec(summary) || [])[1]);
  const dur = Number((/Duration: (\d+):(\d+):([\d.]+)/.exec(err) || []).slice(1).reduce((s, v, k) => s + Number(v) * [3600, 60, 1][k], 0));
  return { i, tp, dur };
};

const buildSound = (spec) => {
  mustCc0(seIndex, spec.src);
  const src = path.join(SE_SRC, spec.src);
  const tmp = path.join(require('os').tmpdir(), `raid-fx-${spec.id}-${process.pid}.wav`);
  const filters = [];
  if (spec.pitch) { const r = Math.pow(2, spec.pitch / 12); filters.push(`asetrate=44100*${r.toFixed(5)}`, 'aresample=44100'); }
  if (spec.fadeIn) filters.push(`afade=t=in:st=0:d=${spec.fadeIn}`);
  const cut = [];
  if (Number.isFinite(spec.at)) cut.push('-ss', String(spec.at));
  if (Number.isFinite(spec.dur)) cut.push('-t', String(spec.dur));
  if (spec.fadeOut && Number.isFinite(spec.dur)) filters.push(`afade=t=out:st=${Math.max(0, spec.dur - spec.fadeOut)}:d=${spec.fadeOut}`);
  ffmpeg([...cut, '-i', src, '-vn', '-map_metadata', '-1', '-ac', '2', '-ar', '44100', ...(filters.length ? ['-af', filters.join(',')] : []), '-c:a', 'pcm_s16le', tmp]);
  const m = measure(tmp);
  const target = Number.isFinite(spec.lufs) ? spec.lufs : -18;
  const byPeak = -1 - (Number.isFinite(m.tp) ? m.tp : -1);
  const gain = m.dur >= 0.4 && Number.isFinite(m.i) ? Math.min(target - m.i, byPeak) : byPeak;
  ffmpeg(['-i', tmp, '-map_metadata', '-1', '-af', `volume=${gain.toFixed(2)}dB`, '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '192k', '-id3v2_version', '0', '-write_xing', '1', seOut(spec.id)]);
  fs.unlinkSync(tmp);
  const after = measure(seOut(spec.id));
  console.log(`  音 se-raid-${spec.id}.mp3  ${after.dur.toFixed(2)}秒  ${Number.isFinite(after.i) ? after.i.toFixed(1) : '-'} LUFS  ピーク ${Number.isFinite(after.tp) ? after.tp.toFixed(1) : '-'}  ${Math.round(fs.statSync(seOut(spec.id)).size / 1024)}KB`);
};

(async () => {
  const frames = {};
  for (const s of SHEETS) if (!only || only.has(s.id)) frames[s.id] = await buildSheet(s);
  for (const s of SOUNDS) if (!only || only.has(s.id)) buildSound(s);
  console.log('作り終えた。コマ数(画面側の RAID_FX_SHEETS と合わせる):', JSON.stringify(frames));
})().catch((e) => { console.error('✗', e.message); process.exit(1); });
