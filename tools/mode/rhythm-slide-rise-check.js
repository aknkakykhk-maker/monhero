#!/usr/bin/env node
// 見やすい視点で、地上から空中へ上がる・下りるスライドの坂が「色が無くても坂と分かり、帯はくすまない」ことを確かめる(2026-12-23)。
//
//   node tools/mode/rhythm-slide-rise-check.js [--root <見る版の置き場>]        MH_RISE=soft|bold で、試作の2案のどちらを見るか(既定 bold)
//
// 【なぜ要るか】
//   社長「地上から空中が色以外でわからないね」。坂の手がかり(厚み・折れ目・台や影・ふちの下をくぐる重なり)は、どれか1つ抜けても画面はふつうに動くので、見た目でしか気づけない。
//   逆に、坂を暗くして目立たせると、帯が濁って道に沈む(社長「この綺麗さで進める」)。両方を数字で見張る。
// 【見る物】
//   1 坂の数え方(rhythmSlideRamps) … 同じ向きに続く分と、80ミリ秒までの平らは1つの坂。地上だけのスライドには坂が無い
//   2 演奏画面(縦・横) … ①上り始め・上り切り・床に着く所の折れ目が、白黒でも別の面に見え、上がる坂は折れ目の先、下がる坂は折れ目の手前が明るい(向きが逆) ②坂の帯の見えやすさは月蝕（固定）の8割以上 ③坂の帯の色は月蝕（固定）と同じ(くすまない)
//     ④空中の線のすぐ下のふちの所では、坂がふちの後ろに隠れる(ふちを重ね直すのは坂の幅だけ。コマごとに広がっていかない)
//   3 2D の描き方(WebGL が使えない端末・マルチの観戦) … 坂の帯の色が WebGL と同じ
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const HERE = path.resolve(__dirname, '../..'), at = process.argv.indexOf('--root'), ROOT = at > 0 ? path.resolve(process.argv[at + 1]) : HERE;
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const done = () => { console.log(failed ? `✗ ${failed}件` : '✓ 坂のスライドの見え方: OK'); process.exit(failed ? 1 : 0); };

// 1) 坂の数え方
const file = path.join(ROOT, 'monster-hero/data/rhythm-mode.js'); if (!fs.existsSync(file)) { console.log('✗ data/rhythm-mode.js が無い(先に node tools/build.js)'); process.exit(1); }
const ctx = { Object, Number, Math, JSON, Array, String, Date, Map, Set, WeakMap, Float32Array, Float64Array, Uint8Array, Uint16Array, Int32Array, Promise, console: { log() {}, warn() {}, error() {} }, setTimeout, clearTimeout, performance };
vm.runInNewContext(`${fs.readFileSync(file, 'utf8')}\n;this.o={ramps:rhythmSlideRamps,charts:RHYTHM_HELL_CHARTS,sky:rhythmSlideHasSky}`, ctx);
const slide = list => ({ type: 'SLIDE', slidePoints: list.map(([timeMs, sky]) => ({ timeMs, lane: 2, sky })) }), text = n => JSON.stringify(ctx.o.ramps(n).map(r => [r.from, r.to, r.a, r.b]));
const same = (name, list, want) => { const got = text(slide(list)); check(`坂の数え方: ${name}`, got === JSON.stringify(want), got); };
same('続けて上がる3段は1つの坂', [[0, 0], [100, .25], [200, .5], [300, 1], [600, 1]], [[0, 300, 0, 1]]);
same('10ミリ秒の平らをはさんで刻まれた坂も1つ', [[0, 0], [90, .25], [100, .25], [190, .5], [200, .5], [290, 1]], [[0, 290, 0, 1]]);
same('長い平らをはさんだら別の坂', [[0, 0], [100, .5], [400, .5], [500, 1]], [[0, 100, 0, .5], [400, 500, .5, 1]]);
same('上ってすぐ下りる山は、上りと下りの2つ', [[0, 0], [100, 1], [200, 0]], [[0, 100, 0, 1], [100, 200, 1, 0]]);
same('地上だけのスライドには坂が無い', [[0, 0], [100, 0]], []);
{ let bad = 0, count = 0; for (const c of Object.values(ctx.o.charts)) for (const n of c.notes) if (n.type === 'SLIDE' && ctx.o.sky(n)) for (const r of ctx.o.ramps(n)) { count++; if (!(r.to > r.from) || r.a === r.b) bad++; } check('坂の数え方: 全曲の HELL で、長さや向きのおかしい坂が無い', !bad && count > 500, `坂 ${count}`); }

