#!/usr/bin/env node
// 見やすい視点が「見た目だけ」を変えているかを確かめる(2026-12-22)。
//
//   node tools/mode/rhythm-clear-view-check.js [--root <見る版の置き場>]
//
// 【なぜ要るか】
//   社長「今のバランスでみやすくなんだよな」「上下の間はもう設定でいじれるし」。見やすくする手当てが、道の形・ノーツの位置・空中の高さ・判定・点まで動かすと、別の遊びになる。
// 【見る物】
//   1 入口(rhythmPlayView) … 印も切り替えも入っていなければ今までと同じ。入なら空中のある譜面だけで、傾きと視点の動きは止まる。空中の無い譜面とクラシックは変わらない。読めない値は切
//   2 空中の面の形 … 道の形・区切り・空中の線の高さは今の月蝕と同じ。変わるのは手前の断面の厚みだけ
//   3 設定の見せ方 … 見やすい視点と SINGULARITY の印が両方とも入の時だけ「月蝕」と「クラシック」の2つになり、視点演出も出ない(片方だけ・試している端末では今までどおり)。「月蝕（固定）」を選んでいた人は「月蝕」として見せ、保存の値は変えない
//   4 演奏画面(縦・横) … 同じ瞬間のノーツの位置・幅・ひし形の高さ・判定・点が、月蝕（固定）と同じ。空中の無い譜面は、道とノーツの画面が1画素も変わらない
// Playwright が無い環境では 4 を SKIP。
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const HERE = path.resolve(__dirname, '../..'), at = process.argv.indexOf('--root'), ROOT = at > 0 ? path.resolve(process.argv[at + 1]) : HERE;
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const KEY = 'mh_rhythm_easy_view_proto_v1';

