#!/usr/bin/env node
// 事件簿の結末の場面の字数を数える(r1129「結末を書き足す」の前後の表に使う)。
//   node tools/novel/endings-fill/count.js [--before <前の 79-xmas-novel-script.jsx>] [--kind forced,ifroute,...]
//   数えるのは結末の場面(END-*)の台詞と帯の字(〔…〕の印は除く)。あつ派(行の番号の末尾 s を除く)と
//   ソラシド派(末尾 a を除く)の多い方を、その結末の字数にする
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const load = (f) => { const c = vm.createContext({}); vm.runInContext(`${fs.readFileSync(f, 'utf8')}\nthis.S=XMAS_NOVEL_SCRIPT;`, c); return c.S; };
const side = (id, who) => (who === 'a' ? !/\d+s$/.test(id) : !/\d+a$/.test(id));
const count = (scene) => Math.max(...['a', 's'].map((w) => scene.rows.reduce((n, r) => {
  if ((r.t !== 'line' && r.t !== 'band') || !r.x || !side(r.id, w)) return n;
  if (/選択の直前からやり直す/.test(r.x)) return n;
  return n + [...r.x.replace(/〔[^〕]*〕/g, '')].length;
}, 0)));
const now = load(path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-script.jsx'));
const before = arg('--before') ? load(arg('--before')) : null;
const kinds = arg('--kind') ? arg('--kind').split(',') : null;
const old = before ? Object.fromEntries(before.scenes.filter((s) => s.ending).map((s) => [s.ending.id, count(s)])) : {};
const rows = now.scenes.filter((s) => s.ending && (!kinds || kinds.includes(s.ending.kind)));
console.log(`| 種類 | 結末 | 名前 | 前 | 後 |\n| --- | --- | --- | ---: | ---: |`);
for (const s of rows) console.log(`| ${s.ending.label} | ${s.ending.id} | ${s.ending.name} | ${old[s.ending.id] ?? ''} | ${count(s)} |`);
const med = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
console.log(`\n中央 前 ${med(rows.map((s) => old[s.ending.id] || 0))}字 → 後 ${med(rows.map(count))}字(${rows.length}個)`);
