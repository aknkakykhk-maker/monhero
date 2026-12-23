#!/usr/bin/env node
// 新しい見た目だけで使う絵と音(images/home-refresh/・images/life-room/・audio/se-lf- など。一覧は build-asset-manifest.js の REFRESH_ONLY_RE)が、事前ダウンロードの一覧(asset-manifest.json)に正しく載るかを見る(2026-12-22 ミハリ2の指摘)。
//   node tools/image/home-refresh-manifest-check.js
// ・公開の印が切の間: 今のホームにも出る看板(79-casebook.jsx の HomeCasebookEntry)の絵は載る。それ以外の、まだ見えない絵は載らない
// ・公開の印が入の時: 置いてある絵が全部載る(印を入れ忘れた絵で、電波の無い所が欠けない)
'use strict';
const fs = require('fs'), path = require('path');
const { buildManifest, REFRESH_ONLY_RE } = require('../build-asset-manifest.js');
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
check('印が切の間は、まだ使わない新しい絵と音が一覧に載らない', off.filter(f => REFRESH_ONLY_RE.test(f) && !casebook.has(f)));
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.relative(GAME, path.join(d, e.name)).split(path.sep).join('/')]);
const files = [...walk(path.join(GAME, 'images')), ...walk(path.join(GAME, 'audio'))].filter(f => REFRESH_ONLY_RE.test(f) && /\.(?:webp|png|jpe?g|mp3)$/i.test(f));
check('見分ける相手が、絵も音も置いてある(名前が変わって空振りしない)', ['images/home-refresh/', 'images/life-room/', 'audio/se-lf-', 'audio/se-pk-', 'audio/se-rt-', 'audio/se-rw-', 'audio/se-cb-', 'audio/se-bt2-', 'images/card-tactics/'].filter(h => !files.some(f => f.startsWith(h))));
check('印が入の時は、置いてある新しい絵と音が全部一覧に載る', files.filter(f => !all.includes(f)));
const card = buildManifest({ homeRefresh: true }).manifest.files;
check('カードの対戦・パックの音と戦術カードの絵は、カードの組に入る', Object.keys(card).filter(f => /^(?:audio\/se-(?:cb|bt2|pk)-|images\/card-tactics\/)/.test(f) && card[f].pack !== 'card'));
console.log(`数: 切 ${off.filter(f => REFRESH_ONLY_RE.test(f)).length}件 / 入 ${all.filter(f => REFRESH_ONLY_RE.test(f)).length}件`);
console.log(ng ? `NG ${ng}件` : 'すべてOK');
process.exit(ng ? 1 : 0);
