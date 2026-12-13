#!/usr/bin/env node
// 止め絵の案(mock.html)を縦 390×844・横 844×390 で6枚ずつ撮り、並べた1枚も作る
//   node docs/progress/beat-quest-battle-inline-2026-12-13/shoot-mock.js
'use strict';
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const pw = require(path.join(ROOT, 'tools/node_modules/playwright'));
const NAMES = ['0-pick', '1-start', '2-tapping', '3-finish', '4-total', '5-guard'];
(async () => {
  const b = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  for (const [o, w, h] of [['p', 390, 844], ['l', 844, 390]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    for (let f = 0; f < 6; f++) {
      await p.goto('file://' + path.join(__dirname, 'mock.html') + `?f=${f}&o=${o}`);
      await p.waitForTimeout(250);
      await p.screenshot({ path: path.join(__dirname, `mock-${o === 'p' ? '390x844' : '844x390'}-${NAMES[f]}.png`) });
    }
    await p.close();
  }
  await b.close();
})();
