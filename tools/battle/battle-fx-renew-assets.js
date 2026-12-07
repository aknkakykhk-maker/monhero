#!/usr/bin/env node
// モンヒロバトルの技の演出の一新(台帳 r1205-056・社長「モンバトとかモンサクのバトルとかも一新したいね」)で使う
// 絵(コマを横に並べた帯)と効果音を、集めた素材から作る道具。ステップ1はよく見る技5つ(ハム・ミタラシ・ザン・ピクシー・ライガーの必殺技)。
//
//   素材: tools/art-sources/fx-library/(絵)・tools/art-sources/se-library/opengameart/(音)。CC0 だけを使う(index.json の license が CC0 でなければ止まる)
//   出力: monster-hero/images/fx/battle/<id>.webp … 1コマ cell×cell(縦は h)を横に並べた帯。画面は transform の steps() でコマを送る
//         monster-hero/audio/se-bt-<id>.mp3 … 効果音。音量は黒いサンタの技の音(raid-fx-assets.js)と同じ決め
//         (-18 LUFS・真のピーク -1 dBTP・倍率1つだけ・圧縮なし。0.4 秒より短い音はピークだけ合わせる)。44.1kHz ステレオ 192kbps・タグなし
//   ★レイドの黒いサンタで使った絵(Aura38・Effect95・Effect51・Explosion03・Alternative_1・aura_test・spell_bluetop)は使わない(技の違いが消えないように)
//
//   使い方: node tools/battle/battle-fx-renew-assets.js            … 全部作り直す
//           node tools/battle/battle-fx-renew-assets.js --only a,b  … 指定した id だけ
//           node tools/battle/battle-fx-renew-assets.js --check     … 一覧のファイルが全部あるかだけ見る(作らない)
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

// ---- 絵 ---- grid: [列, 行] の1枚絵から frames を取り出す / seq: 連番の絵。cell: 1コマの幅・h: 高さ。
//   hue: 色相を回す(度)・tint: 明るさに応じてその色で塗る・fill: 色を1色で塗る(黒い煙を見えるように)・alpha: 透明度の倍率
const SHEETS = [
  { id: 'toon-star', note: '橙の星形にはじける(打撃の当たり・ハム)', grid: { file: 'opengameart/lots-of-game-effects/ToonExplosion31.png', cols: 4, rows: 4 }, frames: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], cell: 120 },
  { id: 'flame-swirl', note: '渦を巻く炎(炎の当たり・ミタラシ)', grid: { file: 'opengameart/explosion-effects-and-more/Explosion21.png', cols: 4, rows: 4 }, frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], cell: 120 },
  { id: 'sparkle-pink', note: '桃色の光の粒がはじける(魔法の当たり・ピクシー)', grid: { file: 'opengameart/lots-of-game-effects/Effect36.png', cols: 4, rows: 4 }, frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], cell: 112, hue: 95, alpha: 1.2 },
  { id: 'slash-cyan', note: '水色の斜めの斬り跡(斬撃・ザン。黒いサンタの回る三日月とは別の形)', seq: { pattern: 'opengameart/weapon-slash-effect/Alternative_2_%02d.png', from: 25, to: 30, step: 1 }, cell: 120, h: 144 },
  { id: 'spark-rise', note: '金の電気が立ちのぼる(必殺技の溜め・ライガー)', grid: { file: 'opengameart/explosion-effects-and-more/Effect47.png', cols: 4, rows: 4 }, frames: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], cell: 112, tint: { r: 255, g: 222, b: 90 }, alpha: 1.8 },
  { id: 'thunder-ball', note: '金の雷がはじける(雷撃の当たり・ライガー)', seq: { pattern: 'opengameart/2d-spell-effects/lighteningball_1_20_%d.png', from: 1, to: 20, step: 1 }, cell: 104, h: 120, tint: { r: 255, g: 236, b: 120 }, alpha: 1.15 },
  // 敵の技の絵文字のかわり(ステップ2・社長「敵の技の絵文字をエフェクトに」)
  { id: 'water-splash', note: '水色のしぶきがはじける(水の技)', grid: { file: 'opengameart/animated-particle-effects-2/teleporter_hit.png', cols: 8, rows: 8 }, frames: [0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45], cell: 112, alpha: 1.4 },
  { id: 'smoke-dark', note: '紫がかった黒い煙(闇・お化けの技)', seq: { pattern: 'opengameart/2d-spell-effects/smoke_black_1_19_%d.png', from: 1, to: 19, step: 1 }, cell: 112, fill: { r: 150, g: 90, b: 220 }, alpha: 1.1 },
  // 全技へ広げる(ステップ3・社長「公開してから全技へ」・属性ごとに1つ)
  { id: 'ice-glow', note: '水色の光がはじける(氷の技)', seq: { pattern: 'opengameart/5x-special-effects-2d/light_glow_%02d.png', from: 1, to: 10, step: 1 }, cell: 112 },
  { id: 'holy-glow', note: '金の光がはじける(光の技。地割れの使い回しの代わり)', seq: { pattern: 'opengameart/5x-special-effects-2d/light_glow_%02d.png', from: 1, to: 10, step: 1 }, cell: 112, tint: { r: 255, g: 226, b: 120 }, alpha: 1.1 },
  { id: 'leaf-green', note: '緑の葉の輪が広がる(草・ガスの技)', seq: { pattern: 'opengameart/5x-special-effects-2d/green_effect_%02d.png', from: 1, to: 10, step: 1 }, cell: 112, alpha: 1.3 },
];