// 2) 3) 演奏画面。測り方は rhythm-slide-rise-measure.js と同じ物
let M; try { M = require('./rhythm-slide-rise-measure'); require(path.join(HERE, 'tools/node_modules/playwright')); } catch (e) { console.log('SKIP playwright が無いので、演奏画面は見ない'); process.exit(failed ? 1 : 0); }
(async () => {
  const base = { song: 'nothing_without_you', at: 129800, sec: 8, root: ROOT }, on = { mh_rhythm_easy_view_proto_v1: 'on', mh_rhythm_rise_proto_v1: process.env.MH_RISE || 'bold' };
  const jobs = [['縦', '固定', { view: '縦', ls: {}, still: true }], ['縦', '坂', { view: '縦', ls: on }], ['横', '固定', { view: '横', ls: {}, still: true }], ['横', '坂', { view: '横', ls: on }], ['横', '2D', { view: '横', ls: on, draw: 'canvas' }]], got = {}; let next = 0;
  await Promise.all([0, 1, 2].map(async () => { while (next < jobs.length) { const [view, kind, o] = jobs[next++]; got[view + kind] = await M.collect({ ...base, ...o }); } }));
  const pick = (r, kind, up = true) => new Map(r.out.filter(m => m.kind === kind && m.up === up).map(m => [m.key, m]));
  for (const view of ['縦', '横']) {
    const a = got[`${view}固定`], b = got[`${view}坂`]; check(`${view}: エラーなく描ける`, !a.errors.length && !b.errors.length, [...a.errors, ...b.errors].slice(0, 1).join(''));
    for (const [kind, least] of [['上り始め', 1.6], ['上り切り', 1.3]]) { const r = [...pick(b, kind).values()].map(m => M.ratio(...m.v)), was = [...pick(a, kind).values()].map(m => M.ratio(...m.v)); check(`${view}: ${kind}の折れ目が、白黒でも分かる(明るさの比 ${least} 以上)`, r.length >= 5 && M.pct(r, .5) >= least, `${M.pct(was, .5).toFixed(2)} → ${M.pct(r, .5).toFixed(2)}・${r.length}か所`); }
    // 下がる坂(2026-12-23 社長「下がるのもわかるようになってる？」)。着く所の手前と先の明るさの比と、下がり始めの手前だけが月蝕（固定）より明るいこと(横は坂が急で、下がり始めの先が手前の面の陰に隠れ、測る点が重なるので、手前だけを見る)
    const land = [...pick(b, '下り切り', false).values()].map(m => (m.v[0] + .05) / (m.v[1] + .05)), landWas = [...pick(a, '下り切り', false).values()].map(m => (m.v[0] + .05) / (m.v[1] + .05)); check(`${view}: 下がる坂が床に着く所が、白黒でも分かる(手前が2.4倍以上明るい)`, land.length >= 5 && M.pct(land, .5) >= 2.4, `${M.pct(landWas, .5).toFixed(2)} → ${M.pct(land, .5).toFixed(2)}・${land.length}か所`);
    const L0 = pick(a, '下り始め', false), leave = [...pick(b, '下り始め', false)].filter(([k]) => L0.has(k)).map(([k, m]) => m.v.map((v, i) => (v + .05) / (L0.get(k).v[i] + .05))), turn = [...pick(b, '上り切り').values()].map(m => (m.v[1] + .05) / (m.v[0] + .05)); check(`${view}: 上がる坂は折れ目の先、下がる坂は折れ目の手前が光る`, leave.length >= 5 && M.pct(leave.map(v => v[0]), .5) >= 1.12 && (view === '横' || Math.abs(M.pct(leave.map(v => v[1]), .5) - 1) < .08) && M.pct(turn, .5) >= 1.15, `下がり始めの手前 ${M.pct(leave.map(v => v[0]), .5).toFixed(2)}倍・先 ${M.pct(leave.map(v => v[1]), .5).toFixed(2)}倍 / 上がり切りの先 ${M.pct(turn, .5).toFixed(2)}倍`);
    const seen = r => M.pct([...pick(r, '帯').values()].map(m => M.ratio(...m.v)), .5); check(`${view}: 坂の帯の見えやすさが落ちない(月蝕（固定）の8割以上)`, seen(b) >= seen(a) * .8, `${seen(a).toFixed(2)} → ${seen(b).toFixed(2)}`);
    const A = pick(a, '帯'), d = [...pick(b, '帯')].filter(([k]) => A.has(k)).map(([k, m]) => M.deltaE(m.rgb, A.get(k).rgb)); check(`${view}: 坂の帯の色が、月蝕（固定）と同じ(くすまない)`, d.length >= 10 && M.pct(d, .5) <= 4, `色の差(ΔE)の真ん中 ${M.pct(d, .5).toFixed(1)}・${d.length}か所`);
// ふちは半透明のガラスなので、後ろの帯が少し透ける。帯の色(月蝕（固定）では帯がふちの手前にある)より、すぐ横のふちの色に近ければ、後ろに隠れている
    const F = pick(a, 'ふち'), f = [...pick(b, 'ふち')].filter(([k]) => F.has(k)).map(([k, m]) => M.deltaE(m.rgb, m.edge) / M.deltaE(m.rgb, F.get(k).rgb)); check(`${view}: 空中の線のすぐ下では、坂がふちの後ろに隠れる`, f.length >= 3 && M.pct(f, .5) <= .6, `ふちとの差 ÷ 帯との差 ${M.pct(f, .5).toFixed(2)}・${f.length}か所`);
    const w = b.edge.length ? Math.max(...b.edge) / b.width : NaN; check(`${view}: ふちを重ね直すのは、坂の幅だけ`, w <= .6, `道の場の幅の ${(w * 100).toFixed(0)}%まで・${b.edge.length}コマ`);
  }
  const A = pick(got['横坂'], '帯'), d = [...pick(got['横2D'], '帯')].filter(([k]) => A.has(k)).map(([k, m]) => M.deltaE(m.rgb, A.get(k).rgb)); check('2D の描き方でも、坂の帯の色が WebGL と同じ', d.length >= 10 && M.pct(d, .5) <= 6 && !got['横2D'].errors.length, `色の差(ΔE)の真ん中 ${M.pct(d, .5).toFixed(1)}・${d.length}か所`);
  done();
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
