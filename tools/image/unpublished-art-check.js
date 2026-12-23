#!/usr/bin/env node
// 公開しない絵(tools/image/unpublished-art.js・助手の全身画の原本)が、ほんとうにゲームから読まれないかを見る(2026-12-22)。
//   ① ゲームの関数(assistantFullBodyImageOf)を全部の服 × 全部の表情で動かし、返る絵が公開物とダウンロードの一覧の両方にある
//   ② 外した絵には必ず同じ名前の縮小版があり、縮小版は公開物に入っている
//   ③ ゲームのコード・データに、外した絵の道筋がじかに書かれていない
//   ④ ダウンロードの一覧(asset-manifest)に外した絵が残っていない
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), GAME = path.join(ROOT, 'monster-hero');
const { isUnpublishedArt, viewNames } = require('./unpublished-art');
const { listSite } = require('../site-proof');
let ng = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) ng++; };

const site = new Set(listSite(ROOT).map(n => n.replace(/^monster-hero\//, '')));
const manifest = require('../build-asset-manifest').buildManifest().manifest.files;
const dir = path.join(GAME, 'images', 'assistant', 'fullbody');
const all = fs.readdirSync(dir).map(f => `images/assistant/fullbody/${f}`);
const out = all.filter(isUnpublishedArt);
const mb = out.reduce((t, r) => t + fs.statSync(path.join(GAME, r)).size, 0) / 1e6;

const ctx = {}; vm.createContext(ctx);
vm.runInContext(`${fs.readFileSync(path.join(GAME, 'data', 'assistants.js'), 'utf8')}
globalThis.__a={ASSISTANT_FULLBODY_ART,ASSISTANT_STAND_EXPRESSIONS,assistantFullBodyImageOf};`, ctx);
const { ASSISTANT_FULLBODY_ART: art, ASSISTANT_STAND_EXPRESSIONS: exprs, assistantFullBodyImageOf: imageOf } = ctx.__a;
const names = [...new Set([...Object.values(art), ...viewNames()])];
// 表に無い表情(zz)は、表情なしの絵へ落ちる道も通す
const wanted = [...new Set(names.flatMap(n => [...exprs, 'zz'].map(e => imageOf(n, e).split('?')[0])))];
const lost = wanted.filter(r => !site.has(r) || !manifest[r]);
check('ゲームが返す全身画が、すべて公開物とダウンロードの一覧にある', wanted.length > 100 && !lost.length, `${names.length}服・${wanted.length}枚${lost.length ? ' 無い: ' + lost.slice(0, 5).join(' / ') : ''}`);

const noView = out.filter(r => !site.has(r.replace('/fullbody/', '/fullbody-view/')));
check('外した絵には、公開する縮小版がある', out.length > 0 && !noView.length, `${out.length}枚・${mb.toFixed(1)}MB${noView.length ? ' 無い: ' + noView.slice(0, 5).join(' / ') : ''}`);

const texts = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, e.name);
    if (e.isDirectory()) { if (!/^(images|audio|movies|node_modules)$/.test(e.name) || d.endsWith('data')) walk(f); }
    else if (/\.(jsx?|html|css|json)$/.test(e.name) && !/^(asset-manifest\.json|game-system\.(jsx|compiled\.js))$/.test(e.name)) texts.push(f);
  }
})(GAME);
const direct = [];
for (const f of texts) for (const m of fs.readFileSync(f, 'utf8').matchAll(/images\/assistant\/fullbody\/([A-Za-z0-9_-]+)\.(?:png|PNG|webp)/g)) {
  if (isUnpublishedArt(`images/assistant/fullbody/${m[1]}.webp`)) direct.push(`${path.relative(GAME, f)}: ${m[0]}`);
}
check('外した絵の道筋が、コード・データにじかに書かれていない', !direct.length, direct.slice(0, 5).join(' / '));
const left = out.filter(r => manifest[r] || site.has(r));
check('外した絵が、公開物とダウンロードの一覧に残っていない', !left.length, left.slice(0, 5).join(' / '));
console.log(ng ? `\n${ng}件のNGがあります` : '\nすべてOK');
process.exitCode = ng ? 1 : 0;
