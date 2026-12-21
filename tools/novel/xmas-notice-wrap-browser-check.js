#!/usr/bin/env node
// クリスマスのころの助手のお知らせ(告知)の文字が崩れていないかを、縦・横・タブレットで見る。
//   node tools/novel/xmas-notice-wrap-browser-check.js
// 本体は xmas-text-wrap-browser-check.js の「⑧ 助手のお知らせ」。お知らせ1件ごとにゲームを起動し直すので重く、
// 1本にまとめると CI で 600秒を越えて時間切れになった(2026-12-21・#10391 の CI)。見る文と判定は同じまま、ここへ分けて別のポートで回す
'use strict';
const PORT = 8980;
process.env.NV_PORT = String(PORT);
process.env.NV_NOTICE_ONLY = '1';
require('./xmas-text-wrap-browser-check.js');
