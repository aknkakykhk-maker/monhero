#!/usr/bin/env node
// 事件簿の音の入れ替え(台帳 r1205-055・ステップ1の3場面)で使う音を、保管庫の CC0 素材から作る。
//   元: tools/art-sources/se-library/opengameart/・music-library/opengameart/(どれも CC0。許諾は各 index.json)
//   先: monster-hero/audio/(効果音 se-xmas-*.mp3・環境音 nv-amb-*.mp3・曲 bgm-nv-*.mp3)。
//       効果音は事件簿の素材庫の決まりどおり、tools/art-sources/se-library/<id>.mp3 に作ってから se-xmas-<id>.mp3 へそのまま写す(xmas-novel-se-check.js ④)
//   形をそろえるだけ(audio/CLAUDE.md): 44.1kHz・128kbps ステレオ mp3、タグを落とす(-map_metadata -1 -vn)。
//   曲は -14 LUFS / -1 dBTP(倍率は min(-14-いまのLUFS, -1-いまの真のピーク) の1つだけ・圧縮しない)。
//   効果音は今の事件簿の録音(se-xmas-door-close など -18〜-20 LUFS)にそろえる。環境音は台詞の邪魔をしないよう -30 LUFS 前後。
//   環境音はつなぎ目なく回せるよう、頭の数秒を終わりへ重ねて(acrossfade)輪にする。
//   node tools/battle/xmas-novel-sound-make.js        作る(同じ物があっても作り直す)
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const SE = path.join(ROOT, 'tools/art-sources/se-library/opengameart');
const MU = path.join(ROOT, 'tools/art-sources/music-library/opengameart');
const OUT = path.join(ROOT, 'monster-hero/audio');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nvsnd-'));
const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['ignore', 'ignore', 'inherit'] });
const ENC = ['-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '128k', '-map_metadata', '-1', '-vn'];
const loud = (f) => {
  const r = require('child_process').spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
  const s = r.stderr || '';
  const I = Number((s.match(/I:\s+(-?[\d.]+) LUFS/g) || []).pop()?.match(/-?[\d.]+/)[0]);
  const P = Number((s.match(/Peak:\s+(-?[\d.]+) dBFS/g) || []).pop()?.match(/-?[\d.]+/)[0]);
  return { I, P };
};
const dur = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }));
// 大きさを target(LUFS)へ。真のピークが ceil(dBTP)を超えない倍率にとどめる(圧縮はしない)
const level = (src, dst, target, ceil = -1) => {
  const { I, P } = loud(src);
  const g = Math.min(target - I, ceil - P);
  ff(['-i', src, '-af', `volume=${g.toFixed(2)}dB`, ...ENC, dst]);
  const a = loud(dst);
  console.log(`${path.relative(ROOT, dst)}  ${dur(dst).toFixed(1)}秒  ${I.toFixed(1)}→${a.I.toFixed(1)} LUFS  ピーク ${a.P.toFixed(1)} dBTP  ${(fs.statSync(dst).size / 1024).toFixed(0)}KB`);
};
const wav = (name) => path.join(tmp, name + '.wav');
const LIB = path.join(ROOT, 'tools/art-sources/se-library');
//  効果音: 素材庫へ作り、配信へ同じ中身を写す
const seOut = (id) => path.join(LIB, `${id}.mp3`);
const sePlace = (id) => fs.copyFileSync(seOut(id), path.join(OUT, `se-xmas-${id}.mp3`));

