#!/usr/bin/env node
// run-checks-timeout: 900
// モンヒロサクセスの全画面の見張り(success-layout-check.js)の1組: 幅320の大きい文字・iPhone の縦 390×664。
//   見る物・合否・flake の切り分けは success-layout-check.js と同じ(中身はそちらの run() を共有する)。
//   1本で回すと CI の1台で約900秒かかって時間切れになったので、1組ずつ4本に分けた(2026-12-21)。分け方は success-layout-check.js の HALVES。
'use strict';
require('./success-layout-check.js').run('ip').catch((e) => { console.error(e); process.exit(1); });
