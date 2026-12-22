// 新しいホーム(公開の印 homeRefresh)の「モンヒロ事件簿」の看板から、事件の一覧 → 読む画面まで行けるかを、時計を進めて確かめる(2026-12-22)。
//   node tools/ui/home-refresh-casebook-check.js
// 中身は novel/casebook-permanent-browser-check.js と同じ。印を入れて回す。
// run-checks-timeout: 420
'use strict';
process.env.HOME_REFRESH = '1';
require('../novel/casebook-permanent-browser-check.js');
