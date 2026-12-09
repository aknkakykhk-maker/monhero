#!/usr/bin/env node
// CHAIN SLIDE(r1209-017)を譜面へ入れる。今ある短い地上のなぞる帯を CHAIN SLIDE に置き換える(ノーツ数・満点は変えない)。
//
//   node tools/mode/rhythm-chain-slide-add.js --song datte_sukidamon --diffs expert,master            置き換えの案を出すだけ
//   node tools/mode/rhythm-chain-slide-add.js --song datte_sukidamon --diffs expert,master --write    rhythm-mode.js の譜面の塊へ書く
//
// 社長の決めごと(台帳 2026-12-10 r1210-006): 入れ方は A(今ある短いなぞる帯を置き換える・急な角度に描き直す)。EXPERT 以上。
// 公開中の曲は社長が指示した曲だけ(書いたあと rhythm-released-chart-lock-check.js --update --reason "… 台帳「…」" が要る)。
//
// 置き換える帯: 地上だけ・長さ 250〜1000ms。すでに CHAIN SLIDE の帯は触らない。
// 描き直し: 始まりの時刻・レーン・太さ・終わりの時刻はそのまま。1本の斜め(2点)にし、横の速さを
//   その難易度の CHAIN SLIDE の上限(RHYTHM_CHAIN_SLIDE_MAX_LANE_SPEED)の9割まで上げる。動く向きは元の帯と同じ(まっすぐな帯は外側へ)。
//   次の所が出るなら、動く幅を 0.5 レーンずつ下げる(下げても無理なら、形は元のまま CHAIN SLIDE にする):
//   ・帯が通る間、ほかのノーツ(同じ時間に押さえている帯・その間に来るノーツ)と指1本分(FINGER_GAP_SUB)より近づく
//   ・帯の終わりから、500ms 以内に来る次のノーツへの指の移動が、元の形より遠くなり、しかも快適な速さ(HAND_MODEL.laneSpeedComfort)を超える
// 節: 16分音符ごと(rhythmChainSlideNodeTimes)。
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const RUNTIME = path.join(ROOT, 'monster-hero/data/rhythm-mode.js');
const { HAND_MODEL } = require('./rhythm-hand-model.js');
const rt0 = require('./rhythm-runtime-notes.js');
const args = process.argv.slice(2), argOf = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const SONG = argOf('--song'), DIFFS = String(argOf('--diffs') || 'expert,master').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
const WRITE = args.includes('--write');
if (!SONG) { console.error('--song <曲id> が要る'); process.exit(2); }
const MARKER = rt0.RELEASED_MARKERS[SONG];
if (!MARKER) { console.error(`曲の目印が見つからない: ${SONG}`); process.exit(2); }

const load = () => {
  const source = fs.readFileSync(RUNTIME, 'utf8'), ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(`${source}\nglobalThis.__x={RHYTHM_SONGS,rhythmSongBeatGrid,rhythmChainSlideNodeTimes,RHYTHM_CHAIN_SLIDE_MAX_LANE_SPEED,rhythmSlideHasSky,`
    + `rhythmSlideExpectedLane,rhythmSlideWidthAt,rhythmSlideFittedLane,rhythmHoldSpanAt,RHYTHM_LANE_COUNT,mhSlideV2};`, ctx);
  return { source, ...ctx.__x };
};
const rt = load();
const spanAt = rt0.makeSpanAt(rt);
const song = rt.RHYTHM_SONGS.find(s => s.songId === SONG);
if (!song) { console.error(`曲が見つからない: ${SONG}`); process.exit(2); }
const grid = rt.rhythmSongBeatGrid(SONG);
const GAP = rt0.FINGER_GAP_SUB;
const center = sp => (sp[0] + sp[1]) / 2;

