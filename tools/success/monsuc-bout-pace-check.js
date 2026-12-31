#!/usr/bin/env node
// 試合の舞台が「描く・待つ・次の技の絵を作る」を決める所(56-monsuc-boutfx-stage.jsx の msxFxPacer)を、毎秒15〜144の時計で動かして確かめる。ブラウザは使わない
//   A 省電力の iPhone(毎秒30でそろった時計)を「遅い」と数えない・その時も次の技の絵を作る間がある / B 試合の中では上げず、次の試合で1段だけ戻す /
//   C とても遅い端末は、動いて約1秒で細かさを下げる段(段2)へ着く(揺れても) / ほか 止まりが1回あっただけでは下げない
'use strict';
const fs = require('fs'), path = require('path'); const src = fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts/56-monsuc-boutfx-stage.jsx'), 'utf8');
const a = src.indexOf('const MSX_FX_PACE = '), b = src.indexOf('const msxFxEngine = '); if (a < 0 || b < a) { console.log('NG: 描く間を決める所が見つからない'); process.exit(1); }
const load = () => new Function(`${src.slice(a, b)}; return { msxFxPacer, M: MSX_FX_PACE_AT, T: MSX_FX_PACE };`)();
let ng = 0; const check = (n, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!ok) ng++; };
const rnd = (() => { let r = 7; return () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; }; })();
// 試合1つぶん: 立つ1.2秒 → 動く2.2秒 をくり返す。iv(段, 何コマ目) = 次のコマまでのms。ready(T) = 次の技の絵が残っているか
const run = (X, iv, { sec = 20, t0 = 1000, ready = () => false, light = false } = {}) => {
  const P = X.msxFxPacer(t0, light); let T = t0, was = -1, i = 0, act = 0; const o = { P, draw: 0, make: 0, move: 0, drawMove: 0, at: {}, rise: false, end: 0 }; let pc = P.pace;
  while (T < t0 + sec * 1000) { const q = (T - t0) % 3400, row = Math.floor((T - t0) / 3400), mv = q > 1200, dt = iv(P.pace, i++), k = mv ? 1 : 2, r = P.step(T, k, ready(T - t0), row !== was); was = row; if (r === 'draw') { o.draw++; if (mv) o.drawMove++; } if (r === 'make') o.make++; if (mv) { o.move += dt; act += dt; } if (P.pace !== pc) { if (P.pace < pc) o.rise = true; pc = P.pace; o.at[pc] = act; } T += dt; }
  o.fps = o.drawMove / o.move * 1000; o.end = T; return o; };
const hz = (n) => () => 1000 / n, shake = (ms, w) => () => ms + (rnd() * 2 - 1) * w;
for (const n of [60, 90, 120, 144]) { const o = run(load(), hz(n)); check(`毎秒${n}の時計: 段0 のまま・動きは毎秒45〜73`, o.P.pace === 0 && o.fps >= 44 && o.fps <= 73, `段${o.P.pace} 毎秒${o.fps.toFixed(1)}`); }
{ const o = run(load(), hz(30)); check('A 毎秒30でそろった時計(省電力): 遅いと数えない', o.P.pace === 0, `段${o.P.pace} 毎秒${o.fps.toFixed(1)}`); const u = run(load(), shake(33.3, 1.5)); check('A 毎秒30の時計が少し揺れても同じ', u.P.pace === 0, `段${u.P.pace}`);
  for (const n of [30, 60, 120]) { const m = run(load(), hz(n), { ready: () => true }); check(`A 毎秒${n}: 次の技の絵を作る間が1秒に8回以上ある`, m.make / 20 >= 8 && m.drawMove > 0, `${(m.make / 20).toFixed(1)}回/秒・動き毎秒${m.fps.toFixed(1)}`); } }
for (const [n, f] of [['毎秒15', hz(15)], ['毎秒20', hz(20)], ['毎秒21で揺れる', shake(47, 12)], ['毎秒22で大きく揺れる', shake(45, 25)], ['毎秒24', hz(24)]]) { const o = run(load(), f); check(`C ${n}: 動いて1.3秒以内に段2`, o.P.pace === 2 && o.at[2] <= 1300, `段${o.P.pace} ${o.at[2] ? (o.at[2] / 1000).toFixed(2) : '-'}秒`); }
{ const o = run(load(), (p) => (p === 0 ? 27 + rnd() * 9 : 16.7)); check('描くと遅れる端末(毎秒31で揺れる)は段1で落ち着く', o.P.pace === 1, `段${o.P.pace}`); }
{ const o = run(load(), (p, i) => (i % 400 === 200 ? 450 : 16.7)); check('0.45秒の止まりが時々あるだけでは下げない', o.P.pace === 0, `段${o.P.pace}`); }
{ const X = load(); const one = run(X, hz(20)); check('B 試合の中では上げない', !one.rise && X.M.pace === 2); const soon = X.msxFxPacer(one.end + 100); check('B 下げてすぐの次(ビートクエストの次の技)では上げない', soon.pace === 2, `段${soon.pace}`);
  const n2 = run(X, hz(60), { t0: one.end + 60000 }); check('B 次の試合は1段だけ戻して試し、描けるならそのまま', n2.P.pace === 1, `段${n2.P.pace}`); const n3 = run(X, hz(60), { t0: n2.end + 60000 }); check('B その次の試合で段0 へ戻る', n3.P.pace === 0, `段${n3.P.pace}`);
  const Y = load(), y1 = run(Y, hz(20)), y2 = run(Y, hz(20), { t0: y1.end + 60000 }); check('B 戻して試しても遅ければ、動いて1.3秒以内に段2へ戻る', y2.P.pace === 2 && y2.at[2] <= 1300, `${(y2.at[2] / 1000).toFixed(2)}秒`); }
{ const X = load(); const o = run(X, hz(60), { light: true }); check('設定の「軽め」は、はじめから段2 で、ほかの試合へ残さない', o.P.pace === 2 && X.M.pace === 0); }
console.log(ng ? `NG ${ng}件` : 'OK: すべて'); process.exit(ng ? 1 : 0);