// 1) と 2) は、演奏コードと画面の部品から関数を取り出して、そのまま呼ぶ
const file = path.join(ROOT, 'monster-hero/data/rhythm-mode.js'); if (!fs.existsSync(file)) { console.log('✗ data/rhythm-mode.js が無い(先に node tools/build.js)'); process.exit(1); }
const play = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/30-rhythm-play.jsx'), 'utf8'), body = require('@babel/parser').parse(play, { sourceType: 'script', plugins: ['jsx'] }).program.body;
const names = ['RHYTHM_ECLIPSE_FRONT', 'RHYTHM_CLEAR_DECK', 'rhythmSkyPlane', 'rhythmSkyLineX', 'RHYTHM_SKY_COVER_DIM', 'rhythmStackColors', 'rhythmSkyCoverShape'];
const code = names.map(n => { const s = body.find(x => (x.type === 'FunctionDeclaration' && x.id.name === n) || (x.type === 'VariableDeclaration' && x.declarations[0].id.name === n)); return s ? play.slice(s.start, s.end) : ''; }).join('\n');
const box = {}, storage = { getItem: k => { if (box.broken) throw new Error('読めない'); return k in box ? box[k] : null; }, setItem() {}, removeItem() {} };
const ctx = { Object, Number, Math, JSON, Array, String, Date, Map, Set, WeakMap, Float32Array, Float64Array, Uint8Array, Uint16Array, Int32Array, Promise, console: { log() {}, warn() {}, error() {} }, setTimeout, clearTimeout, performance, localStorage: storage };
vm.runInNewContext(`${fs.readFileSync(file, 'utf8')}\n;var RHYTHM_SKY_LANE_LOOK={id:'em'};${code}\n;this.o={view:typeof rhythmPlayView==='function'?rhythmPlayView:null,release:typeof RHYTHM_CLEAR_VIEW_RELEASE==='undefined'?null:RHYTHM_CLEAR_VIEW_RELEASE,move:rhythmEclipseCanMove,look:rhythmEclipseViewOn,plane:rhythmSkyPlane,cover:rhythmSkyCoverShape,front:RHYTHM_ECLIPSE_FRONT,deck:typeof RHYTHM_CLEAR_DECK==='undefined'?null:RHYTHM_CLEAR_DECK,line:RHYTHM_JUDGMENT_LINE_Y,lift:RHYTHM_SKY_LIFT}`, ctx);
const G = ctx.o;
if (!G.view || !G.deck) { console.log('✗ 見やすい視点の入口(rhythmPlayView / RHYTHM_CLEAR_DECK)が無い版'); process.exit(1); }
const S0 = { laneStyle: 'ECLIPSE', eclipseView: true }, same = (a, b) => a.tilt === b.tilt && a.view === b.view && a.clear === b.clear, see = v => `傾き${v.tilt ? '入' : '切'}・視点${v.view ? '入' : '切'}・手がかり${v.clear ? '入' : '切'}`;
const NONE = { tilt: false, view: false, clear: false }, TODAY = s => ({ tilt: G.move(s), view: G.look(s), clear: false });
for (const [name, s] of [['月蝕', { laneStyle: 'ECLIPSE' }], ['月蝕+視点の動き', S0], ['月蝕（固定）', { laneStyle: 'ECLIPSE_STILL' }]]) {
  delete box[KEY]; const off = G.view({ settings: s, hasSky: true });
  check(`入口: ${name}・切り替えが無い → ${G.release ? '見やすい視点(公開済み)' : '今までと同じ'}`, same(off, G.release ? { tilt: false, view: false, clear: true } : TODAY(s)), see(off));
  box[KEY] = 'on'; const on = G.view({ settings: s, hasSky: true }), ground = G.view({ settings: s, hasSky: false });
  check(`入口: ${name}・入 → 道は止まり、手がかりが付く`, same(on, { tilt: false, view: false, clear: true }), see(on));
  check(`入口: ${name}・入でも、空中の無い譜面では何もしない`, same(ground, NONE), see(ground));
}
{ const v = G.view({ settings: { laneStyle: 'CLASSIC' }, hasSky: true }); check('入口: クラシックは、入でも何も変わらない', same(v, NONE), see(v)); }
if (!G.release) { for (const bad of ['1', 'true', 'ON', '']) { box[KEY] = bad; const v = G.view({ settings: S0, hasSky: true }); if (!same(v, TODAY(S0))) check(`入口: 決めていない値「${bad}」は切`, false, see(v)); } box.broken = true; const v = G.view({ settings: S0, hasSky: true }); check('入口: 決めていない値・読めない端末では切', same(v, TODAY(S0)), see(v)); box.broken = false; }
for (const [tag, line, lift] of [['縦', .88, .16], ['横', .795, .39]]) {
  G.line.set(line); G.lift.ratio = lift; const a = G.plane(true, false), b = G.plane(true, true), pick = p => JSON.stringify([p.poly, p.leftEdge, p.rightEdge, p.dividers, p.pane, p.bars, p.front, p.markers, p.floor]);
  check(`面の形(${tag}): 道の形・区切り・空中の線の高さは、今の月蝕と同じ`, pick(a) === pick(b));
  check(`面の形(${tag}): 手前の断面だけが厚い(空中と地上の線の間の4分の1まで)`, b.depth > a.depth * 1.2 && b.depth < (line - b.front.y / 100) * 100 * .25, `${a.depth.toFixed(2)}% → ${b.depth.toFixed(2)}%`);
  const ca = G.cover(a), cb = G.cover(b);
  check(`重ね直し(${tag}): 空中の線・目盛りは月蝕と同じ値で、断面の色だけが違う`, ca.front === G.front && ['edge', 'lines', 'mark', 'chevron'].every(k => cb.front[k] === G.front[k]) && cb.front.rim === G.deck.rim && JSON.stringify(ca.line) === JSON.stringify(cb.line));
  check(`重ね直し(${tag}): 月蝕に見やすい視点の影が混ざらない`, !ca.shade && !ca.clear && !!cb.shade && cb.clear === true);
}