// ---- 効果音(1回の音) ----
// 木の階段を上がっていく足音: 録音の足音4つを 0.42 秒おきに6歩、少しずつ遠く(小さく)
{
  const steps = [1, 2, 3, 4, 1, 3].map((n) => path.join(SE, `100-cc0-sfx-2/sfx100v2_footstep_wood_0${n}.ogg`));
  const ins = []; steps.forEach((s) => ins.push('-i', s));
  const fl = steps.map((_, i) => { const d = Math.round(i * 420 + (i % 2) * 30); return `[${i}:a]aresample=44100,aformat=channel_layouts=stereo,volume=${(1 - i * 0.09).toFixed(2)},adelay=${d}|${d}[s${i}]`; });
  fl.push(`${steps.map((_, i) => `[s${i}]`).join('')}amix=inputs=${steps.length}:normalize=0,apad=pad_dur=0.6,aecho=0.8:0.5:60:0.18[a]`);
  ff([...ins, '-filter_complex', fl.join(';'), '-map', '[a]', wav('stairs')]);
  level(wav('stairs'), seOut('steps-wood-stairs'), -21);
}
// 雪を踏みしめる足音: 砂利の録音の高い所を落として、雪の「ギュッ」に近づけ、0.6 秒おきに4歩
{
  const src = path.join(SE, 'different-steps-on-wood-stone-leaves-gravel-and-mud/gravel.ogg');
  const ins = []; for (let i = 0; i < 4; i++) ins.push('-i', src);
  const fl = [0, 1, 2, 3].map((i) => { const d = i * 620; return `[${i}:a]aresample=44100,aformat=channel_layouts=stereo,atrim=0:0.45,afade=t=out:st=0.3:d=0.15,lowpass=f=3200,highpass=f=180,volume=${(1 - i * 0.08).toFixed(2)},adelay=${d}|${d}[s${i}]`; });
  fl.push('[s0][s1][s2][s3]amix=inputs=4:normalize=0,apad=pad_dur=0.4[a]');
  ff([...ins, '-filter_complex', fl.join(';'), '-map', '[a]', wav('snow')]);
  level(wav('snow'), seOut('steps-snow'), -22);
}
// すき間風が細い笛のように鳴る: 短い風の録音の低い所を落とし、細い帯へ
{
  ff(['-i', path.join(SE, 'short-wind-sound/short_wind_sound.ogg'), '-af', 'aresample=44100,highpass=f=500,bandpass=f=1400:width_type=q:w=1.2,afade=t=in:d=0.4,afade=t=out:st=3.2:d=1', wav('whistle')]);
  level(wav('whistle'), seOut('wind-whistle'), -25);
}
// 心臓の音(ゆっくり2打・響きつき)
{
  const src = path.join(SE, 'heartbeat-sounds/heartbeat_slow_reverb.ogg');
  ff(['-i', src, '-i', src, '-filter_complex', '[0:a]aresample=44100[a0];[1:a]aresample=44100,adelay=1500|1500[a1];[a0][a1]amix=inputs=2:normalize=0,lowpass=f=900[a]', '-map', '[a]', wav('heart')]);
  level(wav('heart'), seOut('heartbeat-slow'), -20);
}

// ステップ2(全場面): 木の床の足音(同じ高さで4歩)・吹きこむ風(短い)・外の風のひと吹き(長い)
{
  const steps = [2, 4, 1, 3].map((n) => path.join(SE, `100-cc0-sfx-2/sfx100v2_footstep_wood_0${n}.ogg`));
  const ins = []; steps.forEach((x) => ins.push('-i', x));
  const fl = steps.map((_, i) => { const d = Math.round(i * 470 + (i % 2) * 25); return `[${i}:a]aresample=44100,aformat=channel_layouts=stereo,volume=${(i % 2 ? 0.85 : 1).toFixed(2)},adelay=${d}|${d}[s${i}]`; });
  fl.push(`${steps.map((_, i) => `[s${i}]`).join('')}amix=inputs=${steps.length}:normalize=0,apad=pad_dur=0.5,aecho=0.8:0.5:50:0.15[a]`);
  ff([...ins, '-filter_complex', fl.join(';'), '-map', '[a]', wav('steps')]);
  level(wav('steps'), seOut('steps-wood'), -21);
}
{
  ff(['-i', path.join(SE, 'wind/Wind3.ogg'), '-af', 'aresample=44100,highpass=f=150,afade=t=in:d=0.15,afade=t=out:st=1.1:d=0.6', wav('gust')]);
  level(wav('gust'), seOut('gust'), -22);
  ff(['-i', path.join(SE, 'wind/Wind.ogg'), '-af', 'aresample=44100,highpass=f=120,afade=t=in:d=0.8,afade=t=out:st=4.6:d=2', wav('gustlong')]);
  level(wav('gustlong'), seOut('wind-gust-long'), -23);
}
['steps-wood-stairs', 'steps-snow', 'wind-whistle', 'heartbeat-slow', 'steps-wood', 'gust', 'wind-gust-long'].forEach(sePlace);