// 1本の帯を描き直す案。返すのは {points, span, speed, nodeMs} か null
const plan = (note, notes, diff) => {
  const dur = (note.endTimeMs - note.timeMs) / 1000, w = note.slidePoints[0].subLaneWidth;
  const a = Number(note.slidePoints[0].lane), b = Number(note.slidePoints[note.slidePoints.length - 1].lane);
  const fitsLane = l => Math.abs(rt.rhythmSlideFittedLane(l, w) - l) < 1e-6;
  const cap = rt.RHYTHM_CHAIN_SLIDE_MAX_LANE_SPEED[diff.toUpperCase()] || 10;
  const maxSpan = Math.round(cap * .9 * dur * 2) / 2;
  const others = notes.filter(n => n !== note && n.timeMs <= note.endTimeMs + 500 && (Number(n.endTimeMs) || n.timeMs) >= note.timeMs - 50);
  const after = notes.filter(n => n !== note && n.timeMs > note.endTimeMs && n.timeMs <= note.endTimeMs + 500);
  const midLane = (rt.RHYTHM_LANE_COUNT - 1) / 2;
  const dirs = b > a ? [1, -1] : b < a ? [-1, 1] : (a < midLane ? [-1, 1] : [1, -1]);
  const oldEnd = spanAt(note, note.endTimeMs);
  for (const dir of dirs) for (let span = maxSpan; span >= .5; span -= .5) {
    const end = a + dir * span;
    if (!fitsLane(end)) continue;
    const cand = { ...note, lane: a, endLane: end, slidePoints: [{ timeMs: note.timeMs, lane: a, subLaneWidth: w }, { timeMs: note.endTimeMs, lane: end, subLaneWidth: w }] };
    let ok = true;
    // 帯が通る間、ほかのノーツと指1本分より近づかない
    for (let t = note.timeMs; t <= note.endTimeMs && ok; t += 15) {
      const me = spanAt(cand, t);
      for (const o of others) {
        const oEnd = Number(o.endTimeMs) || o.timeMs, active = o.type === 'TAP' || o.type === 'FLICK' ? Math.abs(o.timeMs - t) <= 7.5 : t >= o.timeMs && t <= oEnd;
        if (!active) continue;
        const sp = spanAt(o, Math.min(Math.max(t, o.timeMs), oEnd));
        if (me[0] < sp[1] + GAP && sp[0] < me[1] + GAP) { ok = false; break; }
      }
    }
    // 終わりから次のノーツへの指の移動
    if (ok) for (const o of after) {
      const gapS = (o.timeMs - note.endTimeMs) / 1000, to = center(spanAt(o, o.timeMs)) / 2;
      const dNew = Math.abs(center(spanAt(cand, note.endTimeMs)) / 2 - to), dOld = Math.abs(center(oldEnd) / 2 - to);
      if (dNew > dOld && dNew > HAND_MODEL.laneSpeedComfort * gapS) { ok = false; break; }
    }
    if (!ok) continue;
    const nodeMs = rt.rhythmChainSlideNodeTimes(cand, grid);
    return { points: [[note.timeMs, a, w], [note.endTimeMs, end, w]], span, speed: span / dur, nodeMs };
  }
  return null;
};
// 帯の横の速さ = 始まりから終わりまでの横の動き ÷ 長さ(曲がり目の一瞬の速さではなく、帯全体の傾き)
const oldSpeed = note => { const q = note.slidePoints; return Math.abs(q[q.length - 1].lane - q[0].lane) / ((note.endTimeMs - note.timeMs) / 1000); };

let source = rt.source, total = 0;
for (const diff of DIFFS) {
  const chart = song.difficulties[diff.toUpperCase()];
  const marker = `${MARKER}-${diff}`;
  if (!chart || !chart.notes.length) { console.log(`${diff}: 譜面が無い`); continue; }
  const notes = chart.notes;
  const cands = notes.filter(n => n.type === 'SLIDE' && !rt.rhythmSlideHasSky(n) && !Array.isArray(n.nodeMs) && n.endTimeMs - n.timeMs >= 250 && n.endTimeMs - n.timeMs <= 1000);
  const rows = [];
  for (const n of cands) {
    const p = plan(n, notes, diff);
    const keep = { points: n.slidePoints.map(q => [q.timeMs, q.lane, q.subLaneWidth, ...(q.ease ? [Math.max(0, rt0.SLIDE_EASE_CODES.indexOf(q.ease))] : [])]), span: null, speed: oldSpeed(n), nodeMs: rt.rhythmChainSlideNodeTimes(n, grid), kept: true };
    rows.push({ n, p: p && p.speed > oldSpeed(n) ? p : keep });
  }
  console.log(`${SONG} ${diff.toUpperCase()}: 置き換える帯 ${rows.length}本(上限 ${rt.RHYTHM_CHAIN_SLIDE_MAX_LANE_SPEED[diff.toUpperCase()]} レーン/秒)`);
  for (const { n, p } of rows) console.log(`  ${(n.timeMs / 1000).toFixed(2)}秒 ${n.endTimeMs - n.timeMs}ms 横の速さ ${oldSpeed(n).toFixed(1)} → ${p.speed.toFixed(1)} レーン/秒${p.kept ? '(形は元のまま)' : ''} 節 ${p.nodeMs.length}`);
  total += rows.length;
  if (!WRITE || !rows.length) continue;
  const block = rt0.markerBlock(source, marker);
  if (!block) throw new Error(`譜面の塊が見つからない: ${marker}`);
  let body = block.body, done = 0;
  for (const { n, p } of rows) {
    const re = new RegExp(`s\\(${n.timeMs},${n.endTimeMs},(\\[\\[.*?\\]\\])(?:,(\\w+))?\\)`);
    const m = body.match(re);
    if (!m) throw new Error(`帯が塊の中に見つからない: ${diff} ${n.timeMs}`);
    const endFlick = m[2] && m[2] !== '0' && m[2] !== 'false' && m[2] !== 'undefined' ? m[2] : '0';
    body = body.replace(m[0], `s(${n.timeMs},${n.endTimeMs},${JSON.stringify(p.points)},${endFlick},${JSON.stringify(p.nodeMs)})`);
    done++;
  }
  source = source.slice(0, block.from) + body + source.slice(block.to);
  console.log(`  → 書いた ${done}本`);
}
if (WRITE) { fs.writeFileSync(RUNTIME, source); console.log(`rhythm-mode.js へ書いた(合わせて ${total}本)。錠の控えの更新と検査を忘れずに`); }
