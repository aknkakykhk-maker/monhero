// 字の折れの検査(ja-wrap-check.js)を、PC の幅(1280)だけで回す。PC だけ折れる札があったので足した(2026-12-22 r1222-140)。
// 1本で3つの幅を回すと run-checks の上限(600秒)に当たるので分けている。見る画面と判定は ja-wrap-check.js と同じ物。
// 直し方も同じ(41-screen-ui.jsx の jaWrap と JA_WRAP_STYLE、マーケットの札は marketNameForWrap)。
//   node tools/boot/ja-wrap-pc-check.js
'use strict';
process.env.JA_WRAP_WIDTHS = '1280';
require('./ja-wrap-check.js');
