#!/usr/bin/env node
// モンサクの新しい試合だけで使う絵(会場 images/success/bout/ と、技の中で分かれたパンドラのマスク)が、事前ダウンロードの一覧に正しく載るかを見る(2026-12-23 ミハリ5の指摘)
//   node tools/success/monsuc-bout-manifest-check.js
// ・印 monsucBoutNew が切の間: 1枚も載らない(見えない絵を遊ぶ人に配らない) / 入の時: 置いてある絵が全部載る / 印を変えても、ほかの絵と音の一覧は変わらない
'use strict';
const fs = require('fs'), path = require('path'), { buildManifest, MONSUC_BOUT_ONLY_RE, BOOST_ONLY_RE } = require('../build-asset-manifest.js'), GAME = path.join(__dirname, '../../monster-hero'), RE = { test: (f) => MONSUC_BOUT_ONLY_RE.test(f) || BOOST_ONLY_RE.test(f) };
let ng = 0; const check = (name, bad) => { console.log(`${bad.length ? 'NG' : 'OK'}: ${name}${bad.length ? ` — ${bad.slice(0, 10).join(', ')}` : ''}`); if (bad.length) ng++; };
const list = (monsucBout, battleBoost = false) => Object.keys(buildManifest({ monsucBout, battleBoost }).manifest.files), off = list(false), on = list(true), S = new Set(off);
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.relative(GAME, path.join(d, e.name)).split(path.sep).join('/')]));
const put = walk(path.join(GAME, 'images')).filter((f) => RE.test(f) && /\.(?:webp|png|jpe?g)$/i.test(f)), src = fs.readFileSync(path.join(GAME, 'src/parts/56-monsuc-boutview.jsx'), 'utf8');
check('見分ける相手が置いてある(名前が変わって空振りしない)', put.length >= 42 && src.includes("imageDir: 'images/success/bout'") ? [] : [`${put.length}枚`]);
check('印が切の間は、1枚も載らない', off.filter((f) => RE.test(f)));
check('印が入の時は、置いてある絵が全部載る', put.filter((f) => !on.includes(f)));
check('印を変えても、ほかの物は変わらない', on.filter((f) => !RE.test(f) && !S.has(f)).concat(off.filter((f) => !on.includes(f))));
{ const n = (a, b) => list(a, b).filter((f) => BOOST_ONLY_RE.test(f)).length, c = [n(false, false), n(true, false), n(false, true), n(true, true)].join('/'); check('分かれたパンドラのマスクは、モンヒロバトルの技の印かこの印の、どちらかが入なら2枚・両方切なら0枚', c === '0/2/2/2' ? [] : [c]); }
console.log(ng ? `NG ${ng}件` : 'すべてOK'); process.exit(ng ? 1 : 0);
