#!/usr/bin/env node
// CHAIN SLIDE(r1209-017)を譜面へ入れる。今ある短い地上のなぞる帯を、短く急な CHAIN SLIDE に置き換える(ノーツ数・満点は変えない)。
//
//   node tools/mode/rhythm-chain-slide-add.js --song datte_sukidamon --diffs expert,master,hell            置き換えの案を出すだけ
//   node tools/mode/rhythm-chain-slide-add.js --song datte_sukidamon --diffs expert,master,hell --write    rhythm-mode.js の譜面の塊へ書く
//   … --skip 14.54,25.97   始まりがその秒の帯は置き換えない(押せない所ができる帯を外す)
//
// 社長の決めごと(台帳 2026-12-10 r1210-006 とその追記):
//   ・入れ方は今ある短いなぞる帯の置き換え。EXPERT 以上と HELL。ノーツの数・満点・始まりの時刻は変えない
//   ・急な角度は「帯の終わりの時刻を前へ縮め、0.3〜0.5秒の短い帯にして急にする」。離す判定の時刻は拍(16分)に合う所へ寄せる
//   ・普通のスライドとの違いが出ない(急にできない)帯は CHAIN SLIDE にせず、普通のスライドのまま残す
//   ・同じ時間に並ぶ2本は、そろえて同じ向きに急な斜めにする。急にできなければ、角度は元のまま CHAIN SLIDE にする
//     (台帳 r1210-014 訂正・社長「見分けはつくでしょ。いみあいのはなし」。もう片方の指で別の帯を押さえている帯も同じ扱い)
// 公開中の曲は社長が指示した曲だけ(書いたあと rhythm-released-chart-lock-check.js --update --reason "… 台帳「…」" が要る)。
// 書いたあと rhythm-overlap-reach-fix.js --write --song <曲> で、帯の途中に重なったタップなどを時刻を変えずに横へ寄せ、
// 手の決まり・重なりの検査を回す。
//
// 置き換える帯: 地上だけ・長さ 250〜1000ms・まだ CHAIN SLIDE でない物。
// 描き直し:
//   ・長さ: 始まりから 300〜500ms の、16分の拍の上(長い方から試す)。元より長くはしない
//   ・形: 1本の斜め(2点)。始まりのレーンは、前の 500ms のノーツから指が届く範囲で動かしてよい。動く向きは元の帯と同じ(まっすぐな帯は外側へ)
//   ・急さ: 横の速さが「普通のスライドの上限」より速く、CHAIN SLIDE の上限の9割以下(RHYTHM_CHAIN_SLIDE_MAX_LANE_SPEED)
//   ・ほかのノーツ: 同じ時間に押さえている帯(長押し・なぞる帯)と指1本分(FINGER_GAP_SUB)より近づかない。
//     帯の途中に来るタップ・フリックはここでは数えない(あとで直しの道具が寄せる)。終わりから 500ms 以内の次のノーツへ、快適な速さで届く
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
// --skip 14.54,25.97 … 始まりがその秒(±0.05秒)の帯は置き換えない(置き換えると親指2本で押せない所ができる帯を外す・2026-12-10 MAKE ROOM の HELL)
const SKIP = String(argOf('--skip') || '').split(',').map(Number).filter(Number.isFinite);
if (!SONG) { console.error('--song <曲id> が要る'); process.exit(2); }
const MARKER = rt0.RELEASED_MARKERS[SONG];
if (!MARKER) { console.error(`曲の目印が見つからない: ${SONG}`); process.exit(2); }
// 普通のスライドの横の速さの上限(譜面を作る道具の sweep。HELL は MASTER と同じ)
const NORMAL_SPEED = Object.freeze({ HARD: 6, EXPERT: 8, MASTER: 10, HELL: 10 });
const MIN_MS = 300, MAX_MS = 500;

