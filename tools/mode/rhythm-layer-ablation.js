#!/usr/bin/env node
// 演奏画面の「どの層が何 ms 重いか」を、層を1つずつ消した・固めた版で測る(rhythm-perf-gate.js の測り方をそのまま使う作業用の道具)。
//   node tools/mode/rhythm-layer-ablation.js --variants pre,now,nomask --runs 3 --to 50000 --json out.json [--shots dir] [--raster 1] [--view 縦|横|回] [--mons 1] [--luck 1]
//   版の順番は1巡ごとに逆さにして、時間とともに数が上がるずれを打ち消す。ゲームの中身は変えない(測るブラウザの中だけ CSS を足す)。
'use strict';
const fs = require('fs'), path = require('path');
const gate = require('./rhythm-perf-gate');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const PLANES = '[data-rhythm-lane-svg],[data-eclipse-air],[data-rhythm-note-canvas],[data-rhythm-hit-layer],[data-rhythm-lane-cover],[data-rhythm-judgment-band]';
const LINE = '[data-rhythm-judgment-line]::before,[data-rhythm-judgment-line]::after';
const X = '!important', hide = s => `${s}{display:none${X}}`;
const nomask = `[data-rhythm-lane-svg],[data-eclipse-air],[data-eclipse-backdrop]::before{mask-image:none${X};-webkit-mask-image:none${X}}`;
const still = `${PLANES},${LINE},[data-eclipse-scene]{transform:none${X};will-change:auto${X}}`;
const stop = (sel, wc) => `${sel}{transform:none${X}${wc ? `;will-change:auto${X}` : ''}}`;
const CANVAS = '[data-rhythm-note-canvas]', ROAD = '[data-rhythm-lane-svg]', AIR = '[data-eclipse-air]', SCENE = '[data-eclipse-scene]';
const REST = `[data-rhythm-hit-layer],[data-rhythm-lane-cover],[data-rhythm-judgment-band],${LINE}`;
const VARIANTS = {
  flat: { css: stop(`${PLANES},${LINE},${SCENE}`), note: '変形だけ止める(層の分け方はそのまま)' },
  f_canvas: { css: stop(CANVAS), note: 'ノーツの板の変形だけ止める' },
  f_road: { css: stop(ROAD), note: '地上の道の変形だけ止める' },
  f_air: { css: stop(AIR), note: '空中の道の変形だけ止める' },
  f_scene: { css: stop(SCENE), note: '背景の絵の変形だけ止める' },
  f_rest: { css: stop(REST), note: '判定線・帯・ヒットの層の変形だけ止める' },
  bare_flat: { get css() { return VARIANTS.bare.css + VARIANTS.flat.css; }, note: '月蝕の層を全部消し、ノーツの板の変形も止める(案Aに近い形)' },
  pre: { ref: arg('pre', 'pre-eclipse'), note: '月蝕の導入前' },
  now: { css: '', note: 'いまの月蝕' },
  proto: { css: '', init: `localStorage.setItem('mh_rhythm_stage3d_proto_v1','on')`, note: '立体の舞台(試作・強)' },
  mid: { css: '', init: `localStorage.setItem('mh_rhythm_stage3d_proto_v1','mid')`, note: '立体の舞台(試作・中)' },
  // 演奏中の表示「刃」。うしろの2桁は ジャケット(1札・2吊り)と マスモン(1四隅・2出番の1体)
  hud1: { css: '', init: `localStorage.setItem('mh_rhythm_hud_look_v1','1')`, note: '演奏中の表示「刃」(札・四隅。舞台は今のまま)' },
  ...Object.fromEntries([['1-1-2', '札・1体'], ['1-2-1', '吊り・四隅'], ['1-2-2', '吊り・1体']].map(([k, n]) => ['hud' + k.replace(/-/g, ''), { css: '', init: `localStorage.setItem('mh_rhythm_hud_look_v1','${k}')`, note: `演奏中の表示「刃」(${n}。舞台は今のまま)` }])),
  // 演奏中の表示の部品を1つずつ消す: hx_ = 「刃」から / nx_ = いまの表示から
  ...Object.fromEntries([['ink', '判定とコンボの字', '[data-hl-ink]', '[data-rhythm-judgment-display],[data-rhythm-sky-judgment-display],[data-rhythm-combo-box]'], ['mon', 'マスモン', '[data-rhythm-side-monster]'], ['head', '上の帯(点・ライフ)', 'header[data-rhythm-hud]'], ['misc', 'ジャケット・進みの線・残り時間', '[data-hl-jacket],[data-hl-line],[data-hl-left],[data-hl-record],[data-hl-cutline],[data-rhythm-song-clock]', '[data-rhythm-song-clock]']].flatMap(([k, n, a, b]) => [
    ['hx_' + k, { css: `main[data-rhythm-hud-look] :is(${a}){display:none${X}}`, init: `localStorage.setItem('mh_rhythm_hud_look_v1','1')`, note: `「刃」から${n}を消す` }], ['nx_' + k, { css: `main :is(${b || a}){display:none${X}}`, note: `いまの表示から${n}を消す` }]])),
  low: { css: '', init: `localStorage.setItem('mh_rhythm_stage3d_proto_v1','low')`, note: '立体の舞台(試作・弱)' },
  ...Object.fromEntries([['bg', '背景'], ['road0', '手前の路面'], ['road1', '奥の路面と縁'], ['road2', '空中の面'], ['float', '結晶・粒・光の筋'], ['slab', '板と判定線'], ['withaa', '(外さず)ふちのならしを戻した物'], ['all', '舞台の部品を全部']].map(([k, n]) => ['p_' + k, { css: '', init: `localStorage.setItem('mh_rhythm_stage3d_proto_v1','on');window.__mhStage3dSkip='${k === 'all' ? 'bg road0 road1 road2 float slab' : k}'`, note: '試作から ' + n + ' を外す' }])),
  ...Object.fromEntries([['bg', '背景'], ['road0', '手前の路面'], ['road1', '奥の路面と縁'], ['road2', '空中の面'], ['float', '結晶・粒・光の筋'], ['slab', '板と判定線'], ['withaa', '(外さず)ふちのならしを戻した物'], ['all', '舞台の部品を全部']].map(([k, n]) => ['m_' + k, { css: '', init: `localStorage.setItem('mh_rhythm_stage3d_proto_v1','mid');window.__mhStage3dSkip='${k === 'all' ? 'bg road0 road1 road2 float slab' : k}'`, note: '試作(中)から ' + n + ' を外す' }])),
  nomask: { css: nomask, note: 'マスクだけ外す' },
  still: { css: still, note: '変形を止める' },
  still_nomask: { css: nomask + still, note: '変形とマスクを両方やめる' },
  nobg: { css: hide('[data-eclipse-backdrop]'), note: '背景の絵を消す' },
  nostars: { css: hide('[data-eclipse-backdrop]::before'), note: '背景の星(マスク付き)だけ消す' },
  noshade: { css: hide('[data-eclipse-backdrop]::after'), note: '背景の上下の影だけ消す' },
  noair: { css: hide('[data-eclipse-air]'), note: '空中の道を消す' },
  noroad: { css: hide('[data-rhythm-lane-svg]'), note: '地上の道を消す' },
  noline: { css: `[data-rhythm-judgment-line]::before,[data-rhythm-judgment-line]::after{content:none${X}}`, note: '判定線の光と目盛りを消す' },
  nohit: { css: hide('[data-rhythm-hit-layer]'), note: 'ヒットの層を消す' },
  nocanvas: { css: hide('[data-rhythm-note-canvas]'), note: 'ノーツの板を消す' },
  bare: { css: hide('[data-eclipse-backdrop],[data-eclipse-air],[data-rhythm-lane-svg],[data-rhythm-hit-layer],[data-rhythm-judgment-band]') + `[data-rhythm-judgment-line]::before,[data-rhythm-judgment-line]::after{content:none${X}}`, note: '月蝕の層を全部消す(ノーツの板だけ残す=案Aの下限)' },
};
// ラッキーラッシュ(全画面の金の光)を出さない: 出たり出なかったりすると、その版だけ画面1枚ぶん重くなり、版の差が埋もれる(2026-12-22)。
// 乱数の種をそろえるだけでは足りない(版によって乱数を引く回数が違い、当たりがずれる)ので、いつも外れになる大きい値だけを返す。--luck 1 で元のまま
const LUCK = arg('luck', '0') === '1' ? '' : ';(()=>{let s=7;Math.random=()=>{s=(s*16807)%2147483647;return .97+s/2147483647*.0299;};})();';
// --mons 1 … マスモンを4体付けて測る(両サイドの絵・能力・モンスターノーツの分も入る)。既定は、ほかの重さの道具と同じ「付けない」
const MONS = arg('mons', '0') === '1' ? `;(()=>{const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));put('mh_masu_mons',[['abl-mocchi','Mocchi','モッチー'],['abl-golem','Golem','ゴーレム'],['abl-suezo','Suezo','スエゾー'],['abl-tiger','Tiger','タイガー']].map(([id,baseId,name])=>({id,baseId,name,createdAt:1767225600000})));put('mh_rhythm_monsters_v1',['abl-mocchi','abl-suezo','abl-golem','abl-tiger']);})();` : '';
(async () => {
  const names = arg('variants', 'pre,now').split(','), runs = +arg('runs', 2), [song, diff] = arg('song', 'almagest:HELL').split(':');
  const res = Object.fromEntries(names.map(n => [n, []])), overlays = {};
  for (const n of names) { const v = VARIANTS[n]; if (!v) throw new Error('版が無い: ' + n); if (v.ref && !overlays[v.ref]) overlays[v.ref] = gate.overlayFor(v.ref); }
  const shots = arg('shots', ''); if (shots) fs.mkdirSync(shots, { recursive: true });
  try {
    for (let i = 0; i < runs; i++) for (const n of (i % 2 ? names.slice().reverse() : names)) {
      const v = VARIANTS[n];
      const r = await gate.measure({ song, diff, cpu: 1, burn: 0, overlay: v.ref ? overlays[v.ref] : null, css: v.css, init: (v.init || '') + LUCK + MONS, view: arg('view', '縦'), shot: shots && !i ? path.join(shots, n + '.png') : null });
      res[n].push(r);
      console.log(`${i + 1} ${n}: メイン ${r.mainMsPerFrame.toFixed(2)} 描く側 ${r.gpuMsPerFrame.toFixed(2)} 重いコマ ${r.heavy} コマ数 ${r.frames} ミス ${r.miss} ${r.errors.join('|')}`);
      if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify(res));
    }
  } finally { for (const o of Object.values(overlays)) fs.rmSync(o.dir, { recursive: true, force: true }); }
  const m = (n, k) => gate.median(res[n].map(r => r[k])), b = names.includes('now') ? 'now' : names[0];
  // 合計 = ページの仕事ぜんぶ(字や層の塗り直しは別の糸なので「メイン」に入らない)+ 描く側
  const total = n => gate.median(res[n].map(r => r.gpuMsPerFrame + r.rendererCpuMsPerSec / (r.mainMsPerSec / r.mainMsPerFrame)));
  console.log(`合計(1コマあたり): ${names.map(n => `${n} ${total(n).toFixed(2)}`).join(' / ')}`);
  console.log('| 版 | メイン | 描く側 | 描く側の差(' + b + ' から) | 幅 |');
  for (const n of names) { const g = res[n].map(r => r.gpuMsPerFrame); console.log(`| ${VARIANTS[n].note} | ${m(n, 'mainMsPerFrame').toFixed(2)} | ${m(n, 'gpuMsPerFrame').toFixed(2)} | ${(m(n, 'gpuMsPerFrame') - m(b, 'gpuMsPerFrame')).toFixed(2)} | ${Math.min(...g).toFixed(2)}〜${Math.max(...g).toFixed(2)} |`); }
})().catch(e => { console.error('✗', e.message); process.exit(1); });
