#!/usr/bin/env node
// モンサクの新しい試合を出すかの決め方(56-monsuc-boutview.jsx の msxBoutOn)。
//  1. 印 monsucBoutNew が、公開の印の表に1行だけある(2行あると後の行だけが効き、上の行を真にしても公開されない。2026-12-23 に2行あった)
//  2. 印が切なら出さない・入なら出す・メモリの少ない端末では入でも出さない・重さ比べ(window.__MSX_BOUT)が決めている間はそれに従う
//   node tools/success/monsuc-bout-flag-check.js
'use strict'; const fs = require('fs'), path = require('path'), vm = require('vm'), P = path.resolve(__dirname, '../../monster-hero/src/parts'); let bad = 0; const ok = (t, v) => { console.log(`${v ? 'OK' : 'NG'}: ${t}`); if (!v) bad++; };
const n = (fs.readFileSync(path.join(P, '17-release-changelog-login-missions.jsx'), 'utf8').match(/^\s*monsucBoutNew:/gm) || []).length; ok(`印 monsucBoutNew は1行だけ(いま ${n} 行)`, n === 1);
const src = /^const msxBoutOn = .*$/m.exec(fs.readFileSync(path.join(P, '56-monsuc-boutview.jsx'), 'utf8'))[0], on = (flag, low, force) => vm.runInNewContext(`${src};msxBoutOn()`, { window: { __MSX_BOUT: force }, RELEASE_FLAGS: { monsucBoutNew: flag }, ...(low === undefined ? {} : { fxLowMemoryDevice: () => low }) });
ok('印が切なら出さない', on(false) === false && on(false, false) === false && on(false, true) === false); ok('印が入なら出す(判定の関数がまだ無い時も)', on(true) === true && on(true, false) === true); ok('メモリの少ない端末では、印が入でも出さない', on(true, true) === false); ok('重さ比べが決めている間は、それに従う', on(false, true, true) === true && on(true, false, false) === false);
process.exit(bad ? 1 : 0);