const load = () => {
  const source = fs.readFileSync(RUNTIME, 'utf8'), ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(`${source}\nglobalThis.__x={RHYTHM_SONGS,RHYTHM_HELL_CHARTS,rhythmSongBeatGrid,rhythmBeatLineTime,rhythmChainSlideNodeTimes,RHYTHM_CHAIN_SLIDE_MAX_LANE_SPEED,rhythmSlideHasSky,`
    + `rhythmSlideExpectedLane,rhythmSlideWidthAt,rhythmSlideFittedLane,rhythmHoldSpanAt,RHYTHM_LANE_COUNT};`, ctx);
  return { source, ...ctx.__x };
};
const rt = load();
const spanAt = rt0.makeSpanAt(rt);
const song = rt.RHYTHM_SONGS.find(s => s.songId === SONG);
if (!song) { console.error(`曲が見つからない: ${SONG}`); process.exit(2); }
const grid = rt.rhythmSongBeatGrid(SONG);
const GAP = rt0.FINGER_GAP_SUB;
const center = sp => (sp[0] + sp[1]) / 2;
const isSingle = o => o.type === 'TAP' || o.type === 'FLICK';
const endOf = o => Number(o.endTimeMs) || o.timeMs;

// 16分の拍の時刻のうち、start+MIN_MS〜start+MAX_MS(元の終わりまで)にある物。長い方から
const endChoices = (start, oldEnd) => {
  const out = [], beat = Number(grid && grid.beatMs) || 0;
  if (beat > 50) {
    const step = beat / 4, k0 = Math.floor((start - grid.zeroMs) / step) - 2;
    for (let k = k0, n = 0; n < 400; k++, n++) { const t = Math.round(rt.rhythmBeatLineTime(grid, grid.zeroMs + k * step)); if (t > start + MAX_MS || t > oldEnd) break; if (t >= start + MIN_MS) out.push(t); }
  } else for (let t = start + MIN_MS; t <= Math.min(start + MAX_MS, oldEnd); t += 125) out.push(Math.round(t));
  return out.reverse();
};