// 3) 設定の見せ方(演奏の設定と鑑賞の設定の両方が rhythmLaneStyleView を読む)。「月蝕（固定）」と「視点演出」が消えるのは、見やすい視点と SINGULARITY の印が両方とも入の時だけ
{
  const config = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx'), 'utf8'), screens = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/29-rhythm-screens.jsx'), 'utf8');
  const top = config.slice(0, config.indexOf('const emptyRhythmBestRecord')), tree = require('@babel/parser').parse(config, { sourceType: 'script', plugins: ['jsx'] }).program.body;
  const part = ['RHYTHM_LANE_STYLE_CHOICES', 'rhythmLaneStyleTrimmed', 'rhythmLaneStyleView'].map(n => { const d = tree.find(x => x.type === 'VariableDeclaration' && x.declarations[0].id.name === n); return d ? config.slice(d.start, d.end) : ''; }).join('\n');
  const O = vm.runInContext(`${top};({play:normalizeRhythmSettings,watch:normalizeRhythmViewOptions})`, ctx), kept = { laneStyle: 'ECLIPSE_STILL', eclipseView: true };
  // clear・sing … 2つの印(null は、まだその印が無い版)。trial … デバッグの切り替えで試している端末
  for (const [name, clear, sing, trial] of [['どちらの印も切', false, null, false], ['デバッグの切り替えで試している', false, null, true], ['見やすい視点だけ公開', true, null, true], ['見やすい視点だけ公開(SINGULARITY の印は切)', true, false, true], ['SINGULARITY だけ公開', false, true, false], ['両方とも公開', true, true, true]]) {
    const view = vm.runInNewContext(`const RHYTHM_CLEAR_VIEW_RELEASE=${clear};const RELEASE_FLAGS={${sing === null ? '' : `rhythmSingularity:${sing}`}};const rhythmClearViewActive=()=>${trial};${part};rhythmLaneStyleView`), trim = clear && sing === true;
    const v = view('ECLIPSE'), ids = v.choices.map(c => c[0]).join('・');
    check(`設定: ${name} → ${trim ? '描画方式は「月蝕」と「クラシック」だけ・視点演出は出さない' : '今までと同じ'}`, ids === (trim ? 'ECLIPSE・CLASSIC' : 'ECLIPSE・ECLIPSE_STILL・CLASSIC') && v.moves === !trim && view('ECLIPSE_STILL').shown === (trim ? 'ECLIPSE' : 'ECLIPSE_STILL'), ids);
  }
  check('設定: 「月蝕（固定）」を選んでいた人の保存の値は、書き換わらない', [O.play(kept), O.watch(kept)].every(x => x.laneStyle === 'ECLIPSE_STILL' && x.eclipseView === true));
  check('設定: 演奏と鑑賞の両方が、同じ見せ方を読む', (screens.match(/rhythmLaneStyleView\(/g) || []).length === 2 && !/RHYTHM_LANE_STYLE_CHOICES/.test(screens) && (screens.match(/lane\.moves&&/g) || []).length === 2);
}