// ---- 音 ---- src: 素材(se-library 内)・at/dur: 切り出し(秒)・fadeIn/fadeOut(秒)・lufs: 目標(既定 -18)・peak: ピークの上限(既定 -1 dB。操作音は小さめ)・pitch: 半音
const SOUNDS = [
  { id: 'jab', note: '軽い拳(1発目)', src: 'opengameart/thwack-sounds/thwack-03.wav' },
  { id: 'punch', note: '重い拳(2発目)', src: 'opengameart/thwack-sounds/thwack-06.wav' },
  { id: 'swing', note: '腕を振る風切り', src: 'opengameart/swishes-sound-pack/swish-3.wav' },
  { id: 'fire-cast', note: '炎を吹く', src: 'opengameart/80-cc0-rpg-sfx/spell_fire_07.ogg' },
  { id: 'fire-hit', note: '炎が燃え上がる', src: 'opengameart/80-cc0-rpg-sfx/spell_fire_01.ogg', dur: 0.9, fadeOut: 0.35 },
  { id: 'magic-cast', note: '魔法陣が光る', src: 'opengameart/magic-spell-sfx/magical_6.ogg', dur: 0.75, fadeOut: 0.3 },
  { id: 'magic-hit', note: '光の粒がはじける', src: 'opengameart/80-cc0-rpg-sfx/spell_01.ogg' },
  { id: 'blade-1', note: '刃で斬る(1)', src: 'opengameart/80-cc0-rpg-sfx/blade_01.ogg' },
  { id: 'blade-2', note: '刃で斬る(2)', src: 'opengameart/80-cc0-rpg-sfx/blade_02.ogg' },
  { id: 'blade-3', note: '刃で斬る(3)', src: 'opengameart/80-cc0-rpg-sfx/blade_03.ogg' },
  { id: 'elec-charge', note: '電気を溜める', src: 'opengameart/electricity-game-sound-pack/chargestart.ogg', dur: 0.75, fadeIn: 0.04, fadeOut: 0.25 },
  // 勝ち負け・操作音(ステップ2・社長「勝ち負けの演出・操作音も新しく」)
  { id: 'ko', note: '敵を倒した瞬間に砕ける', src: 'opengameart/75-cc0-breaking-falling-hit-sfx/bfh1_breaking_01.ogg', dur: 1.0, fadeOut: 0.4 },
  { id: 'lose', note: '負け・リタイアの下がる音', src: 'opengameart/85-short-music-jingles/jingles_SAX02.ogg', lufs: -20 },
  { id: 'card-pick', note: 'カードを選ぶ', src: 'opengameart/card-game-sounds/draw.wav', peak: -9 },
  { id: 'card-play', note: 'カードを出す', src: 'opengameart/card-game-sounds/playcard.wav', peak: -7 },
  { id: 'guard', note: '盾で受ける', src: 'opengameart/10-impactshield-blocks/impact.2.ogg', dur: 0.45, fadeOut: 0.15 },
  { id: 'thunder', note: '雷が落ちる', src: 'opengameart/electricity-game-sound-pack/hit.ogg', dur: 0.95, fadeOut: 0.4 },
  // 全技へ広げる(ステップ3・属性ごとの当たりの音)
  { id: 'fire-big', note: '大きな炎(炎の必殺技)', src: 'opengameart/80-cc0-rpg-sfx/spell_fire_03.ogg', dur: 1.0, fadeOut: 0.4 },
  { id: 'dark-hit', note: '闇が広がる(低くした呪文の音)', src: 'opengameart/80-cc0-rpg-sfx/spell_02.ogg', pitch: -4 },
  { id: 'ice-hit', note: '氷が砕ける', src: 'opengameart/75-cc0-breaking-falling-hit-sfx/bfh1_glass_breaking_01.ogg', dur: 0.7, fadeOut: 0.3 },
  { id: 'water-hit', note: '水がはじける', src: 'opengameart/40-cc0-water-splash-slime-sfx/splash_01.ogg' },
  { id: 'plant-hit', note: '草・ガスがまとわりつく', src: 'opengameart/40-cc0-water-splash-slime-sfx/slime_03.ogg' },
  { id: 'holy-hit', note: '光が満ちる', src: 'opengameart/cure-magic/Cure1.ogg', dur: 1.0, fadeOut: 0.4 },
];

