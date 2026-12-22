// 新しいホーム(公開の印 homeRefresh)の配置を、いろいろな大きさの本物の画面で確かめる(2026-12-22 ホーム刷新)。
//   node tools/ui/home-refresh-layout-check.js
// 中身は home-layout-check.js と同じ。印が切のあいだ、公開前の新しいホームが崩れていないかを見るために、印を入れて回す。
'use strict';
process.env.HOME_REFRESH = '1';
require('../home-layout-check.js');
