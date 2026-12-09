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
// --move-taps … 帯の途中に重なるタップ・フリックはぶつかりに数えない(あとで rhythm-overlap-reach-fix.js --write が時刻を変えずにレーンだけ寄せる)。
//   押さえている帯(長押し・なぞる帯)とのぶつかりと、終わりから次のノーツへの届き方は今までどおり見る(社長の答え 台帳 r1210-006 追記「まわりのノーツも動かして急な斜めに」)
const MOVE_TAPS = args.includes('--move-taps');
// --move-start … 帯の始まりのレーンも動かしてよい(前の 500ms のノーツから指が届く範囲・時刻は変えない)
const MOVE_START = args.includes('--move-start');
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

// 同じ時間に並ぶ帯の組(どれも置き換えの対象)を、同じ向き・同じ幅で平行に傾ける案。返すのは帯ごとの {points, span, speed, nodeMs} の配列か null。
// 1本だけの組はそのまま1本の斜め。組の外のノーツ(押さえている帯・終わりのあとのノーツ)は今までどおり見る
const planGroup = (group, notes, diff) => {
  const lead = group[0], dur = Math.min(...group.map(n => (n.endTimeMs - n.timeMs) / 1000));
  const cap = rt.RHYTHM_CHAIN_SLIDE_MAX_LANE_SPEED[diff.toUpperCase()] || 10;
  const maxSpan = Math.round(cap * .9 * dur * 2) / 2;
  const fits = (n, l) => Math.abs(rt.rhythmSlideFittedLane(l, n.slidePoints[0].subLaneWidth) - l) < 1e-6;
  const starts = group.map(n => Number(n.slidePoints[0].lane)), ends = group.map(n => Number(n.slidePoints[n.slidePoints.length - 1].lane));
  const moved = ends.reduce((a, e, k) => a + (e - starts[k]), 0), midLane = (rt.RHYTHM_LANE_COUNT - 1) / 2, avg = starts.reduce((a, b) => a + b, 0) / starts.length;
  const dirs = moved > 0 ? [1, -1] : moved < 0 ? [-1, 1] : (avg < midLane ? [-1, 1] : [1, -1]);
  const inGroup = new Set(group);
  const others = notes.filter(n => !inGroup.has(n) && n.timeMs <= lead.endTimeMs + 500 && (Number(n.endTimeMs) || n.timeMs) >= lead.timeMs - 50);
  // 両方の向きで、いちばん大きく動ける幅を選ぶ(同じ幅なら元の帯の向き)
  // 始まりのレーンも、組ごと同じだけずらしてよい(--move-start・ノーツの時刻は変えない)。前のノーツから指が届くかは下で見る
  const shifts = MOVE_START ? [0, .5, -.5, 1, -1, 1.5, -1.5, 2, -2, 2.5, -2.5, 3, -3, 3.5, -3.5, 4, -4, 4.5, -4.5, 5, -5] : [0];
  const tries = [];
  for (let span = maxSpan; span >= .5; span -= .5) for (const dir of dirs) for (const sh of shifts) tries.push([dir, span, sh]);
  for (const [dir, span, sh] of tries) {
    const st = starts.map(a => a + sh);
    if (!group.every((n, k) => fits(n, st[k]) && fits(n, st[k] + dir * span))) continue;
    if (sh && !group.every((n, k) => notes.filter(o => !inGroup.has(o) && o.timeMs < n.timeMs && o.timeMs >= n.timeMs - 500).every(o => {
      const gapS = (n.timeMs - (Number(o.endTimeMs) || o.timeMs)) / 1000, from = center(spanAt(o, Number(o.endTimeMs) || o.timeMs)) / 2;
      const dNew = Math.abs(st[k] - from), dOld = Math.abs(starts[k] - from);
      return !(dNew > dOld && dNew > HAND_MODEL.laneSpeedComfort * Math.max(0, gapS));
    }))) continue;
    const cands = group.map((n, k) => ({ ...n, lane: st[k], endLane: st[k] + dir * span,
      slidePoints: [{ timeMs: n.timeMs, lane: st[k], subLaneWidth: n.slidePoints[0].subLaneWidth }, { timeMs: n.endTimeMs, lane: st[k] + dir * span, subLaneWidth: n.slidePoints[0].subLaneWidth }] }));
    let ok = true;
    for (const [k, cand] of cands.entries()) {
      const note = group[k], oldEnd = spanAt(note, note.endTimeMs);
      for (let t = note.timeMs; t <= note.endTimeMs && ok; t += 15) {
        const me = spanAt(cand, t);
        for (const o of [...others, ...cands.filter(c => c !== cand)]) {
          const single = o.type === 'TAP' || o.type === 'FLICK';
          if (single && MOVE_TAPS) continue;
          const oEnd = Number(o.endTimeMs) || o.timeMs, active = single ? Math.abs(o.timeMs - t) <= 7.5 : t >= o.timeMs && t <= oEnd;
          if (!active) continue;
          const sp = spanAt(o, Math.min(Math.max(t, o.timeMs), oEnd));
          if (me[0] < sp[1] + GAP && sp[0] < me[1] + GAP) { ok = false; if (process.env.DBG) console.log('   ぶつかり', note.timeMs, dir, span, o.type); break; }
        }
      }
      if (ok) for (const o of notes.filter(n => !inGroup.has(n) && n.timeMs > note.endTimeMs && n.timeMs <= note.endTimeMs + 500)) {
        const gapS = (o.timeMs - note.endTimeMs) / 1000, to = center(spanAt(o, o.timeMs)) / 2;
        const dNew = Math.abs(center(spanAt(cand, note.endTimeMs)) / 2 - to), dOld = Math.abs(center(oldEnd) / 2 - to);
        if (dNew > dOld && dNew > HAND_MODEL.laneSpeedComfort * gapS) { ok = false; if (process.env.DBG) console.log('   届かない', note.timeMs, dir, span, o.type); break; }
      }
      if (!ok) break;
    }
    if (!ok) continue;
    return cands.map((cand, k) => ({ points: [[group[k].timeMs, st[k], group[k].slidePoints[0].subLaneWidth], [group[k].endTimeMs, st[k] + dir * span, group[k].slidePoints[0].subLaneWidth]],
      span, speed: span / ((group[k].endTimeMs - group[k].timeMs) / 1000), nodeMs: rt.rhythmChainSlideNodeTimes(cand, grid) }));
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
  const rows = [], seen = new Set();
  for (const n of cands) {
    if (seen.has(n)) continue;
    // 同じ時間に重なる置き換えの対象をまとめる(並んだ2本など)
    const group = cands.filter(m => m.timeMs < n.endTimeMs && n.timeMs < m.endTimeMs);
    group.forEach(m => seen.add(m));
    const ps = planGroup(group, notes, diff);
    group.forEach((m, k) => {
      const keep = { points: m.slidePoints.map(q => [q.timeMs, q.lane, q.subLaneWidth, ...(q.ease ? [Math.max(0, rt0.SLIDE_EASE_CODES.indexOf(q.ease))] : [])]), span: null, speed: oldSpeed(m), nodeMs: rt.rhythmChainSlideNodeTimes(m, grid), kept: true };
      rows.push({ n: m, p: ps && ps[k].speed > oldSpeed(m) ? ps[k] : keep });
    });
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
