#!/usr/bin/env node
// HELL の譜面から、「空中のノーツと地上のノーツを取り違えやすい場面」を数える(2026-12-22 社長「空中と地上で3D効果があるからそれをどう視覚的にわかるようにするか」)。
//
//   node tools/mode/rhythm-sky-confuse-scan.js                    公開中の HELL 全曲の合計と、多い曲・多い20秒
//   node tools/mode/rhythm-sky-confuse-scan.js --song almagest    1曲だけ(場面を時刻つきで並べる)
//   --view 縦|横  --speed 6  --window 20(秒)  --top 12  --json <ファイル>
//
// 【なぜこう数えるか】
//   空中のノーツは、地上と同じ道を持ち上げた面の上を流れる。奥では2つの面が同じ高さに集まり、手前で離れる。
//   だから画面の上では、空中のノーツと「少しあとに叩く地上のノーツ」が、必ずどこかで同じ高さに並ぶ。
//   並んだ瞬間に見分けが付かないと、どちらの線で叩く物かを取り違える。並ぶ相手は譜面だけで決まるので、描かなくても数えられる。
// 【数える物】(置き場所の式は、ゲームの rhythmProjectTravelProgress・rhythmSkyLiftRatio をそのまま使う)
//   A 同じ列で重なる   … 空中の板と地上の板が、横も縦も重なる瞬間がある
//   B 線の上で並ぶ     … 空中の板を叩く瞬間、別の地上の板がちょうど空中の線の上を通っている(叩くのは片方だけ)
//   C 同時押し         … 同じ時刻に、空中と地上の両方を押す
//   D 帯の下をくぐる   … 空に上がっている空中スライドの帯の下を、地上の板が通る
//   どれも「叩くまで READ_MS 以内」に起きる物だけを数える(遠くで並ぶだけの物は数えない)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : d; };
const VIEW = arg('view', '縦'), SPEED = Number(arg('speed', 6)), WINDOW = Number(arg('window', 20)) * 1000, TOP = Number(arg('top', 12)), ONLY = arg('song', '');
const [W, H, LIFT] = VIEW === '横' ? [844, 390, .39] : [390, 844, .16];
const NOTE_H = 20, READ_MS = 700;

const context = { Object, Number, Math, JSON, Array, String, Date };
vm.runInNewContext(`${fs.readFileSync(path.join(ROOT, 'monster-hero/data/rhythm-mode.js'), 'utf8')}
;this.out={songs:RHYTHM_SONGS,hell:RHYTHM_HELL_CHARTS,line:RHYTHM_JUDGMENT_LINE_Y,liftOf:RHYTHM_SKY_LIFT,progress:rhythmProjectTravelProgress,lift:rhythmSkyLiftRatio,
  scale:rhythmProjectionScale,bound:rhythmProjectBoundary,lanes:RHYTHM_LANE_COUNT,skyAt:rhythmSlideSkyAt,laneAt:rhythmSlideExpectedLane,widthAt:rhythmSlideWidthAt,slideSky:rhythmSlideHasSky,range:typeof rhythmHoldSpanAt==='function'?rhythmHoldSpanAt:null};`, context);
const G = context.out; G.liftOf.ratio = LIFT;
const speeds = [7000, 6000, 5000, 4000, 3000, 2150, 1680, 1300, 1020, 800, 630, 500];
const at = Math.max(0, Math.min(10, Math.floor(SPEED - 1))), TRAVEL = speeds[at] + (speeds[at + 1] - speeds[at]) * (SPEED - 1 - at);
const LINE = G.line.ratio * H, SPAWN = -NOTE_H + NOTE_H / 2;
// 叩くまで tau ミリ秒のノーツの、地上の高さ(px)と、空中の高さ
const groundY = tau => SPAWN + G.progress(1 - tau / TRAVEL) * (LINE - SPAWN);
const skyY = (tau, h = 1) => { const y = groundY(tau); return y - H * G.lift(Math.min(1, y / H)) * h; };
const thick = y => NOTE_H * (.56 + .44 * G.scale(Math.max(0, Math.min(1, y / H))));
// 地上の板が、空中の線の高さを通る時の「叩くまでの残り時間」
let CROSS = 0; { const target = skyY(0); let lo = 0, hi = TRAVEL; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (groundY(m) > target) lo = m; else hi = m; } CROSS = (lo + hi) / 2; }

const spanOf = n => { const sub = Number.isFinite(n.subLane) ? n.subLane : n.lane * 2, w = Number(n.subLaneWidth) || 2; return [sub / 2, (sub + w) / 2]; };
const isSky = n => Number(n.skyHeight) > 0;
const overlap = (a, b) => Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0])) / Math.min(a[1] - a[0], b[1] - b[0]);

