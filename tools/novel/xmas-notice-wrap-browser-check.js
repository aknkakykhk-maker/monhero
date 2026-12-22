#!/usr/bin/env node
// クリスマスのころの助手のお知らせ(告知)の文字が崩れていないかを、縦・横・タブレットで見る。
//   node tools/novel/xmas-notice-wrap-browser-check.js
// 本体は xmas-text-wrap-browser-check.js の「⑧ 助手のお知らせ」。お知らせ1件ごとにゲームを起動し直すので重く、
// 1本にまとめると CI で 600秒を越えて時間切れになった(2026-12-21・#10391 の CI)。見る文と判定は同じまま、ここへ分けて回す
'use strict';
// 幅の小分けは本体と同じ(run-checks が読むので、ここにも名前を書く。使うのは本体の側)
require('../ci/parts').pick(['tate', 'yoko', 'tablet']);
process.env.NV_NOTICE_ONLY = '1';
require('./xmas-text-wrap-browser-check.js');
