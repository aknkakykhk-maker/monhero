#!/usr/bin/env node
// 新しいホームの絵(images/home-refresh/)が、事前ダウンロードの一覧(asset-manifest.json)に正しく載るかを見る(2026-12-22 ミハリ2の指摘)。
//   node tools/image/home-refresh-manifest-check.js
// ・公開の印が切の間: 今のホームにも出る看板(79-casebook.jsx の HomeCasebookEntry)の絵は載る。それ以外の、まだ見えない絵は載らない
// ・公開の印が入の時: 置いてある絵が全部載る(印を入れ忘れた絵で、電波の無い所が欠けない)
'use strict';
const fs = require('fs'), path = require('path');
const { buildManifest } = require('../build-asset-manifest.js');
const GAME = path.join(__dirname, '..', '..', 'monster-hero'), DIR = 'images/home-refresh/';
let ng = 0;
const check = (name, bad) => { console.log(`${bad.length ? 'NG' : 'OK'}: ${name}${bad.length ? ` — ${bad.join(', ')}` : ''}`); if (bad.length) ng += 1; };

const src = fs.readFileSync(path.join(GAME, 'src/parts/79-casebook.jsx'), 'utf8');
const body = (src.match(/const HomeCasebookEntry = [\s\S]*?\n};\n/) || [''])[0];
const sign = [...new Set(body.match(/images\/[\w/.-]+\.(?:webp|png|jpg)/g) || [])];
check('今のホームに出る事件簿の看板の絵を、部品から読める', sign.length ? [] : ['HomeCasebookEntry に絵が見つからない']);

const on = f => Object.keys(buildManifest({ homeRefresh: f }).manifest.files);
const off = on(false), all = on(true);
check('印が切の間も、事件簿の看板の絵は一覧に載る', sign.filter(f => !off.includes(f)));
const casebook = new Set(src.match(/images\/home-refresh\/[\w/-]+\.webp/g) || []);
check('印が切の間は、まだ見えない新しい絵が一覧に載らない', off.filter(f => f.startsWith(DIR) && !casebook.has(f)));
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.relative(GAME, path.join(d, e.name)).split(path.sep).join('/')]);
const files = walk(path.join(GAME, DIR));
check('印が入の時は、置いてある新しい絵が全部一覧に載る', files.filter(f => !all.includes(f)));
console.log(`数: 切 ${off.filter(f => f.startsWith(DIR)).length}件 / 入 ${all.filter(f => f.startsWith(DIR)).length}件`);
console.log(ng ? `NG ${ng}件` : 'すべてOK');
process.exit(ng ? 1 : 0);
