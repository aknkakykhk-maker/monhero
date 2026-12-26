#!/usr/bin/env node
// 演奏の光(30-rhythm-light-pen.jsx の筆・30-rhythm-hit-light.jsx・30-rhythm-scene-light.jsx)を、画面を開かずに確かめる。
//
//   node tools/mode/rhythm-hit-light-check.js
//
// 本物の筆を、GL の命令だけ受け流す相手につないで動かし、GPU へ渡るはずの点を読む。
//   1. 種類(タップ・長押しの終わり・フリック3向き・空中・モンスター)× 判定5段 × 時刻 × 画面3つで、点の場所と色が全部まともか
//   2. 種類ごとに形の組が違うか / 判定が良いほど光が多いか
//   3. 光はかならず消えるか(決めた長さのあと、1つも描かない)
//   4. いちばん混んだ所でも、筆の入れ物からあふれないか
//   5. サビ: 表の区間でだけ光るか / 曲の終わり: どの段も描けて、あふれないか
//   6. 見比べの保存が無い・壊れているときは、公開の印のとおりか。公開の印は社長の合図まで切か
//   7. 筆が、自分の入り口(位置・色・濃さ)を開けて描き、前の描き手へ戻すか。入り口の番号が、ほかの描き手と重ならないか
//   8. 演出量「最小」で控えめになるか(形と、フリックの炎は残る)。「標準」以上では減らないか
//   9. ノーツを隠さないための決まり: サビの光が道の中(縁から内側)を塗らないか
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const P = path.join(__dirname, '../../monster-hero/src/parts'), COMMON = fs.readFileSync(path.join(__dirname, 'song-files/common.txt'), 'utf8');
const grab = (name, end = '\n};') => { const i = COMMON.indexOf('const ' + name + '='); if (i < 0) throw new Error(name + ' が見つからない'); return COMMON.slice(i, COMMON.indexOf(end, i) + end.length); };
const store = {}, ctx = { console, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
  rhythmNoteIsNodeBand: () => false, rhythmNoteIsSlide: n => n.type === 'SLIDE', rhythmNoteHasBody: n => n.type !== 'TAP', rhythmCelebrateTierOf: a => (!a ? null : a.allMarvelous ? 'am' : a.allExcellent ? 'ae' : a.fullCombo ? 'fc' : null),
  RHYTHM_NOTE_COLORS: { TAP: { mid: '#38bdf8', lo: '#0284c7' } }, RHYTHM_SONG_CLIMAX: { test: [[10000, 20000, 1], [40000, 50000, .7]] }, rhythmSongBeatGrid: () => ({ beatMs: 400, zeroMs: 0, bar: 4 }), rhythmBeatZeroAt: () => 0 };
vm.createContext(ctx);
const FLAGS = fs.readFileSync(path.join(P, '17-release-changelog-login-missions.jsx'), 'utf8'), flagLine = n => { const m = FLAGS.match(new RegExp(`^const ${n} = (true|false);$`, 'm')); if (!m || FLAGS.indexOf(m[0]) > FLAGS.indexOf('const RELEASE_FLAGS')) throw new Error(`${n} が RELEASE_FLAGS より前に無い(ヘルプが切り替わらない)`); return m[0]; };
vm.runInContext('"use strict";\n' + flagLine('RHYTHM_LIGHT_RELEASE') + '\n' + flagLine('RHYTHM_SCENE_LIGHT_RELEASE') + '\n' + grab('RHYTHM_JUDGMENT_COLORS', '});') + '\nconst rhythmJudgmentColor=j=>RHYTHM_JUDGMENT_COLORS[j]||"#e2e8f0";\n' + grab('RHYTHM_HIT_EFFECT_COLORS', ');') + '\nconst rhythmHitEffectColor=j=>RHYTHM_HIT_EFFECT_COLORS[j]||rhythmJudgmentColor(j);\n' + grab('rhythmFlickWisps') + '\n'
  + ['30-rhythm-light-pen.jsx', '30-rhythm-hit-light.jsx', '30-rhythm-scene-light.jsx'].map(f => fs.readFileSync(path.join(P, f), 'utf8')).join('\n')
  + '\nthis.X={rhythmCreateLightPen,rhythmCreateHitLight,rhythmCreateSceneLight,rhythmCreateFinaleLight,rhythmSceneLightState,rhythmLightWanted,RHYTHM_LIGHT_RELEASE,RHYTHM_SCENE_LIGHT_RELEASE,RHYTHM_FINALE_MS,rhythmFinaleTierOf,RHYTHM_FINALE_TITLES};', ctx);