const args = process.argv.slice(2);
const only = (() => { const i = args.indexOf('--only'); return i >= 0 ? new Set(String(args[i + 1] || '').split(',').filter(Boolean)) : null; })();
const checkOnly = args.includes('--check');

const fxIndex = require(path.join(FX_SRC, 'index.json'));
const seIndex = require(path.join(SE_SRC, 'opengameart/index.json'));
const listOf = (index) => (Array.isArray(index) ? index : Object.values(index));
const mustCc0 = (index, rel) => {
  const hit = listOf(index).find((x) => x && x.file === rel);
  const lic = hit ? hit.license : null;
  if (lic !== 'CC0') throw new Error(`CC0 でない素材(${lic || '一覧に無い'}): ${rel}`);
};
const fmt = (pattern, n) => pattern.replace(/%(0?)(\d?)d/, (_, z, w) => String(n).padStart(z ? Number(w) : 0, '0'));
const imgOut = (id) => path.join(IMG_OUT, `${id}.webp`);
const seOut = (id) => path.join(SE_OUT, `se-bt-${id}.mp3`);

if (checkOnly) {
  const lost = [...SHEETS.map((s) => imgOut(s.id)), ...SOUNDS.map((s) => seOut(s.id))].filter((f) => !fs.existsSync(f));
  if (lost.length) { console.log(`✗ 無いファイル ${lost.length} 件:\n  ${lost.map((f) => path.relative(ROOT, f)).join('\n  ')}`); process.exit(1); }
  console.log(`✓ バトルの技の絵 ${SHEETS.length} 枚・音 ${SOUNDS.length} 本がそろっている`);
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
      cells.push(await sharp(file).extract({ left: (k % spec.grid.cols) * w, top: Math.floor(k / spec.grid.cols) * h, width: w, height: h }).png().toBuffer());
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
    if (spec.tint || spec.alpha || spec.fill) {
      const { data, info } = await sharp(out).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      for (let p = 0; p < data.length; p += 4) {
        if (spec.tint) {
          const lum = (data[p] * 0.3 + data[p + 1] * 0.59 + data[p + 2] * 0.11) / 255;
          // 芯は白く残す(明るい所ほど白へ寄せる)
          const k = Math.max(0, lum - 0.75) * 4;
          data[p] = Math.round(spec.tint.r * lum * (1 - k) + 255 * k); data[p + 1] = Math.round(spec.tint.g * lum * (1 - k) + 255 * k); data[p + 2] = Math.round(spec.tint.b * lum * (1 - k) + 255 * k);
        }
        if (spec.fill) { data[p] = spec.fill.r; data[p + 1] = spec.fill.g; data[p + 2] = spec.fill.b; }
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
  console.log(`  絵 ${spec.id}.webp  ${fitted.length}コマ ${cw}×${ch}  ${Math.round(fs.statSync(imgOut(spec.id)).size / 1024)}KB`);
  return fitted.length;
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
  mustCc0(seIndex, spec.src);
  const src = path.join(SE_SRC, spec.src);
  const tmp = path.join(os.tmpdir(), `bt-fx-${spec.id}-${process.pid}.wav`);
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
  const byPeak = (Number.isFinite(spec.peak) ? spec.peak : -1) - (Number.isFinite(m.tp) ? m.tp : -1);
  const gain = m.dur >= 0.4 && Number.isFinite(m.i) ? Math.min(target - m.i, byPeak) : byPeak;
  ffmpeg(['-i', tmp, '-map_metadata', '-1', '-af', `volume=${gain.toFixed(2)}dB`, '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '192k', '-id3v2_version', '0', '-write_xing', '1', seOut(spec.id)]);
  fs.unlinkSync(tmp);
  const after = measure(seOut(spec.id));
  console.log(`  音 se-bt-${spec.id}.mp3  ${after.dur.toFixed(2)}秒  ${Number.isFinite(after.i) ? after.i.toFixed(1) : '-'} LUFS  ピーク ${Number.isFinite(after.tp) ? after.tp.toFixed(1) : '-'}  ${Math.round(fs.statSync(seOut(spec.id)).size / 1024)}KB`);
};

(async () => {
  const frames = {};
  for (const s of SHEETS) if (!only || only.has(s.id)) frames[s.id] = await buildSheet(s);
  for (const s of SOUNDS) if (!only || only.has(s.id)) buildSound(s);
  console.log('作り終えた。コマ数(画面側の BATTLE_FX_RENEW_SHEETS と合わせる):', JSON.stringify(frames));
})().catch((e) => { console.error('✗', e.message); process.exit(1); });
