#!/usr/bin/env node
// ビートクエストの背景(images/story-bg/bq*)が、公開の印の入・切に合わせて事前ダウンロードの一覧(asset-manifest.json)に載るかを見る(2026-12-23 ミハリ2の指摘)。
//   node tools/image/beat-quest-bg-manifest-check.js
// ・印が切の間: 1枚も載らない(遊ぶ人に、まだ見えない絵を落とさせない)。ほかの絵は減らない
// ・印が入の時: 置いてある背景が全部載る
'use strict';
const fs = require('fs'), path = require('path');
const { buildManifest } = require('../build-asset-manifest.js');
const GAME = path.join(__dirname, '..', '..', 'monster-hero');
const isBg = f => /^images\/(small-art\/)?story-bg\/bq/.test(f);
let ng = 0;
const check = (name, bad) => { console.log(`${bad.length ? 'NG' : 'OK'}: ${name}${bad.length ? ` — ${bad.slice(0, 8).join(', ')}` : ''}`); if (bad.length) ng += 1; };
const files = ['images/story-bg/', 'images/small-art/story-bg/'].flatMap(d => fs.readdirSync(path.join(GAME, d)).map(f => d + f)).filter(f => isBg(f) && /\.(png|jpe?g|webp)$/i.test(f));
const list = beatQuest => Object.keys(buildManifest({ beatQuest }).manifest.files);
const off = list(false), all = list(true), offSet = new Set(off), allSet = new Set(all);
check('背景の絵が置いてある', files.length ? [] : ['1枚も見つからない']);
check('印が切の間は、背景が一覧に載らない', off.filter(isBg));
check('印が切の間も、ほかの物は一覧から減らない', all.filter(f => !isBg(f) && !offSet.has(f)));
check('印が入の時は、置いてある背景が全部載る', files.filter(f => !allSet.has(f)));
console.log(`数: 切 ${off.length}件 / 入 ${all.length}件(背景 ${files.length}枚)`);
console.log(ng ? `NG ${ng}件` : 'すべてOK');
process.exit(ng ? 1 : 0);