const X = ctx.X; let bad = 0; const ng = m => { bad++; console.log('✗ ' + m); }, ok = m => console.log('✓ ' + m);

// 渡った点を読む筆。light … 点の濃さの合計(光の量のめやす)/ most … 1コマの点の最大 / shape … 使った形の名前
// open … 開いている入り口 / opened … 入り口を開けた回数 / touched … 触った入り口の番号 / back … 筆が前の描き手へ戻す時の呼び方
const penFor = where => {
  const r = { most: 0, light: 0, shape: {}, where, told: false, points: null, open: new Set(), opened: 0, touched: new Set(), index: false, draws: 0, back: null, calls: [] };
  const gl = new Proxy({}, { get: (o, k) => (k === 'getShaderParameter' || k === 'getProgramParameter' ? () => true : k === 'enableVertexAttribArray' ? i => { r.open.add(i); r.touched.add(i); r.opened++; } : k === 'disableVertexAttribArray' ? i => { r.open.delete(i); r.touched.add(i); } : k === 'vertexAttribPointer' || k === 'bindAttribLocation' ? (...a) => { r.touched.add(k === 'bindAttribLocation' ? a[1] : a[0]); } : k === 'bindBuffer' ? target => { if (target === 'ELEMENT') r.index = true; } : k === 'ELEMENT_ARRAY_BUFFER' ? 'ELEMENT' : k === 'drawElements' ? () => { r.draws++; if (r.open.size !== 3 || !r.index) r.shut = true; } : k === 'bufferData' ? (target, v) => { if (!v || !v.constructor || v.constructor.name !== 'Uint8Array') return; const f = new Float32Array(v.buffer, v.byteOffset, v.byteLength / 4), n = v.byteLength / 16; r.most = Math.max(r.most, n); r.points = { f, v, n };
    for (let i = 0; i < n; i++) { const x = f[i * 4], y = f[i * 4 + 1], g = f[i * 4 + 3]; r.light += v[i * 16 + 11] / 255 * g; if ((!Number.isFinite(x) || !Number.isFinite(y) || !(g >= 0 && g <= 1.01) || Math.abs(x) > 9000 || Math.abs(y) > 9000) && !r.told) { r.told = true; ng(`${r.where}: 点の場所か濃さがおかしい(${x}, ${y}, ${g})`); } } }
    : /^[A-Z][A-Z_0-9]+$/.test(String(k)) ? 1 : () => ({})) });
  const pen = X.rhythmCreateLightPen(gl, { lost: () => false, flush() {}, stencil() {}, view: () => [780, 1688], claim: f => { r.back = f; }, resume: () => r.calls.push('resume') }); pen.scale = 2;
  for (const k of ['beam', 'lens', 'ring', 'dot', 'needle', 'star', 'begin']) { const f = pen[k]; pen[k] = (...a) => { r.shape[k + (typeof a[0] === 'number' && k !== 'needle' && k !== 'star' ? a[0] : '')] = 1; return f(...a); }; }
  r.pen = pen; r.end = () => { const s = pen.stats(); if (s.dropped) ng(`${r.where}: 入れ物からあふれて描かなかった形が ${s.dropped} 個(最大 ${r.most} 点)`); return r; };
  return r;
};
const VIEWS = [['縦', 390, 844], ['横', 844, 390], ['小さい縦', 320, 568]];
const roadOf = (W, H, line, air) => { const c = {}; return (l, r, h) => { c.nl = Math.max(.076, l) * W; c.nr = Math.min(.924, r) * W; c.ny = line - air * h; const f = v => (.5 + (v - .5) * .15) * W; c.fl = f(Math.max(.076, l)); c.fr = f(Math.min(.924, r)); c.fy = -air * h * .15; return c; }; };
const sized = (look, W, H, full = true) => { const line = H * .8, air = H * .16; look.size(W, H, line, air, W * .848 / 6, 1, 0, roadOf(W, H, line, air), { still: false, full }); };
const KINDS = { タップ: {}, 長押しの終わり: { finish: true, tone: 'HOLD' }, フリック上: { flick: 'up' }, フリック左: { flick: 'left' }, フリック右: { flick: 'right' }, 空中: { sky: true, skyHeight: 1 }, モンスター: { big: true } };
const JUDGE = [['MARVELOUS', true], ['MARVELOUS', false], ['EXCELLENT', false], ['GREAT', false], ['GOOD', false], ['BAD', false]];
const amount = {}, shape = {};
for (const [view, W, H] of VIEWS) for (const [kind, o] of Object.entries(KINDS)) for (const [j, precise] of JUDGE) {
  const r = penFor(`${view} ${kind} ${j}${precise ? '(ぴったり)' : ''}`), L = X.rhythmCreateHitLight(r.pen); sized(L, W, H);
  L.push({ center: .4, width: .16, judgment: o.big ? '' : j, precise, ...o }, 0, false, 'far'); let last = -1;
  for (let t = 0; t <= 1400; t += 16.67) { const b = r.light; L.draw(t); r.pen.flush(); if (r.light > b) last = t; }
  r.end(); if (last < 0) ng(`${r.where}: 何も描かれない`); if (last > 920) ng(`${r.where}: 0.92秒たっても消えない`);
  if (view === '縦') { amount[kind + j + precise] = r.light; if (j === 'MARVELOUS' && !precise) shape[kind] = Object.keys(r.shape).sort().join(' '); }
}
{ const names = ['タップ', '長押しの終わり', 'フリック上', '空中', 'モンスター'], show = names.filter(k => k !== '長押しの終わり'), same = show.filter((k, i) => show.findIndex(q => shape[q] === shape[k]) !== i); same.length ? ng(`形の組が同じ種類がある: ${same.join('・')}`) : ok('種類ごとに、使う形の組が違う(長押しの終わりは、タップより高い柱と種類の色)');
  for (const k of ['タップ', '長押しの終わり', '空中']) { const v = JUDGE.slice(0, 5).map(([j, p]) => amount[k + j + p]); if (!(v[0] > v[1] && v[1] > v[2] && v[2] > v[3] && v[3] > v[4])) ng(`${k}: 判定が良いほど光が多い順になっていない(${v.map(x => x.toFixed(0)).join(' > ')})`); } if (!bad) ok('判定が良いほど、光が多い'); }
{ // 控えめな形(演出量「最小」): どの種類も、ふつうの形より光がはっきり少ない。形は残す(フリックの炎も出る。2026-11-02 社長「最小でもフリックの炎を出して」)
  const sum = (o, full) => { const r = penFor('控えめな形'), L = X.rhythmCreateHitLight(r.pen); let tongues = 0; const f = r.pen.tongue; r.pen.tongue = (...a) => { tongues++; return f(...a); }; sized(L, 390, 844, full); L.push({ center: .4, width: .16, judgment: o.big ? '' : 'MARVELOUS', precise: true, ...o }, 0, false, 'far'); for (let t = 16; t < 700; t += 16.7) { sized(L, 390, 844, full); L.draw(t); r.pen.flush(); } return { light: r.light, tongues }; };
  const weak = []; for (const [name, o] of Object.entries(KINDS)) { const a = sum(o, true), b = sum(o, false); if (!(b.light > 0 && b.light < a.light * .6)) ng(`控えめな形の光が多すぎる・無い: ${name}(ふつう ${a.light.toFixed(0)}・控えめ ${b.light.toFixed(0)})`); else weak.push(b.light / a.light); if (o.flick && !o.sky && !(b.tongues > 0)) ng(`控えめな形で、フリックの炎が出ない: ${name}`); }
  if (weak.length === Object.keys(KINDS).length) ok(`控えめな形(演出量「最小」)の光は、ふつうの形の ${Math.round(Math.min(...weak) * 100)}〜${Math.round(Math.max(...weak) * 100)}%。フリックの炎は残る`);
  const S = fs.readFileSync(path.join(P, '13-bgm-and-rhythm-settings.jsx'), 'utf8'), cut = (head, end) => { const i = S.indexOf(head); if (i < 0) throw new Error(`設定の部品に ${head} が無い`); return S.slice(i, S.indexOf(end, i) + end.length); }, box = vm.createContext({});
  vm.runInContext("const DEFAULT_RHYTHM_SETTINGS={effectAmount:'LIGHT'};" + ['const RHYTHM_EFFECT_LEVELS =', 'const rhythmFxPick =', 'const rhythmFxLight =', 'const rhythmFxOn ='].map(h => cut(h, ';\n')).join('') + cut('const rhythmTapLightOnly =', ')));\n') + cut('const rhythmFxLevel =', '\n};\n') + cut('const rhythmFxRenderOptions =', '\n};\n') + 'this.f=rhythmFxRenderOptions;', box);
  const want = [['最大', { effectAmount: 'NORMAL' }, false], ['多め', { effectAmount: 'LOW' }, false], ['標準', { effectAmount: 'LIGHT' }, false], ['最小', { effectAmount: 'MINIMAL' }, true], ['軽量でいつも出す', { effectAmount: 'LIGHT', lightweightMode: true, tapLight: 'ALWAYS' }, true], ['最小で大きさを自分で「大」', { effectAmount: 'MINIMAL', fx: { burst: 'L' } }, false]], wrong = want.filter(([, s, v]) => box.f(s).hitSoft !== v).map(([n]) => n);
  wrong.length ? ng(`控えめにする段がおかしい: ${wrong.join('・')}`) : ok('控えめになるのは「最小」と、軽量モードで「いつも出す」のときだけ(大きさを自分で選んだら、そのとおり)');
  /lightOptions\.full=!hitSoft&&!lightOptions\.still;/.test(COMMON) && /hitSoft=options\.hitSoft===true;/.test(COMMON) ? ok('描き手が、控えめにする印を受け取っている(端末の「動きを減らす」設定でも控えめ)') : ng('描き手が、控えめにする印(hitSoft・端末の「動きを減らす」)を受け取っていない'); }
{ // 筆の入り口(位置・色・濃さ)は、ほかの描き手が使わない 5〜7 番に置いて、開けたままにする(閉じていたり重なっていたりすると、光かノーツが丸ごと消える。2026-12-23 に早見で起きた)
  const r = penFor('入り口'), L = X.rhythmCreateHitLight(r.pen), made = r.opened; sized(L, 390, 844);
  for (let i = 0; i < 2; i++) { L.push({ center: .4, width: .16, judgment: 'MARVELOUS', precise: true }, 0, false, 'far'); L.draw(50); r.pen.flush(); if (r.back) { r.back(); r.back = null; } else ng('筆が、前の描き手へ戻す手順を渡していない'); }
  const own = [...r.touched].sort().join(), rest = COMMON.match(/(?:enableVertexAttribArray|disableVertexAttribArray|vertexAttribPointer|bindAttribLocation)\([^;]*?\)/g) || [], clash = rest.filter(s => /(?:Array|Pointer)\((?:prog,)?[5-7]\b|Location\(\w+,[5-7]\b/.test(s)).length + (COMMON.match(/i<([6-9]|1\d);i\+\+\)gl\.(?:en|dis)ableVertexAttribArray\(i\)/g) || []).length;
  if (own !== '5,6,7') ng(`筆が触る入り口は 5〜7 番だけのはず(${own})`); else if (clash) ng(`ほかの描き手が、筆の入り口(5〜7番)を使っている(${clash}か所)`); else if (/ELEMENT_ARRAY_BUFFER/.test(COMMON)) ng('ほかの描き手が、三角形の番号の入れ物を使っている(筆のつなぎが外れる)');
  else if (r.shut || r.draws < 2) ng('筆が、自分の入り口を開けずに描いている'); else if (r.opened !== made) ng('筆が、描くたびに入り口を開け直している'); else if (r.calls.join() !== 'resume,resume') ng('描いたあと、前の描き手へ戻っていない'); else ok('筆の入り口は 5〜7 番だけで、開けたまま描き、前の描き手へ戻す');
  r.pen.dispose(); r.open.size ? ng('筆を片付けたあと、入り口が開いたまま(ほかの描き手が描けなくなる)') : ok('筆を片付けると、入り口を閉じる'); }
{ // 空中の光は「道に沿う柱」(drawHits)と「手元で弾ける光」(空中の線を重ねたあとの drawSkyHits)に分けて描ける。地上の光は分けない
  const count = (hit, f) => { const r = penFor('空中の描き分け'), L = X.rhythmCreateHitLight(r.pen); sized(L, 390, 844); L.push(hit, 0, false, 'far'); f(L); const n = r.pen.count; r.pen.flush(); return n; };
  const air = { center: .4, width: .16, judgment: 'MARVELOUS', precise: true, sky: true, skyHeight: 1 }, ground = { center: .4, width: .16, judgment: 'MARVELOUS', precise: true };
  const all = count(air, L => L.draw(60)), beam = count(air, L => L.draw(60, true)), hand = count(air, L => L.drawSky(60)), g1 = count(ground, L => L.draw(60)), g2 = count(ground, L => L.draw(60, true)), g3 = count(ground, L => L.drawSky(60));
  beam > 0 && hand > 0 && beam + hand === all && g1 === g2 && g3 === 0 ? ok('空中の光は、柱と手元に過不足なく分かれる(線の後ろに隠れない)') : ng(`空中の光の分け方がおかしい(全部 ${all}・柱 ${beam}・手元 ${hand} / 地上 ${g1}・${g2}・${g3})`);
  /light\.look\.draw\(now,lateSky\)/.test(COMMON) && /if\(light\)\{const n=light\.look\.drawSky\(now\)/.test(COMMON) ? ok('描き手も、空中の手元の光を線のあとに回している') : ng('描き手が、空中の手元の光を線のあとに回していない(drawHits・drawSkyHits)'); }
{ // いちばん混んだ所: 同時に10個(うち4つフリック)+ モンスター + 押している柱6本 + 長押し4本
  const r = penFor('混んだ所'), L = X.rhythmCreateHitLight(r.pen); sized(L, 390, 844); for (let i = 0; i < 10; i++) L.push({ center: .1 + .08 * i, width: .16, judgment: 'MARVELOUS', precise: true, flick: i % 3 === 0 ? 'up' : '', finish: i % 3 === 1 }, i * 12, false, 'far'); L.push({ center: .5, width: .28, big: true }, 130, false, 'far');
  const pts = new Float32Array(18 * 3); for (let i = 0; i < 18; i++) { pts[i * 3] = 60 + i; pts[i * 3 + 1] = 673 - i * 32; pts[i * 3 + 2] = 52 - i * 1.8; }
  for (let t = 0; t < 1000; t += 16.67) { for (let i = 0; i < 6; i++) L.press(.08 + .14 * i, .22 + .14 * i, i % 2, 1); L.draw(t); for (let i = 0; i < 4; i++) { L.trace(pts, 18, 'HOLD', 1, t); L.hold(60 + i * 80, 673, 52, 120 + i * 40, 320, 'SLIDE', 1, 1, t); } r.pen.flush(); }
  r.end(); if (!bad) ok(`いちばん混んだ所でも、1コマに渡す点は最大 ${r.most}`); }
{ // サビ: 光る所と、道の中を塗らないこと(縁の線の太さぶんは許す)
  const r = penFor('サビ'), L = X.rhythmCreateSceneLight(r.pen), at = X.rhythmSceneLightState(), W = 390, H = 844, E = [166, 0, -5, 844, 224, 0, 395, 844], size = { W, H, line: 673, k: 1, edges: E }, seen = {}; let deep = 0, wave = 0, rush = 0, rushLast = 0, inward = 0, since = -1;
  // 入る時の金の光(幅60px以上の、縁から片側へ消える光)。左の縁なら左へ・右の縁なら右へだけ広がっているかを見る
  const side0 = r.pen.side; r.pen.side = (...a) => { const w = Math.max(Math.abs(a[2]), Math.abs(a[5])); if (w >= 60) { rush = Math.max(rush, a[6], a[7]); if (Math.max(a[6], a[7]) > .02) rushLast = Math.max(rushLast, since); if ((a[0] < W / 2) !== (a[2] < 0)) inward++; } return side0(...a); };
  for (let t = 7000; t < 22000; t += 16.67) { const s = at('test', t), b = r.light; since = s.since; r.points = null; L.draw(s, t, size, false); r.pen.flush(); const key = s.phase || (s.level > 0 ? '出る' : 'ふつう'); seen[key] = Math.max(seen[key] || 0, r.light - b);
    if (r.points && s.phase === 'high') for (let i = 0; i < r.points.n; i++) { const x = r.points.f[i * 4], y = r.points.f[i * 4 + 1], a = r.points.v[i * 16 + 11] * r.points.f[i * 4 + 3]; if (a < 12 || y < 0 || y > H) continue; const l = E[0] + (E[2] - E[0]) * y / H, q = E[4] + (E[6] - E[4]) * y / H; const d = Math.min(x - l, q - x); if (s.since < 1000 && d > 14) wave = Math.max(wave, a / 255); if (a >= 30) deep = Math.max(deep, d); } }
  r.end(); if (seen['ふつう'] || !seen.high || !seen.pre || !seen['出る']) ng(`サビの出入りがおかしい ${JSON.stringify(seen)}`); else ok('サビの直前・サビ・出る所だけで光る'); deep > 14 ? ng(`サビの光が、道の縁から ${deep.toFixed(0)}px 内側まで明るい`) : ok(`サビの光は、道の中を塗らない(縁から内側へ ${deep.toFixed(0)}px まで)`);
  // 2026-12-26 r1226-103: 道を横切る金の波はノーツと紛らわしいので、道の中には出さない
  wave > .05 ? ng(`サビに入る時の光が、道の中に出ている(濃さ ${wave.toFixed(2)})`) : inward ? ng('サビに入る時の金の光が、縁から道の中へ広がっている') : !(rush > .3) ? ng('サビに入る時の金の光が、縁の外に出ていない') : rushLast > 1000 ? ng(`サビに入る時の金の光が長すぎる(${rushLast.toFixed(0)}ms まで)`) : ok(`サビに入る時の金の光は、縁の外だけに1回(濃さ ${rush.toFixed(2)} まで・${rushLast.toFixed(0)}ms で消える)`); }
for (const tier of Object.keys(X.RHYTHM_FINALE_MS)) for (const [view, W, H] of VIEWS) for (const still of [false, true]) { const r = penFor(`曲の終わり ${tier} ${view}${still ? '(止めた形)' : ''}`), L = X.rhythmCreateFinaleLight(r.pen); for (let t = 0; t <= X.RHYTHM_FINALE_MS[tier]; t += 16.67) { L.draw(tier, t, { W, H, line: H * .8, k: 1, edges: [W * .4, 0, -5, H, W * .6, 0, W + 5, H] }, still); r.pen.flush(); } r.end(); if (r.most < 20) ng(`${r.where}: ほとんど何も描かれない`); }
if (!bad) ok('曲の終わりは、5段 × 画面3つ × 動く形と止めた形で描ける');
for (const v of [undefined, '', 'a', '{}', 'null']) { if (v === undefined) delete store.mh_rhythm_light_v1; else store.mh_rhythm_light_v1 = v; if (X.rhythmLightWanted('hit') !== X.RHYTHM_LIGHT_RELEASE || X.rhythmLightWanted('scene') !== X.RHYTHM_SCENE_LIGHT_RELEASE) ng(`保存が ${v} のとき、公開の印のとおりにならない`); }
for (const [v, h, s] of [['on', true, true], ['off', false, false], ['hit', true, false], ['scene', false, true]]) { store.mh_rhythm_light_v1 = v; if (X.rhythmLightWanted('hit') !== h || X.rhythmLightWanted('scene') !== s) ng(`保存 ${v} の読み方がちがう`); }
for (const [r, want] of [[null, 'clear'], [{ cleared: true }, 'clear'], [{ cleared: false }, 'fail'], [{ cleared: true, fullCombo: true }, 'fc'], [{ cleared: true, fullCombo: true, allExcellent: true, allMarvelous: true }, 'am']]) if (X.rhythmFinaleTierOf(r) !== want) ng(`終わりの段: ${JSON.stringify(r)} が ${X.rhythmFinaleTierOf(r)}(正しくは ${want})`);
if (!bad) ok(`見比べの保存・終わりの段の読み方(公開の印: 叩いた光 ${X.RHYTHM_LIGHT_RELEASE ? '入' : '切'}・サビと終わり ${X.RHYTHM_SCENE_LIGHT_RELEASE ? '入' : '切'})`);
console.log(bad ? `NG ${bad}件` : 'OK 演奏の光'); process.exit(bad ? 1 : 0);
