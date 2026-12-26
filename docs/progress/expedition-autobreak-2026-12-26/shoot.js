// r1226-083 の写真を撮る: node docs/progress/expedition-autobreak-2026-12-26/shoot.js <出す先> 。前の写真は、前の版をビルドした手元で撮る
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module'), OUT = path.resolve(process.argv[2]), file = path.resolve(__dirname, '../../../tools/run/expedition-autobreak-check.js');
process.env.SHOT_DIR = OUT; process.env.ONLY = 'x'; process.env.PORT = '8966';
const src = fs.readFileSync(file, 'utf8').replace(/^#!.*\n/, ''), cut = src.indexOf('const SCENES = {');
const run = `(async () => { const server = await game({}).serve(), browser = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const count = async (p, n) => { await p.fill('[data-expedition-count]', String(n)); await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(500); };
  await Promise.all([false, true].map(async (free) => { const { page: p } = await game({ free }).boot(browser, false, undefined, D); await open(p); const w = free ? '自由' : 'おまかせ';
    if (!free) { await shot(p, '1-減らしていない'); await p.setViewportSize({ width: 390, height: 844 }); await count(p, 20); await shot(p, '2-減らした時'); await p.evaluate(() => [...document.querySelectorAll('.xpd button')].find((b) => b.textContent.trim() === '全部').click()); }
    await tap(p, '[data-expedition-next]'); await wait(p, '[data-expedition="alloc"]'); await p.waitForTimeout(400); await shot(p, '3-分ける-' + w); await p.close(); }));
  await browser.close(); server.close(); process.exit(0); })().catch((e) => { console.error(e); process.exit(1); });`;
const m = new Module(file); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(`${src.slice(0, cut)}\n${run}`, file);
