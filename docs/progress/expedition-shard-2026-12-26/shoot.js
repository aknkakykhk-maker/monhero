// 勇者の証片(GOD だけ)の行の写真を撮る: node docs/progress/expedition-shard-2026-12-26/shoot.js <出す先> 。前の写真は、前の版をビルドした手元で撮る
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module'), OUT = path.resolve(process.argv[2]), file = path.resolve(__dirname, '../../../tools/run/expedition-autobreak-check.js');
process.env.SHOT_DIR = OUT; process.env.ONLY = 'x'; process.env.PORT = '8965';
const src = fs.readFileSync(file, 'utf8').replace(/^#!.*\n/, '').replace("const D = 'GrandMaster'", "const D = 'GOD'").replace("const seed = `put(", "const seed = `put('mh_quick_clears_GOD', 3); put("), cut = src.indexOf('const SCENES = {');
const run = `(async () => { const server = await game({}).serve(), browser = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), bad = [];
  const seen = async (p, name) => { for (const [w, h] of [[390, 844], [320, 568], [844, 390], [568, 320]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(400); const r = await p.evaluate(() => [...document.querySelectorAll('.xpd .go2 button')].map((b) => Math.round(innerHeight - b.getBoundingClientRect().bottom)).join()); console.log(name, w + '×' + h, 'ボタンの下の余り', r); } };
  await Promise.all([0, 1].map(async (few) => { const { page: p } = await game({}).boot(browser, false, undefined, D); await open(p);
    if (few) { await p.fill('[data-expedition-count]', '20'); await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(500); await seen(p, '減らした時'); await shot(p, '2-減らした時'); }
    else { await seen(p, '減らしていない'); await shot(p, '1-減らしていない'); await tap(p, '[data-expedition-same]'); await wait(p, '[data-expedition-return]'); await p.evaluate(() => document.querySelector('[data-expedition-return]').click()); await wait(p, '[data-expedition-return="end"]'); await p.waitForTimeout(500); await shot(p, '3-おかえり'); await p.evaluate(() => document.querySelector('[data-expedition-return] button').click()); await wait(p, '[data-expedition="record"]'); await p.waitForTimeout(500); await shot(p, '4-旅の記録'); }
    await p.close(); }));
  await browser.close(); server.close(); process.exit(0); })().catch((e) => { console.error(e); process.exit(1); });`;
const m = new Module(file); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(`${src.slice(0, cut)}\n${run}`, file);