// ---- 環境音(輪にして小さく流し続ける) ----
const loop = (src, dst, X, target, pre = '') => {
  const L = dur(src);
  const pf = `aresample=44100,aformat=channel_layouts=stereo${pre ? ',' + pre : ''}`;
  ff(['-i', src, '-i', src, '-filter_complex', `[0:a]${pf},atrim=${X}:${L},asetpts=PTS-STARTPTS[a];[1:a]${pf},atrim=0:${X},asetpts=PTS-STARTPTS[b];[a][b]acrossfade=d=${X}:c1=tri:c2=tri[o]`, '-map', '[o]', wav('loop')]);
  level(wav('loop'), dst, target);
};
loop(path.join(SE, 'fireplace-sound-loop/fire.ogg'), path.join(OUT, 'nv-amb-fire.mp3'), 2.5, -30);
loop(path.join(SE, 'wind1/wind1.ogg'), path.join(OUT, 'nv-amb-wind-soft.mp3'), 3, -31, 'highpass=f=120');
// ステップ2(全場面): 場所ごとの録音の環境音
loop(path.join(SE, 'wind1/wind3.ogg'), path.join(OUT, 'nv-amb-wind.mp3'), 3, -29, 'highpass=f=100');
loop(path.join(SE, 'wind1/wind4.ogg'), path.join(OUT, 'nv-amb-blizzard.mp3'), 3, -27, 'asetrate=55125,aresample=44100,highpass=f=150');
loop(path.join(SE, 'wind1/wind2.ogg'), path.join(OUT, 'nv-amb-wall-wind.mp3'), 3, -31, 'lowpass=f=520');
loop(path.join(SE, 'wind1/wind5.ogg'), path.join(OUT, 'nv-amb-draft.mp3'), 3, -35, 'bandpass=f=900:width_type=q:w=1.6');
loop(path.join(SE, 'random-sfx/Hollow_Wind.ogg'), path.join(OUT, 'nv-amb-hollow.mp3'), 2, -32);
loop(path.join(SE, 'loopable-dungeon-ambience/dungeon_ambient_1_0.ogg'), path.join(OUT, 'nv-amb-dungeon.mp3'), 3, -33);
loop(path.join(SE, 'dripping-water-loop/atmosbasement.mp3_.ogg'), path.join(OUT, 'nv-amb-drip.mp3'), 2, -35);
loop(path.join(SE, '30-cc0-sfx-loops/water_boiling.ogg'), path.join(OUT, 'nv-amb-boil.mp3'), 1, -37);

// ---- 曲 ----
const song = (src, dst) => level(src, dst, -14, -1);
song(path.join(MU, 'snowfall/Snowfall_(Looped_ver.)_0.ogg'), path.join(OUT, 'bgm-nv-snowfall.mp3'));
song(path.join(MU, 'forgoten-tomb-ambience/Forgoten_tombs_1.mp3'), path.join(OUT, 'bgm-nv-forgotten-tombs.mp3'));
song(path.join(MU, 'insistent-background-loop/Insistent.ogg'), path.join(OUT, 'bgm-nv-insistent.mp3'));
song(path.join(MU, 'i-swear-i-saw-it-background-track/IswearIsawit_0.ogg'), path.join(OUT, 'bgm-nv-iswear.mp3'));
fs.rmSync(tmp, { recursive: true, force: true });