function scan(notes) {
  const sky = [], ground = [], slides = [], ev = [];
  for (const n of notes) {
    if (n.type === 'SLIDE') { if (G.slideSky(n)) slides.push(n); const lane = Number(n.slidePoints[0].lane), w = (Number(n.slidePoints[0].subLaneWidth) || 2) / 2, s = { t: n.timeMs, span: [lane + .5 - w / 2, lane + .5 + w / 2], h: G.skyAt(n, n.timeMs) }; (s.h >= .5 ? sky : ground).push(s); }
    else (isSky(n) ? sky : ground).push({ t: n.timeMs, span: spanOf(n), h: Number(n.skyHeight) || 0 });
  }
  ground.sort((a, b) => a.t - b.t); sky.sort((a, b) => a.t - b.t);
  for (const s of sky) {
    let a = false, b = false, c = false;
    for (const g of ground) {
      const d = g.t - s.t; if (d < -5) continue; if (d > CROSS + 90) break;
      if (d <= 5) { c = true; continue; }
      const same = overlap(s.span, g.span);
      // 空中を叩くまでの残り tau を 0 から READ_MS まで動かし、縦に重なる瞬間があるか
      if (same >= .3 && !a) for (let tau = 0; tau <= READ_MS; tau += 10) { const ys = skyY(tau, s.h), yg = groundY(tau + d); if (Math.abs(ys - yg) < (thick(ys) + thick(yg)) * .5 * .8) { a = true; break; } }
      if (!b && Math.abs(groundY(d) - skyY(0, s.h)) < NOTE_H * .5) b = true;
    }
    if (a) ev.push({ t: s.t, k: 'A' }); if (b) ev.push({ t: s.t, k: 'B' }); if (c) ev.push({ t: s.t, k: 'C' });
  }
  // 帯の下をくぐる: 地上の板が奥から来るあいだに、空の帯の画面の高さと重なるか
  for (const g of ground) {
    let hit = false;
    for (const n of slides) {
      if (hit) break; if (n.endTimeMs < g.t - 1200 || n.timeMs > g.t + 400) continue;
      for (let tau = 0; tau <= READ_MS && !hit; tau += 40) {
        const now = g.t - tau, yg = groundY(tau);
        for (let u = Math.max(now, n.timeMs); u <= Math.min(n.endTimeMs, now + 900); u += 40) {
          const h = G.skyAt(n, u); if (h < .5) continue;
          if (Math.abs(skyY(u - now, h) - yg) > NOTE_H * .7) continue;
          const lane = G.laneAt(n, u) + .5, w = G.widthAt(n, u) / 2 / 2;
          if (overlap([lane - w, lane + w], g.span) >= .3) { hit = true; break; }
        }
      }
    }
    if (hit) ev.push({ t: g.t, k: 'D' });
  }
  ev.sort((a, b) => a.t - b.t);
  const n = { A: 0, B: 0, C: 0, D: 0 }; for (const e of ev) n[e.k]++;
  // いちばん混む区間
  let best = { n: 0, from: 0 }, j = 0; for (let i = 0; i < ev.length; i++) { while (ev[i].t - ev[j].t > WINDOW) j++; if (i - j + 1 > best.n) { const w = { A: 0, B: 0, C: 0, D: 0 }; for (let k = j; k <= i; k++) w[ev[k].k]++; best = { n: i - j + 1, from: ev[j].t, kinds: w }; } }
  return { n, total: ev.length, sky: sky.length, slides: slides.length, ground: ground.length, notes: notes.length, best, ev };
}

const names = new Map(G.songs.map(s => [s.songId, s.displayName])), rows = [];
for (const [id, chart] of Object.entries(G.hell)) { if (!names.has(id) || (ONLY && id !== ONLY)) continue; const notes = chart.notes; if (!notes.some(n => isSky(n) || (n.slidePoints && G.slideSky(n)))) continue; rows.push({ id, name: names.get(id), level: chart.level, ...scan(notes) }); }
const mmss = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
const sum = k => rows.reduce((a, r) => a + r.n[k], 0), skies = rows.reduce((a, r) => a + r.sky, 0), grounds = rows.reduce((a, r) => a + r.ground, 0);
console.log(`公開中の HELL ${rows.length}曲・${VIEW}・ノーツの速さ ${SPEED}(流れる時間 ${Math.round(TRAVEL)}ms)・地上の板が空中の線を通るのは叩く ${Math.round(CROSS)}ms 前`);
console.log(`空中の板 ${skies}枚のうち  A 同じ列で重なる ${sum('A')}(${(sum('A') / skies * 100).toFixed(0)}%) / B 線の上で並ぶ ${sum('B')}(${(sum('B') / skies * 100).toFixed(0)}%) / C 同時押し ${sum('C')}(${(sum('C') / skies * 100).toFixed(0)}%)`);
console.log(`地上の板 ${grounds}枚のうち  D 帯の下をくぐる ${sum('D')}(${(sum('D') / grounds * 100).toFixed(0)}%)`);
rows.sort((a, b) => b.best.n - a.best.n);
console.log(`\nいちばん混む${WINDOW / 1000}秒が多い曲`);
for (const r of rows.slice(0, TOP)) console.log(`  ${r.name}(${r.id}) Lv.${r.level} ${mmss(r.best.from)}〜 ${r.best.n}回 A${r.best.kinds.A} B${r.best.kinds.B} C${r.best.kinds.C} D${r.best.kinds.D} ｜ 曲全体 A${r.n.A} B${r.n.B} C${r.n.C} D${r.n.D}・空中 ${r.sky}/${r.notes}`);
if (ONLY && rows[0]) console.log(rows[0].ev.map(e => `${(e.t / 1000).toFixed(2)}${e.k}`).join(' '));
if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify(rows.map(({ ev, ...r }) => r)));