// 組(同じ時間に並ぶ置き換えの対象)を短く急な斜めにする案。返すのは帯ごとの {end, points, speed, nodeMs} か null
const planGroup = (group, notes, diff) => {
  const D = diff.toUpperCase(), cap = rt.RHYTHM_CHAIN_SLIDE_MAX_LANE_SPEED[D] || 10, need = (NORMAL_SPEED[D] || 10) + .01;
  const fits = (n, l) => Math.abs(rt.rhythmSlideFittedLane(l, n.slidePoints[0].subLaneWidth) - l) < 1e-6;
  const starts = group.map(n => Number(n.slidePoints[0].lane)), ends = group.map(n => Number(n.slidePoints[n.slidePoints.length - 1].lane));
  const moved = ends.reduce((a, e, k) => a + (e - starts[k]), 0), midLane = (rt.RHYTHM_LANE_COUNT - 1) / 2, avg = starts.reduce((a, b) => a + b, 0) / starts.length;
  const dirs = moved > 0 ? [1, -1] : moved < 0 ? [-1, 1] : (avg < midLane ? [-1, 1] : [1, -1]);
  const inGroup = new Set(group), lead = group[0];
  const shifts = [0]; for (let d = .5; d <= rt.RHYTHM_LANE_COUNT; d += .5) shifts.push(d, -d);
  // 長さは組で同じ(始まりからの長さ)。組のどの帯の元の長さも超えない
  const lens = endChoices(lead.timeMs, lead.endTimeMs).map(t => t - lead.timeMs)
    .filter(len => group.every(n => n.timeMs + len <= n.endTimeMs));
  for (const len of lens) {
    const lenS = len / 1000, maxSpan = Math.floor(cap * .9 * lenS * 2) / 2, minSpan = Math.ceil(need * lenS * 2) / 2;
    for (let span = maxSpan; span >= minSpan; span -= .5) for (const dir of dirs) for (const sh of shifts) {
      const st = starts.map(a => a + sh);
      if (!group.every((n, k) => fits(n, st[k]) && fits(n, st[k] + dir * span))) continue;
      const cands = group.map((n, k) => { const w = n.slidePoints[0].subLaneWidth, e = n.timeMs + len;
        return { ...n, endTimeMs: e, lane: st[k], endLane: st[k] + dir * span, slidePoints: [{ timeMs: n.timeMs, lane: st[k], subLaneWidth: w }, { timeMs: e, lane: st[k] + dir * span, subLaneWidth: w }] }; });
      let ok = true;
      for (const [k, cand] of cands.entries()) {
        const note = group[k];
        // 前のノーツから始まりへ指が届く(始まりを動かしたときだけ)
        if (sh) for (const o of notes.filter(o => !inGroup.has(o) && o.timeMs < note.timeMs && endOf(o) >= note.timeMs - 500 && endOf(o) <= note.timeMs)) {
          const gapS = (note.timeMs - endOf(o)) / 1000, from = center(spanAt(o, endOf(o))) / 2;
          const dNew = Math.abs(st[k] - from), dOld = Math.abs(starts[k] - from);
          if (dNew > dOld && dNew > HAND_MODEL.laneSpeedComfort * gapS) { ok = false; break; }
        }
        // 帯が通る間、押さえている帯とぶつからない
        for (let t = note.timeMs; t <= cand.endTimeMs && ok; t += 10) {
          const me = spanAt(cand, t);
          for (const o of [...notes.filter(o => !inGroup.has(o) && !isSingle(o) && o.timeMs <= cand.endTimeMs && endOf(o) >= note.timeMs), ...cands.filter(c => c !== cand)]) {
            if (!(t >= o.timeMs && t <= endOf(o))) continue;
            const sp = spanAt(o, t);
            if (me[0] < sp[1] + GAP && sp[0] < me[1] + GAP) { ok = false; break; }
          }
        }
        // 終わりから次のノーツへ届く(帯の外のノーツ・500ms 以内)
        if (ok) for (const o of notes.filter(o => !inGroup.has(o) && o.timeMs > cand.endTimeMs && o.timeMs <= cand.endTimeMs + 500)) {
          const gapS = (o.timeMs - cand.endTimeMs) / 1000, to = center(spanAt(o, o.timeMs)) / 2;
          if (Math.abs(st[k] + dir * span - to) > HAND_MODEL.laneSpeedComfort * gapS) { ok = false; break; }
        }
        if (!ok) break;
      }
      if (!ok) continue;
      return cands.map((cand, k) => ({ end: cand.endTimeMs, points: cand.slidePoints.map(p => [p.timeMs, p.lane, p.subLaneWidth]), speed: span / lenS, len, nodeMs: rt.rhythmChainSlideNodeTimes(cand, grid) }));
    }
  }
  return null;
};

