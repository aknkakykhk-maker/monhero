#!/usr/bin/env node
// モンサクの試合の新しい演出: 全部の技に絵の組み立てが付いているかを見る(抜け・重なり・無い名前・描く部品が無い・絵が無い)。 node tools/success/bout-fx/bout-techs-check.js
//   表 = monster-hero/src/parts/56-monsuc-boutfx-techs.jsx / 部品 = 56-monsuc-boutfx-show.jsx / 絵 = 56-monsuc-boutfx-tex.jsx
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), R = path.resolve(__dirname, '../../..'), rd = (f) => fs.readFileSync(path.join(R, f), 'utf8'), P = 'monster-hero/src/parts/56-monsuc-boutfx-';
const c = { window: {}, Path2D: class {}, console }; c.globalThis = c; vm.createContext(c);
vm.runInContext(['gl', 'tex', 'techs', 'show'].map((k) => rd(`${P}${k}.jsx`)).join('\n') + '\n' + rd('monster-hero/data/assistant-masmon-techs.js') + ';globalThis.OUT={rows:MSX_FX_ROWS,sp:MSX_FX_SPECIES,tex:Object.keys(MSX_FX_TEX),parts:Object.keys(MSX_FX_PARTS),bodies:Object.keys(MSX_FX_BODY),own:Object.keys(MSX_FX_OWN),beams:Object.keys(MSX_FX_BEAM),need:msxFxTexNeeds,of:msxFxRowOf,T:ASSISTANT_MASMON_TECHS}', c);
const O = c.OUT, ng = [], all = new Map(); for (const s in O.T.species) { if (!O.sp[s]) ng.push(`子の色が無い: ${s}`); for (const t of O.T.species[s].techs || O.T.species[s]) all.set(t.name, [...(all.get(t.name) || []), s]); }
const seen = new Map(); let n = 0;
O.rows.forEach(([names, r]) => { for (const x of names.split('、')) { n++; if (seen.has(x)) ng.push(`重なり: ${x}`); seen.set(x, r); if (!all.has(x)) ng.push(`技の一覧に無い名前: ${x}`); }
  const w = names.split('、')[0]; if (!O.bodies.includes(r.b)) ng.push(`体の動きが無い: ${w} ${r.b}`); if (r.fx && !O.own.includes(r.fx)) ng.push(`専用の絵が無い: ${w} ${r.fx}`); if (r.beam && !O.beams.includes(r.beam.c)) ng.push(`光線の色が無い: ${w} ${r.beam.c}`);
  if (!r.fx && !r.beam && !(r.p || []).length) ng.push(`絵が無い: ${w}`); for (const [k] of r.p || []) if (!O.parts.includes(k)) ng.push(`部品が無い: ${w} ${k}`); for (const t of O.need(r)) if (!O.tex.includes(t)) ng.push(`絵の名前が無い: ${w} ${t}`);
  if ((r.m || []).some((v, i, a) => i && v <= a[i - 1]) || (r.m && r.m[0] !== 0)) ng.push(`続けて当たる時刻がおかしい: ${w}`); });
for (const [x, s] of all) if (!seen.has(x)) ng.push(`抜け: ${x}(${s.join('・')})`);
const used = new Set(O.rows.flatMap(([, r]) => O.need(r))); console.log(`技 ${all.size}・表 ${n}・組み立て ${O.rows.length}・部品 ${O.parts.length}・子 ${Object.keys(O.sp).length}・使う小さな絵 ${used.size}`);
if (ng.length) { console.log('NG\n' + ng.join('\n')); process.exit(1); } console.log('OK 全部の技に絵が付いている');
