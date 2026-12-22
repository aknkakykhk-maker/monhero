// 新しいホーム(公開の印 homeRefresh)で、助手の顔バッジ・長い台詞の吹き出し・レイドの絵が重ならないかを本物の画面で確かめる(2026-12-22 ホーム刷新)。
//   node tools/ui/home-refresh-life-layout-check.js
// 中身は assistant/assistant-life-home-layout-check.js と同じ。印を入れて回す。
'use strict';
process.env.HOME_REFRESH = '1';
require('../assistant/assistant-life-home-layout-check.js');
