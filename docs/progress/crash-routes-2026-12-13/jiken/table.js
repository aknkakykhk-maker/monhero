#!/usr/bin/env node
// 計測の json(novel-route-rawcdp.js / novel-route-measure.js の --json)から、jiken.md に貼る 10秒ごとの表を作る
//   node docs/progress/crash-routes-2026-12-13/jiken/table.js <json>
'use strict';
const j = require(require('path').resolve(process.argv[2]));
console.log('| 秒 | 画面 | JS(v8) | 全体 | 描画 | 画像の展開(絵の置き場/discardable) | 音の展開 | 部品 | 画像の枚数(img/JSのImage) | 出来事 |');
console.log('| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |');
for (const r of j.rows) {
  console.log(`| ${r.t} | ${r.screen} | ${r.js}(${r.v8}) | ${r.all} | ${r.procs ? r.procs['描画'] : ''} | ${r.img}${r.discard != null ? ` / ${r.discard}` : ''} | ${r.abMB}(${r.abN}本) | ${r.nodes} | ${r.imgs}/${r.imLive} | ${r.label || ''} |`);
}