let source = rt.source, total = 0, made = 0;
for (const diff of DIFFS) {
  const D = diff.toUpperCase();
  const chart = D === 'HELL' ? (rt.RHYTHM_HELL_CHARTS || {})[SONG] : song.difficulties[D];
  if (!chart || !chart.notes || !chart.notes.length) { console.log(`${SONG} ${D}: 譜面が無い`); continue; }
  const notes = chart.notes;
  const cands = notes.filter(n => n.type === 'SLIDE' && !rt.rhythmSlideHasSky(n) && !Array.isArray(n.nodeMs) && n.endTimeMs - n.timeMs >= 250 && n.endTimeMs - n.timeMs <= 1000
    && !SKIP.some(sec => Math.abs(n.timeMs / 1000 - sec) <= 0.05));
  const rows = [], seen = new Set();
  for (const n of cands) {
    if (seen.has(n)) continue;
    const group = cands.filter(m => m.timeMs < n.endTimeMs && n.timeMs < m.endTimeMs);
    group.forEach(m => seen.add(m));
    const ps = planGroup(group, notes, diff);
    // 2本並び・もう片方の指で別の帯を押さえている帯は、急にできなくても角度は元のまま CHAIN SLIDE にする
    const inG = new Set(group), pair = group.length > 1 || group.some(m => notes.some(o => !inG.has(o) && !isSingle(o) && o.timeMs < m.endTimeMs && endOf(o) > m.timeMs));
    group.forEach((m, k) => rows.push({ n: m, pair, p: ps ? ps[k] : pair ? { keep: true, end: m.endTimeMs, speed: Math.abs(m.slidePoints[m.slidePoints.length - 1].lane - m.slidePoints[0].lane) / ((m.endTimeMs - m.timeMs) / 1000), len: m.endTimeMs - m.timeMs, nodeMs: rt.rhythmChainSlideNodeTimes(m, grid) } : null }));
  }
  const ok = rows.filter(r => r.p);
  console.log(`${SONG} ${D}: 候補 ${rows.length}本 → CHAIN SLIDE ${ok.length}本・普通のスライドのまま ${rows.length - ok.length}本(急さ ${NORMAL_SPEED[D]}より上〜${(rt.RHYTHM_CHAIN_SLIDE_MAX_LANE_SPEED[D] * .9).toFixed(1)} レーン/秒)`);
  for (const { n, p, pair } of rows) console.log(`  ${(n.timeMs / 1000).toFixed(2)}秒 ${n.endTimeMs - n.timeMs}ms${pair ? '(2本並び・片手が別の帯)' : ''} → ${p ? `${p.keep ? '角度は元のまま・' : ''}${p.len}ms・横の速さ ${p.speed.toFixed(1)} レーン/秒・節 ${p.nodeMs.length}` : '普通のスライドのまま'}`);
  total += rows.length; made += ok.length;
  if (!WRITE || !ok.length) continue;
  const marker = `${MARKER}-${diff}`, block = rt0.markerBlock(source, marker);
  if (!block) throw new Error(`譜面の塊が見つからない: ${marker}`);
  let body = block.body;
  for (const { n, p } of ok) {
    // 地上の帯 s(始,終,[[点…]],終点フリック?) と、HELL の S(始,終,[[時刻,レーン,幅,高さ,曲線]…],終点フリック,手)
    // 同じ時刻に始まって終わる帯が2本あることがある(地上と空中の2本並び)。点のレーン・太さ・高さ0で、この帯その物を選ぶ
    const re = new RegExp(`([sS])\\(${n.timeMs},${n.endTimeMs},(\\[\\[.*?\\]\\])((?:,[^,)\\[]+)*)\\)`, 'g');
    const same = q => { try { const a = JSON.parse(q); return a.length === n.slidePoints.length && a.every((v, i) => v[1] === n.slidePoints[i].lane && v[2] === n.slidePoints[i].subLaneWidth && !(v.length > 4 && v[3] > 0)); } catch { return false; } };
    const m = [...body.matchAll(re)].find(x => same(x[2]));
    if (!m) throw new Error(`帯が塊の中に見つからない: ${D} ${n.timeMs}`);
    const tail = m[3] ? m[3].split(',').slice(1) : [];
    const sky = m[1] === 'S';
    const ptsText = p.keep ? m[2] : JSON.stringify(sky ? p.points.map(([t, l, w]) => [t, l, w, 0, 0]) : p.points);
    // 急にした帯の終わりでは、弾く動きと帯を追う動きが見分けられないので、終点フリックは外す(rhythm-end-flick-swing-check.js)。角度が元のままの帯は残す
    const flick = !p.keep ? '0' : tail[0] && !['0', 'false', 'undefined'].includes(tail[0]) ? tail[0] : '0';
    const rest = sky ? `,${flick},${tail[1] || 'undefined'}` : `,${flick}`;
    body = body.replace(m[0], `${m[1]}(${n.timeMs},${p.end},${ptsText}${rest},${JSON.stringify(p.nodeMs)})`);
  }
  source = source.slice(0, block.from) + body + source.slice(block.to);
  console.log(`  → 書いた ${ok.length}本`);
}
console.log(`合わせて 候補 ${total}本 → CHAIN SLIDE ${made}本`);
if (WRITE) { fs.writeFileSync(RUNTIME, source); console.log('rhythm-mode.js へ書いた。node tools/build.js → rhythm-overlap-reach-fix.js --write --song → 錠の控えの更新 → 検査'); }
