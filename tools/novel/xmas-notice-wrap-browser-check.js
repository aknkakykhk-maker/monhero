#!/usr/bin/env node
// クリスマスのころの助手のお知らせ(告知)の文字が崩れていないかを、縦・横・タブレットで見る。
//   node tools/novel/xmas-notice-wrap-browser-check.js
// 本体は xmas-text-wrap-browser-check.js の「⑧ 助手のお知らせ」。お知らせ1件ごとにゲームを起動し直すので重く、
// 1本にまとめると CI で 600秒を越えて時間切れになった(2026-12-21・#10391 の CI)。見る文と判定は同じまま、ここへ分けて回す
'use strict';
// 小分けは幅 × お知らせの半分ずつ(run-checks が読む。タブレットの1本が CI で最大596秒になり、上限の600秒に近かった・2026-12-26)。
// 幅は本体の --part に渡し、半分は NV_NOTICE_HALF で渡す。小分けを付けなければ、本体が全部の幅・全部のお知らせを見る
const picked = require('../ci/parts').pick(['tate-1', 'tate-2', 'yoko-1', 'yoko-2', 'tablet-1', 'tablet-2']);
if (picked.length === 1) {
  const [size, half] = picked[0].split('-');
  process.argv[process.argv.indexOf('--part') + 1] = size;
  process.env.NV_NOTICE_HALF = half;
}
process.env.NV_NOTICE_ONLY = '1';
require('./xmas-text-wrap-browser-check.js');
