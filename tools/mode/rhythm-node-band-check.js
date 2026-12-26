#!/usr/bin/env node
// CHAIN SLIDE(節つきの帯・2026-12-09 r1209-017・社長の決定)を見張る。
//
//   node tools/mode/rhythm-node-band-check.js
//
// 見ること:
//   ・譜面の SLIDE に nodeMs を書くと、その節がその帯の刻みになる(拍の刻みは置かない・始まりと終わりの前後40ms には置かない・重ねない)
//   ・節の段階は指と帯の中心の距離で MARVELOUS → EXCELLENT → GREAT → GOOD(許し幅の外は GOOD)
//   ・節の置き方の目安: 16分音符ごと・70ms より詰めない・始まりと終わりの前後40ms には置かない
//   ・色: ノーツの色の4組すべてに NODE(群青・r1210-047)がある。帯・頭の板・終わりの横棒が NODE の色。紫の区切りの線は描かない
//   ・節の音はタップ音のセットの end(playClear)を段階で鳴らす。刻みの電子音(playTick)は節つきの帯では鳴らさない
//   ・公開中の曲の譜面には足さない(rhythm-mode.js に nodeMs: を書いた譜面が無い)
//   ・デバッグの試しは保存しない(globalThis の MH_NODE_BAND_PROTO だけ)
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const data = read('monster-hero/data/rhythm-mode.js'), play = read('monster-hero/src/parts/30-rhythm-play.jsx');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const grab = (src, from, end = '\n};') => { const i = src.indexOf(from), j = src.indexOf(end, i); return i >= 0 && j > i ? src.slice(i, j + end.length) : ''; };
const constLine = (src, name) => { const m = src.match(new RegExp(`const ${name}=[^\\n]*`)); return m ? m[0] : ''; };

// ===== 節の時刻 =====
const tickSrc = ['RHYTHM_COMBO_TICK_EDGE_MS', 'RHYTHM_COMBO_TICK_MIN_GAP_MS', 'RHYTHM_COMBO_TICK_MIN_STEP_MS', 'RHYTHM_COMBO_TICK_FALLBACK_MS', 'RHYTHM_COMBO_TICK_DIVISION'].map(n => constLine(data, n)).join('\n')
  + '\n' + constLine(data, 'rhythmChartDifficultyId') // SINGULARITY は HELL の刻み
  + '\n' + constLine(data, 'rhythmBeatLineTime') + '\n' + grab(data, 'const rhythmSlideBendTimes=') + '\n' + grab(data, 'const rhythmComboTickTimes=');
const T = new Function('rhythmBeatCurveAt', 'rhythmSlideHasSky', `${tickSrc}\nreturn rhythmComboTickTimes;`)(() => 0, n => !!n.sky);
const grid = { beatMs: 500, zeroMs: 0, splices: [], curve: [] };
const band = { type: 'SLIDE', timeMs: 1000, endTimeMs: 3000, slidePoints: [{ timeMs: 1000, lane: 0 }, { timeMs: 3000, lane: 3 }], nodeMs: [2400, 1500, 1500, 1020, 2990, 2000] };
const nodes = T(band, grid, 'MASTER');
check('節がその帯の刻みになる(拍の刻みは置かない・並べ替え・重ねない)', JSON.stringify(nodes) === JSON.stringify([1500, 2000, 2400]), JSON.stringify(nodes));
check('節の無い帯は今までどおりの刻み', T({ ...band, nodeMs: undefined }, grid, 'MASTER').length === 7);
check('空中の段のある帯は節を使わない', T({ ...band, sky: true }, grid, 'MASTER').length === 7);

const chainSrc = constLine(data, 'RHYTHM_CHAIN_SLIDE_NODE_MIN_MS') + '\n' + grab(data, 'const rhythmChainSlideNodeTimes=');
const CH = new Function('RHYTHM_COMBO_TICK_EDGE_MS', 'rhythmBeatLineTime', `${chainSrc}\nreturn rhythmChainSlideNodeTimes;`)(40, (g, t) => t);
const c150 = CH({ timeMs: 1000, endTimeMs: 1800 }, { beatMs: 400, zeroMs: 0 });
check('節の目安は16分音符ごと(BPM150 で 100ms)', JSON.stringify(c150) === JSON.stringify([1100, 1200, 1300, 1400, 1500, 1600, 1700]), JSON.stringify(c150));
const c200 = CH({ timeMs: 1000, endTimeMs: 1800 }, { beatMs: 260, zeroMs: 0 });
check('70ms より詰まる速い曲は1段粗く(BPM230 の16分 65ms → 130ms)', c200.every((t, i) => !i || t - c200[i - 1] >= 70) && c200.length === 5, JSON.stringify(c200));