// 4) 演奏画面。時計を止めて同じ瞬間まで進め、月蝕（固定）と突き合わせる
let P; try { P = require('./lib/rhythm-play-session'); require(path.join(HERE, 'tools/node_modules/playwright')); } catch { console.log('SKIP playwright が無いので、演奏画面は見ない'); process.exit(failed ? 1 : 0); }
const sharp = require(path.join(HERE, 'tools/node_modules/sharp')), FROM = 45000, STEPS = 60;
async function open(view, diff, clear) {
  const p = await P.openPlay({ song: 'deinos_phainein', diff, view, from: FROM, lead: 700, raster: true, step: true, dpr: 2, root: ROOT, settings: { autoEffectDown: false, laneStyle: 'ECLIPSE_STILL' }, storage: clear ? { [KEY]: 'on' } : {} });
  try {
    const { page } = p; await page.evaluate(ms => window.__mhStep.start(ms), FROM);
    // 上の帯(点数・曲の進みのゲージ)は隠す。ゲージの伸びは本物の時計で動くので、同じ設定どうしでも数画素ゆれる
    await page.addStyleTag({ content: '[data-rhythm-hud],[data-rhythm-hud] *,[data-rhythm-song-clock],[data-rhythm-song-clock] *{visibility:hidden!important}' });
    const heads = await page.evaluate(async steps => {
      const R = RHYTHM_CANVAS_RENDERER, draw = R.drawNote.bind(R), all = []; let now = [];
      R.drawNote = (n, g, o) => { if (g.head) now.push([n.index, g.head.cx, g.head.cy, g.head.w, rhythmNoteIsSlide(n) || n.type === 'HOLD' ? '帯' : Number(n.skyHeight) > 0 ? '空中' : '地上', !!o.pressed || o.pop != null || !!o.monster]); return draw(n, g, o); };
      for (let i = 0; i < steps; i++) { now = []; await window.__mhStep.frame(1000 / 60); if (i % 5 === 4) all.push(now); }
      return all;
    }, STEPS);
    const shot = await sharp(await page.screenshot({ type: 'png', scale: 'device', animations: 'disabled' })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const state = await page.evaluate(() => { const r = window.__mhTestHooks.__mhPerfRun(), d = r.notes.filter(n => n._rhythmFinalJudgment), a = document.querySelector('[data-rhythm-play-area]').getBoundingClientRect(); return { judged: d.map(n => n._rhythmFinalJudgment).join(','), score: r.score, combo: r.combo, floor: !!document.querySelector('[data-clear-floor]'), x: a.left, y: a.top }; });
    return { heads, shot, state, errors: p.errors };
  } finally { await p.browser.close(); }
}
// SINGULARITY(道が大きく動く段)。専用の視点が道を動かしているあいだ、手がかりが付いたままで、床の影が道と同じ箱・同じ変形で動くか
async function openSingular(clear) {
  const song = 'deinos_phainein', best = JSON.stringify({ [song]: Object.fromEntries(['EASY', 'NORMAL', 'HARD', 'EXPERT', 'MASTER', 'HELL'].map(d => [d, { bestScore: 900000, maxCombo: 10, played: true, clear: true }])) });
  const p = await P.openPlay({ song, diff: 'SINGULARITY', view: '縦', from: 50000, lead: 700, raster: true, step: true, dpr: 1, root: ROOT, settings: { autoEffectDown: false }, storage: { mh_rhythm_singularity_preview_v1: '1', mh_rhythm_singularity_notice_v1: '1', mh_rhythm_best_v1: best, ...(clear ? { [KEY]: 'on' } : {}) } });
  try {
    await p.page.evaluate(ms => window.__mhStep.start(ms), 50000);
    const seen = await p.page.evaluate(async () => {
      const out = []; for (let i = 0; i < 240; i++) { await window.__mhStep.frame(1000 / 60); if (i % 12 !== 11) continue; const rig = document.querySelector('[data-eclipse-rig="back"]'), floor = document.querySelector('[data-clear-floor]'), lane = rig && rig.querySelector('[data-rhythm-lane-svg]'); out.push({ rig: rig ? rig.style.transform : '', lane: lane ? lane.style.transform : '', floor: floor ? floor.style.transform : null, inside: !!(rig && floor && rig.contains(floor)) }); }
      return out;
    });
    const state = await p.page.evaluate(() => { const r = window.__mhTestHooks.__mhPerfRun(), d = r.notes.filter(n => n._rhythmFinalJudgment); return { judged: d.map(n => n._rhythmFinalJudgment).join(','), score: r.score }; });
    return { seen, state, errors: p.errors };
  } finally { await p.browser.close(); }
}
// ひし形の高さ: 板の真ん中の列で、いちばん白い所から上下へ白が続く範囲の真ん中(板の上の面の白や光の筋を混ぜないため、続いている所だけを見る)
const mark = (r, h) => {
  const { data, info } = r.shot, x = Math.round((r.state.x + h[1]) * 2), c = Math.round((r.state.y + h[2]) * 2); if (c < 12 || c > info.height - 13) return NaN;
  const white = y => { const k = (y * info.width + x) * 3; return Math.min(data[k], data[k + 1], data[k + 2]); };
  let y0 = c; for (let y = c - 2; y <= c + 2; y++) if (white(y) > white(y0)) y0 = y;
  const top = white(y0); if (top < 120) return NaN; let a = y0, b = y0; while (y0 - a < 10 && white(a - 1) > top * .72) a--; while (b - y0 < 10 && white(b + 1) > top * .72) b++; return (a + b) / 4;
};
(async () => {
  const jobs = [['縦', 'HELL', false], ['縦', 'HELL', true], ['横', 'HELL', false], ['横', 'HELL', true], ['縦', 'EXPERT', false], ['縦', 'EXPERT', true]], got = []; let next = 0;
  await Promise.all([0, 1, 2].map(async () => { while (next < jobs.length) { const i = next++; got[i] = await open(...jobs[i]); } }));
  for (const [k, tag] of [[0, '縦'], [2, '横']]) {
    const a = got[k], b = got[k + 1], flat = r => JSON.stringify(r.heads.map(f => f.map(h => h.slice(0, 4))));
    check(`${tag}: 見やすい視点で描かれている(比べる相手は月蝕（固定）)`, b.state.floor && !a.state.floor && !a.errors.length && !b.errors.length, [...a.errors, ...b.errors].slice(0, 1).join(''));
    check(`${tag}: 同じ瞬間のノーツの位置と幅が、1つも変わらない`, flat(a) === flat(b), `${a.heads.reduce((n, f) => n + f.length, 0)}個`);
    check(`${tag}: 判定と点が同じ`, a.state.judged === b.state.judged && a.state.score === b.state.score && a.state.combo === b.state.combo && a.state.score > 0, `判定 ${a.state.judged.split(',').length}・点 ${a.state.score} → ${b.state.score}`);
    const last = a.heads[a.heads.length - 1], free = last.filter(h => !h[5] && h[4] !== '帯' && h[3] > 16 && !last.some(q => q !== h && Math.abs(q[2] - h[2]) < 16 && Math.abs(q[1] - h[1]) < (q[3] + h[3]) / 2));
    const gaps = free.map(h => [h[4], mark(b, h) - mark(a, h)]).filter(v => Number.isFinite(v[1])), worst = gaps.reduce((m, v) => Math.max(m, Math.abs(v[1])), 0);
    check(`${tag}: ひし形(押す位置の目印)の高さが、月蝕と同じ`, gaps.some(v => v[0] === '空中') && gaps.some(v => v[0] === '地上') && worst <= .5, `${gaps.length}個・いちばん大きいずれ ${worst.toFixed(2)}px`);
  }
  const a = got[4], b = got[5]; let diff = 0; const box = [1e9, 1e9, -1, -1]; for (let i = 0; i < a.shot.data.length; i++) if (a.shot.data[i] !== b.shot.data[i]) { diff++; const q = (i / 3) | 0, x = q % a.shot.info.width, y = (q / a.shot.info.width) | 0; box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }
  check('空中の無い譜面(EXPERT): 入にしても、道とノーツの画面が1画素も変わらない', diff === 0 && !b.state.floor && a.state.score > 0, `違う値 ${diff}${diff ? `(${box.map(v => v / 2).join(',')} の中)` : ''}・点 ${a.state.score}`);
  {
    const [off, on] = await Promise.all([openSingular(false), openSingular(true)]), moved = on.seen.filter(s => s.rig && s.rig !== 'none' && !/^matrix\(1, 0, 0, 1, 0, 0\)$/.test(s.rig)).length, errors = [...off.errors, ...on.errors];
    check('SINGULARITY: 道が動いているあいだも手がかりが付き、床の影が道と同じ箱・同じ変形で動く', on.seen.length === 20 && moved >= 5 && on.seen.every(s => s.inside && s.floor === s.lane) && off.seen.every(s => s.floor === null) && !errors.length, `道が動いていたのは ${moved}/${on.seen.length}回${errors.length ? `・エラー ${errors[0]}` : ''}`);
    check('SINGULARITY: 判定と点が、切と同じ', off.state.judged === on.state.judged && off.state.score === on.state.score && on.state.score > 0, `判定 ${off.state.judged.split(',').length}・点 ${off.state.score} → ${on.state.score}`);
  }
  console.log(failed ? `✗ ${failed}件` : '✓ 見やすい視点は、見た目だけを変えている: OK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error('✗ 検査を回せなかった:', e && e.stack || e); process.exit(1); });
