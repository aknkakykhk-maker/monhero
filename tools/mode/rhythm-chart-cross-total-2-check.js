#!/usr/bin/env node
// 公開中の曲の2組目(全3組)で、クロスが MASTER のほうが EXPERT より多く出るかを見る。本体は rhythm-chart-cross-total.js
//   node tools/mode/rhythm-chart-cross-total-2-check.js
'use strict';
require('./rhythm-chart-cross-total.js').run(2);
