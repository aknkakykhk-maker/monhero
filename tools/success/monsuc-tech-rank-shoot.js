#!/usr/bin/env node
// r1206-017 技の評価と癖の止め絵を撮る(見た目だけの試作 docs/progress/monsuc-tech-rank-2026-12-06/mock.html → 1-view.webp・2-ss.webp・3-habit.webp)
//   node tools/success/monsuc-tech-rank-shoot.js
'use strict';
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const DIR = path.join(ROOT, 'docs', 'progress', 'monsuc-tech-rank-2026-12-06');
let chromium, sharp;
try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); sharp = require(path.join(ROOT, 'tools', 'node_modules', 'sharp')); } catch (e) { console.log('SKIP: playwright か sharp が入っていない'); process.exit(0); }
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await page.goto('file://' + path.join(DIR, 'mock.html'));
  for (const [id, name] of [['f1', '1-view'], ['f2', '2-ss'], ['f3', '3-habit']]) {
    const buf = await page.locator(`#${id}`).screenshot();
    await sharp(buf).webp({ quality: 82 }).toFile(path.join(DIR, `${name}.webp`));
    console.log(`${name}.webp`);
  }
  await browser.close();
})();
