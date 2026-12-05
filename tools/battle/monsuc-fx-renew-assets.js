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
// 音(v2・社長 2026-12-05 20時50分「音がしょぼい」): 1音でなく重ねて作る。layers の1つずつ:
//   src: 素材(se-library 内)・t: 置く時刻(秒)・db: 音量・at/dur: 切り出し(秒)・fadeIn/fadeOut(秒)・pitch: 半音
//   重ねたあと全体を lufs(既定 -18)にそろえる。技の強さで厚み・長さ・目標(弱 -19 / 強 -17)に差をつける。ピークは -1 dB を超えない
//   limit: 一瞬の尖ったピークだけを抑えてから音量をそろえる(尖りのせいで目標まで上がらない音だけ。雷・水)
//   lead: 当たる瞬間より前から鳴り始める長さ(秒。画面の側 MSB_SE の lead と同じ値)
const O = 'opengameart/';
const LOW8 = (o = {}) => ({ src: O + 'explosion-8/explosion.wav', pitch: -4, ...o }); // 低い衝撃(下げた爆発)
const RUMBLE = (o = {}) => ({ src: O + 'muffled-distant-explosion/NenadSimic_-_Muffled_Distant_Explosion.ogg', ...o }); // 地鳴り・余韻
const SOUNDS = [
  // 打撃: 低い衝撃 + 高い破裂 + 余韻
  { id: 'strike-s', note: '打撃(弱い技)', lufs: -19, layers: [LOW8({ dur: 0.3, fadeOut: 0.18, db: -3 }), { src: O + 'thwack-sounds/thwack-03.wav' }, { src: O + '100-cc0-sfx/slam_02.ogg', db: -8 }] },
  { id: 'strike-l', note: '打撃(強い技)', lufs: -17, layers: [LOW8({ dur: 0.6, fadeOut: 0.35 }), { src: O + 'thwack-sounds/thwack-06.wav' }, { src: O + '100-cc0-sfx/slam_07.ogg', db: -4 }, RUMBLE({ t: 0.04, dur: 1.0, fadeOut: 0.7, db: -7 })] },
  // 斬撃: 刃 + 風切り + 金属の高い音(強い技は低い衝撃と余韻を足す)
  { id: 'slash-s', note: '斬撃(弱い技)', lufs: -19, layers: [{ src: O + '80-cc0-rpg-sfx/blade_01.ogg' }, { src: O + 'wind-hit-time-morph/qubodup-megaswosh1.wav', db: -7 }, { src: O + '100-cc0-metal-and-wood-sfx/metal_hit_01.ogg', db: -10 }] },
  { id: 'slash-l', note: '斬撃(強い技・2本)', lufs: -17, layers: [{ src: O + '80-cc0-rpg-sfx/blade_02.ogg' }, { src: O + '80-cc0-rpg-sfx/blade_03.ogg', t: 0.07 }, LOW8({ dur: 0.35, fadeOut: 0.2, db: -5, pitch: -6 }), RUMBLE({ t: 0.05, dur: 0.8, fadeOut: 0.6, db: -10 })] },
  // 炎: 燃え上がる + 低い爆ぜ + 吹く音の尾
  { id: 'fire', note: '炎の当たり', lufs: -18, layers: [{ src: O + '80-cc0-rpg-sfx/spell_fire_01.ogg', dur: 0.9, fadeOut: 0.35 }, { src: O + 'explosion-0/explosion.wav', dur: 0.6, fadeOut: 0.4, db: -6 }, { src: O + '80-cc0-rpg-sfx/spell_fire_07.ogg', t: 0.12, db: -9 }] },
  // 雷: 放電の溜め(0.22秒前から)→ 炸裂 → ビリビリの尾
  { id: 'thunder', note: '雷の当たり(溜め → 炸裂 → 尾)', lufs: -17.5, lead: 0.22, limit: true, layers: [{ src: O + 'electricity-game-sound-pack/charge.ogg', dur: 0.24, fadeIn: 0.06, fadeOut: 0.03, db: -4 }, { src: O + 'electricity-game-sound-pack/hit.ogg', t: 0.22, dur: 0.9, fadeOut: 0.4 }, LOW8({ t: 0.22, dur: 0.45, fadeOut: 0.3, db: -6, pitch: -3 }), { src: O + 'electricity-game-sound-pack/snaploop.ogg', t: 0.36, dur: 0.9, fadeOut: 0.6, db: -9 }] },
  // 魔法: 光がはじける + 高いきらめき(強い技は低い芯と鈴の尾)
  { id: 'magic-s', note: 'かしこさ・かわいい(弱い技)', lufs: -19, layers: [{ src: O + '80-cc0-rpg-sfx/spell_01.ogg' }, { src: O + '50-cc0-sci-fi-sfx/teleport_01.ogg', db: -7 }] },
  { id: 'magic-l', note: 'かしこさ・かわいい・光(強い技)', lufs: -17, layers: [{ src: O + '80-cc0-rpg-sfx/spell_01.ogg' }, { src: O + '50-cc0-sci-fi-sfx/teleport_01.ogg', db: -6 }, { src: O + '50-cc0-sci-fi-sfx/explosion_02.ogg', dur: 0.7, fadeOut: 0.4, db: -6 }, { src: O + 'magic-spell-sfx/magical_4.ogg', t: 0.1, dur: 1.1, fadeOut: 0.6, db: -9 }] },
  { id: 'dark', note: '闇の当たり(低い魔法 + 低い爆ぜ + 地鳴り)', lufs: -18, layers: [{ src: O + '80-cc0-rpg-sfx/spell_02.ogg', pitch: -3 }, { src: O + '50-cc0-sci-fi-sfx/explosion_02.ogg', dur: 0.8, fadeOut: 0.5, db: -4 }, RUMBLE({ t: 0.05, dur: 0.9, fadeOut: 0.6, db: -10 })] },
  { id: 'water', note: '水の当たり(しぶき + 泡 + 低い芯)', lufs: -18, limit: true, layers: [{ src: O + '40-cc0-water-splash-slime-sfx/splash_01.ogg' }, { src: O + '40-cc0-water-splash-slime-sfx/bubble_03.ogg', t: 0.05, db: -6 }, LOW8({ dur: 0.3, fadeOut: 0.2, db: -8, pitch: -6 })] },
  // 大技: 溜めの上昇音(構えのあいだ)→ 爆発 + 地鳴り(当たり)
  { id: 'big-rise', note: '大技の構え: 溜めの上昇音', lufs: -19, layers: [{ src: O + 'electricity-game-sound-pack/powerup.ogg', dur: 1.15, fadeIn: 0.25, fadeOut: 0.12 }, { src: O + 'wind-hit-time-morph/qubodup-slomo1.wav', t: 0.35, db: -5 }] },
  { id: 'big-boom', note: '大技の当たり: 爆発 + 破裂 + 地鳴り', lufs: -16.5, layers: [{ src: O + 'explosion-0/explosion.wav' }, { src: O + '25-cc0-bang-firework-sfx/cannon_01.ogg', db: -3 }, { src: O + 'thwack-sounds/thwack-06.wav', db: -4 }, RUMBLE({ t: 0.05, dur: 2.2, fadeOut: 1.3, db: -2 })] },
  // カットイン・声援: 高揚する一音(シュイーン + きらめき)
  { id: 'cut-rise', note: '大技のカットイン: シュイーン', lufs: -18, layers: [{ src: O + '50-cc0-sci-fi-sfx/teleport_02.ogg', dur: 1.0, fadeOut: 0.4 }, { src: O + 'wind-hit-time-morph/qubodup-megaswosh2.wav', t: 0.18, db: -3 }, { src: O + '8-bit-spellselection-effect/twink.ogg', t: 0.45, db: -8 }] },
  { id: 'cheer', note: 'キラキラ声援: シュイーン + きらめき + 鈴', lufs: -17.5, layers: [{ src: O + '50-cc0-sci-fi-sfx/teleport_02.ogg', dur: 0.9, fadeOut: 0.4, db: -3 }, { src: O + 'wind-hit-time-morph/qubodup-megaswosh2.wav', t: 0.1, db: -5 }, { src: O + 'magic-spell-sfx/magical_1.ogg', t: 0.25, dur: 1.2, fadeOut: 0.4 }, { src: O + 'magic-spell-sfx/magical_4.ogg', t: 0.45, dur: 1.2, fadeOut: 0.6, db: -5 }] },
  { id: 'kiki-charge', note: '一撃入魂: 気を溜める(上昇)', lufs: -19, layers: [{ src: O + 'electricity-game-sound-pack/charge.ogg', dur: 0.48, fadeIn: 0.12, fadeOut: 0.05 }, { src: O + '80-cc0-rpg-sfx/spell_fire_07.ogg', t: 0.05, db: -5 }] },
  { id: 'kiki-hit', note: '一撃入魂: 打つ瞬間(爆発 + 炎 + 破裂)', lufs: -16.5, layers: [{ src: O + 'explosion-0/explosion.wav' }, { src: O + 'fireball-1/105016__julien-matthey__jm-fx-fireball-01.ogg', dur: 1.0, fadeOut: 0.4, db: -3 }, { src: O + 'thwack-sounds/thwack-06.wav', db: -4 }, RUMBLE({ t: 0.05, dur: 1.2, fadeOut: 0.8, db: -6 })] },
  // ステップ2(社長 問い2「B 大会でも新しいファンファーレを重ねる」): 勝ちの判で鳴らすファンファーレ・はずれ(よけた)の風切り
  { id: 'fanfare', note: '勝ち: ファンファーレ + 花火のはじけ + 鈴', lufs: -17.5, layers: [{ src: O + 'superpowers-assets-sound-effects/victory-1.ogg' }, { src: O + '25-cc0-bang-firework-sfx/fw_01.ogg', t: 0.1, db: -9 }, { src: O + 'magic-spell-sfx/magical_4.ogg', t: 0.3, dur: 1.4, fadeOut: 0.7, db: -9 }] },
  { id: 'miss', note: 'はずれ・よけた: 風切り2つ', lufs: -20, layers: [{ src: O + 'swishes-sound-pack/swish-3.wav' }, { src: O + 'wind-hit-time-morph/qubodup-megaswosh1.wav', t: 0.04, db: -6 }] },
  // KO: 重い一撃 + 砕ける + 地鳴り(鳴らす前に一瞬の無音を置くのは画面の側)
  { id: 'ko', note: 'KO: 重い一撃', lufs: -16.5, layers: [LOW8({ dur: 0.7, fadeOut: 0.4, pitch: -5 }), { src: O + '75-cc0-breaking-falling-hit-sfx/bfh1_breaking_01.ogg', db: -3 }, { src: O + '100-cc0-sfx/slam_07.ogg', db: -3 }, RUMBLE({ t: 0.05, dur: 1.6, fadeOut: 1.0, db: -3 })] },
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
const layerWav = (L, i, id) => {
  const tmp = path.join(os.tmpdir(), `ms-fx-${id}-${i}-${process.pid}.wav`);
  const f = [];
  if (L.pitch) { const r = Math.pow(2, L.pitch / 12); f.push(`asetrate=44100*${r.toFixed(5)}`, 'aresample=44100'); }
  if (L.fadeIn) f.push(`afade=t=in:st=0:d=${L.fadeIn}`);
  if (L.fadeOut && Number.isFinite(L.dur)) f.push(`afade=t=out:st=${Math.max(0, L.dur - L.fadeOut)}:d=${L.fadeOut}`);
  if (L.db) f.push(`volume=${L.db}dB`);
  const d = Math.round((L.t || 0) * 1000); if (d > 0) f.push(`adelay=${d}|${d}`);
  const cut = [];
  if (Number.isFinite(L.at)) cut.push('-ss', String(L.at));
  if (Number.isFinite(L.dur)) cut.push('-t', String(L.dur));
  ffmpeg([...cut, '-i', path.join(SE_SRC, L.src), '-vn', '-map_metadata', '-1', '-ac', '2', '-ar', '44100', '-af', ['aresample=44100', ...f].join(','), '-c:a', 'pcm_s16le', tmp]);
  return tmp;
};
const buildSound = (spec) => {
  const idx = require(path.join(SE_SRC, 'opengameart/index.json'));
  spec.layers.forEach((L) => mustCc0(idx, L.src));
  const parts = spec.layers.map((L, i) => layerWav(L, i, spec.id));
  const tmp = path.join(os.tmpdir(), `ms-fx-${spec.id}-${process.pid}.wav`);
  const inputs = []; parts.forEach((f) => inputs.push('-i', f));
  ffmpeg([...inputs, '-filter_complex', `${parts.map((_, i) => `[${i}:a]`).join('')}amix=inputs=${parts.length}:duration=longest:normalize=0${spec.limit ? ',volume=6dB,alimiter=limit=0.35:attack=2:release=60:level=false' : ''}[a]`, '-map', '[a]', '-c:a', 'pcm_s16le', tmp]);
  parts.forEach((f) => fs.unlinkSync(f));
  const m = measure(tmp);
  const byPeak = (Number.isFinite(spec.peak) ? spec.peak : -1) - (Number.isFinite(m.tp) ? m.tp : -1);
  const target = Number.isFinite(spec.lufs) ? spec.lufs : -18;
  const gain = m.dur >= 0.4 && Number.isFinite(m.i) ? Math.min(target - m.i, byPeak) : byPeak;
  ffmpeg(['-i', tmp, '-map_metadata', '-1', '-af', `volume=${gain.toFixed(2)}dB`, '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '192k', '-id3v2_version', '0', '-write_xing', '1', seOut(spec.id)]);
  fs.unlinkSync(tmp);
  const a2 = measure(seOut(spec.id));
  console.log(`  音 se-ms-${spec.id}.mp3  重ね${spec.layers.length}  ${a2.dur.toFixed(2)}秒  ${Number.isFinite(a2.i) ? a2.i.toFixed(1) : '-'} LUFS(目標 ${target})  ピーク ${Number.isFinite(a2.tp) ? a2.tp.toFixed(1) : '-'}  ${Math.round(fs.statSync(seOut(spec.id)).size / 1024)}KB`);
};

(async () => {
  for (const s of SHEETS) if (!only || only.has(s.id)) await buildSheet(s);
  for (const s of SOUNDS) if (!only || only.has(s.id)) buildSound(s);
  console.log('作り終えた');
})().catch((e) => { console.error('✗', e.message); process.exit(1); });