// ===== 急な角度(社長「普通のスライドより急角度が出るように」) =====
const speedLine = constLine(data, 'RHYTHM_CHAIN_SLIDE_MAX_LANE_SPEED');
const CHAIN_SPEED = new Function(`${speedLine}\nreturn RHYTHM_CHAIN_SLIDE_MAX_LANE_SPEED;`)();
const gen = fs.readFileSync(path.join(ROOT, 'tools/mode/rhythm-chart-v3-generate.js'), 'utf8');
const sweepSpeeds = [...gen.matchAll(/sweep:Object\.freeze\(\{[^}]*maxLaneSpeed:(\d+)/g)].map(m => Number(m[1]));
const hand = require(path.join(ROOT, 'tools/mode/rhythm-hand-model.js'));
const limit = (hand.HAND_MODEL || hand).laneSpeedLimit;
check('CHAIN SLIDE の横の速さの上限は普通のスライドより大きく、指の限界の9割まで', sweepSpeeds.length >= 3 && CHAIN_SPEED.HARD > sweepSpeeds[0] && CHAIN_SPEED.EXPERT > sweepSpeeds[1] && CHAIN_SPEED.MASTER > sweepSpeeds[2] && CHAIN_SPEED.HELL > Math.max(...sweepSpeeds) && Math.max(...Object.values(CHAIN_SPEED)) <= limit * .9,
  `普通 ${sweepSpeeds.join('/')}・CHAIN ${CHAIN_SPEED.HARD}/${CHAIN_SPEED.EXPERT}/${CHAIN_SPEED.MASTER}・限界 ${limit}`);
check('急な帯は指が少し遅れても帯の上と見る(空中のスライドと同じ考え)', /rhythmNoteIsNodeBand\(session\.note\)\?rhythmSlideExpectedLane\(session\.note,chartNow-RHYTHM_CHAIN_SLIDE_FINGER_LAG_MS\)/.test(data));

// ===== 節の段階 =====
const gradeSrc = constLine(data, 'RHYTHM_NODE_GRADE_RATIOS') + '\n' + constLine(data, 'rhythmNodeGradeOf');
const G = new Function(`${gradeSrc}\nreturn rhythmNodeGradeOf;`)();
const grades = [0, .3, .5, .7, .95, 3, Infinity, NaN].map(G);
check('段階は MARVELOUS → EXCELLENT → GREAT → GOOD(外は GOOD)', JSON.stringify(grades) === JSON.stringify(['MARVELOUS', 'MARVELOUS', 'EXCELLENT', 'GREAT', 'GOOD', 'GOOD', 'GOOD', 'GOOD']), JSON.stringify(grades));
check('指の距離は節つきの帯だけで測る', /if\(rhythmNoteIsNodeBand\(session\.note\)\)\{[\s\S]{0,200}session\.nodeRatio=/.test(data));
check('外れて通った節は MISS', /if\(nodeBand\)rhythmNodeGradePush\(note,'MISS'\)/.test(data));

// ===== 色・描き方 =====
const palettes = grab(data, 'const RHYTHM_NOTE_PALETTES=Object.freeze({', '\n});');
const nodeCount = (palettes.match(/\bNODE: Object\.freeze\(\{[^}]*label:'群青'/g) || []).length;
check('ノーツの色の4組すべてに NODE(群青)がある', nodeCount === 4, `${nodeCount}組`);
check('頭の板・終わりの横棒が NODE の色', /if\(rhythmNoteIsNodeBand\(note\)\)return HEADS\.NODE;/.test(data) && /rhythmNoteIsNodeBand\(note\)\?RHYTHM_NOTE_COLORS\.NODE/.test(data) && /rhythmNoteIsNodeBand\(note\)\?'NODE'/.test(data));
check('帯は NODE の色で塗り、紫の区切りの線は描かない', /o\.nodeBand=true;o\.slideRgb=RHYTHM_NOTE_COLORS\.NODE\.rgb;/.test(data) && /opts\.skySlideRgb\|\|opts\.nodeBand\?null:geo\.checkpoints/.test(data) && /!opts\.skySlideRgb&&!opts\.nodeBand&&band\.hasLines/.test(data));
check('節の印を重ねる(帯を GPU で描くときも)', /if\(o\.nodeBand&&o\.pop===null\)\{if\(o\.nodeSteps\)drawNodeSteps\(note,geo,o\);else drawNodeMarks\(geo,o\);\}/.test(data) && /out\.nodeLines=rhythmSlideCheckpointLines\(/.test(data));

// ===== 称号(台帳 社長「節も判定に入れる」) =====
const setText = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx'), 'utf8');
const achSrc = grab(setText, 'const rhythmResultAchievements = ', '\n};');
const ACH = new Function('RHYTHM_JUDGMENT_IDS', `${achSrc}\nreturn rhythmResultAchievements;`)(['MARVELOUS', 'EXCELLENT', 'GREAT', 'GOOD', 'BAD', 'MISS']);
const allM = { MARVELOUS: 10 };
check('節が MARVELOUS より下なら ALL MARVELOUS は付かない(ALL EXCELLENT は付く)', (a => !a.allMarvelous && a.allExcellent && a.fullCombo)(ACH(allM, 10, 0, { marv: 1, exc: 0 })));
check('節が GREAT 以下なら ALL EXCELLENT も付かない(フルコンボは付く)', (a => !a.allMarvelous && !a.allExcellent && a.fullCombo)(ACH(allM, 10, 0, { marv: 1, exc: 1 })));
check('節を渡さない呼び出しは今までどおり', (a => a.allMarvelous && a.allExcellent && a.fullCombo)(ACH(allM, 10, 0)));
check('演奏画面は節の数を称号へ渡す(帯の表示と結果の2か所)', (play.match(/rhythmResultAchievements\(run\.counts,chart\.totalNotes,run\.tickRules\?run\.tickMiss:0,\{marv:run\.nodeBelowMarv,exc:run\.nodeBelowExc\}\)/g) || []).length === 2);

// ===== 音・点数 =====
check('節の音はタップ音のセットの end(playClear)を段階で鳴らす', /RHYTHM_NOTE_SE_RUNTIME\.playClear\(g\)/.test(play));
check('節つきの帯では刻みの電子音(playTick)を鳴らさない', /if\(!nodeBand\)RHYTHM_NOTE_SE_RUNTIME\.playTick\(slide\)/.test(play));
check('MARVELOUS より下の節は点を少し減らす(ノーツの点の割合と同じ)', /run\.nodeLoss=\(Number\(run\.nodeLoss\)\|\|0\)\+\(1-/.test(play) && /tickJust:run\.tickJust-\(Number\(run\.nodeLoss\)\|\|0\)/.test(play));

// ===== 公開中の曲・保存 =====
// 譜面の CHAIN SLIDE: 社長が指示した曲だけ(台帳 r1210-006・r1210-013・r1210-014。新曲 MAKE ROOM は r1210-035「チェインの特性うまくいかして作ってね」)。長さ・横の速さの上限・節の置き方を見る
const vmod = require('vm'), ctxR = { console };
vmod.createContext(ctxR);
vmod.runInContext(`${data}\nglobalThis.__x={RHYTHM_SONGS,RHYTHM_HELL_CHARTS,rhythmSongBeatGrid,rhythmChainSlideNodeTimes,RHYTHM_CHAIN_SLIDE_MAX_LANE_SPEED,rhythmSlideHasSky};`, ctxR);
const X = ctxR.__x, ALLOWED = new Set(['datte_sukidamon', 'matane_no_atode', 'make_room']);
// 譜面を作る道具が CHAIN SLIDE を置いた曲(曲の一覧に chainSlide を書いた曲・Rev.47・2026-12-10)も入れてよい
{
  const reg = JSON.parse(fs.readFileSync(path.join(__dirname, 'authoring/rhythm-song-registry.json'), 'utf8')).songs || {};
  const tracks = require('./rhythm-runtime-notes.js').RELEASED_TRACKS || {};
  for (const [songId, track] of Object.entries(tracks)) if (reg[track] && reg[track].chainSlide) ALLOWED.add(songId);
  for (const [track, entry] of Object.entries(reg)) if (entry && entry.chainSlide) ALLOWED.add(track);
}
const charts = [];
for (const s of X.RHYTHM_SONGS) for (const [d, ch] of Object.entries(s.difficulties || {})) if (ch && Array.isArray(ch.notes)) charts.push([s.songId, d, ch]);
for (const [id, ch] of Object.entries(X.RHYTHM_HELL_CHARTS || {})) if (ch && Array.isArray(ch.notes)) charts.push([id, 'HELL', ch]);
const chained = charts.map(([id, d, ch]) => [id, d, ch.notes.filter(n => Array.isArray(n.nodeMs))]).filter(([, , l]) => l.length);
check('CHAIN SLIDE は社長が指示した曲(だって、すきだもん…・「またね」のあとで)と、曲の一覧に chainSlide を書いた曲だけ', chained.every(([id]) => ALLOWED.has(id)), chained.map(([id, d, l]) => `${id}/${d} ${l.length}本`).join('・'));
const segSpeed = n => { const q = n.slidePoints; let m = 0; for (let i = 1; i < q.length; i++) { const dt = (q[i].timeMs - q[i - 1].timeMs) / 1000; if (dt > 0) m = Math.max(m, Math.abs(q[i].lane - q[i - 1].lane) / dt); } return m; };
// ゲームは帯の押し始めを半レーン単位の範囲で受ける。1.833 のような始まりは、真上を押しても取れずに MISS になる(2026-12-26 さよならの前に の HELL で3本)
const offStart = charts.flatMap(([id, d, ch]) => ch.notes.filter(n => n.type === 'SLIDE' && Math.abs(n.slidePoints[0].lane * 2 - Math.round(n.slidePoints[0].lane * 2)) > 1e-6).map(n => `${id}/${d} ${n.timeMs} ${n.slidePoints[0].lane}レーン`));
check('なぞる帯の始まりは半レーンの位置(それ以外は押しても取れない)', offStart.length === 0, offStart.slice(0, 4).join(' / '));
const bad = [];
for (const [id, d, l] of chained) for (const n of l) {
  const len = n.endTimeMs - n.timeMs, two = n.slidePoints.length === 2;
  if (len < 250 || len > 1000) bad.push(`${id}/${d} ${n.timeMs} 長さ ${len}ms`);
  if (X.rhythmSlideHasSky(n)) bad.push(`${id}/${d} ${n.timeMs} 空中`);
  // 描き直した急な帯(2点の斜め)は CHAIN SLIDE の上限まで。角度は元のままの帯は元の形のまま
  if (two && segSpeed(n) > (X.RHYTHM_CHAIN_SLIDE_MAX_LANE_SPEED[d] || 10) + 1e-6) bad.push(`${id}/${d} ${n.timeMs} 横の速さ ${segSpeed(n).toFixed(1)}`);
  const want = X.rhythmChainSlideNodeTimes(n, X.rhythmSongBeatGrid(id));
  if (JSON.stringify(want) !== JSON.stringify([...n.nodeMs])) bad.push(`${id}/${d} ${n.timeMs} 節が16分の置き方と違う`);
}
check('譜面の CHAIN SLIDE: 地上・長さ 0.25〜1秒・急な帯は上限まで・節は16分の置き方', bad.length === 0, bad.slice(0, 4).join(' / '));
check('デバッグの試しは保存しない(globalThis だけ)', /const RHYTHM_NODE_BAND_PROTO=Object\.freeze\(\{on:\(\)=>typeof globalThis!=='undefined'&&\(globalThis\.MH_NODE_BAND_PROTO===true\|\|globalThis\.MH_NODE_BAND_PROTO==='steep'\),/.test(data) && !/mh_node_band/.test(data + play));

console.log(failed ? `\n${failed}件NG` : '\nすべてOK');
process.exit(failed ? 1 : 0);
