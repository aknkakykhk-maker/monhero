#!/usr/bin/env node
// 曲の始まりの「道に光の線が走る」演出が、線1本ごとに画面いっぱいの層を作らないかを確かめる(2026-12-22)。
//
//   node tools/mode/rhythm-lane-intro-layer-check.js
//
// 【なぜ要るか】
//   Chrome(Android)は、SVG の中の部品でも opacity の動きが付くと、その部品を別の層(GPU の面)にする。
//   6本の線はどれも画面の高さいっぱいなので、演出の約1秒間、層のメモリが 98MB → 214MB に跳ね上がっていた(画素の密度3のとき)。
//   曲の始まりは音を解く・絵を GPU へ渡すのと重なる、いちばんメモリの苦しい瞬間。線の濃さ(stroke-opacity)で書けば、見た目は同じで層は増えない。
// 【見る物】 本物の CSS(monster-hero/data/rhythm-lane-svg.js)を抜き出して、
//   ・演出の間、線の層が1枚も増えない
//   ・opacity で書いたときと、止めた時刻ごとの絵が同じ(層が分かれると線のふちのならし方だけが変わるので、4画素ごとにならして比べる)
// Playwright が無い環境では SKIP。
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
let chromium; try { ({ chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'))); } catch { try { ({ chromium } = require('playwright')); } catch { console.log('SKIP playwright が無い'); process.exit(0); } }
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

(async () => {
  const src = fs.readFileSync(path.join(ROOT, 'monster-hero/data/rhythm-lane-svg.js'), 'utf8');
  const css = (src.match(/\[data-rhythm-lane-intro\] polyline\{[\s\S]*?@keyframes mhRhythmLaneIntro\{[^\n]*\}/) || [''])[0].replace(/\/\*[\s\S]*?\*\//g, '');
  check('演出の CSS を抜き出せた', /stroke-dashoffset/.test(css) && /@keyframes mhRhythmLaneIntro/.test(css), `${css.length}文字`);
  const old = css.replace(/stroke-opacity/g, 'opacity');
  const lines = [0, 1, 2, 3, 4, 5].map(i => `<polyline pathLength="1" points="${50 + (i - 2.5) * 38},100 ${50 + (i - 2.5) * 4},0" vector-effect="non-scaling-stroke"/>`).join('');
  const page = style => `<!doctype html><style>body{margin:0;background:#0a0920}svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}${style}</style>
    <div data-rhythm-play-area data-rhythm-counting="1"><svg data-rhythm-lane-svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points="0,100 100,100 60,0 40,0" fill="#123"/><g data-rhythm-lane-intro>${lines}</g></svg></div>`;
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined });
  try {
    const run = async style => {
      const p = await browser.newPage({ viewport: { width: 390, height: 797 }, deviceScaleFactor: 2 }), cdp = await p.context().newCDPSession(p); let most = 0;
      cdp.on('LayerTree.layerTreeDidChange', e => { if (e.layers) most = Math.max(most, e.layers.filter(l => l.drawsContent && l.width * l.height > 5000).length); });
      await cdp.send('DOM.enable'); await cdp.send('LayerTree.enable');
      await p.setContent(page(style)); await p.waitForTimeout(500);
      const shots = []; for (const t of [0, 200, 450, 700, 900]) { await p.evaluate(ms => { document.getAnimations().forEach(a => { a.pause(); a.currentTime = ms; }); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }, t); shots.push(await p.screenshot()); }
      await p.close(); return { most, shots };
    };
    const now = await run(css), before = await run(old);
    check('演出の間、線ごとの層を作らない', now.most <= 2, `大きい層 ${now.most}枚(opacity で書くと ${before.most}枚)`);
    check('opacity で書くと層が増える(空振りしていない)', before.most > now.most + 3, `${before.most}枚`);
    const cmp = await browser.newPage(); let worst = 0, over = 0;
    for (let i = 0; i < now.shots.length; i++) {
      const r = await cmp.evaluate(async ([a, b]) => { const im = async s => { const x = new Image(); x.src = 'data:image/png;base64,' + s; await x.decode(); const c = document.createElement('canvas'); c.width = x.width / 4 | 0; c.height = x.height / 4 | 0; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(x, 0, 0, c.width, c.height); return g.getImageData(0, 0, c.width, c.height).data; }; const A = await im(a), B = await im(b); let w = 0, n = 0; for (let k = 0; k < A.length; k++) { const d = Math.abs(A[k] - B[k]); if (d > w) w = d; if (d > 12) n++; } return [w, n]; }, [now.shots[i].toString('base64'), before.shots[i].toString('base64')]);
      worst = Math.max(worst, r[0]); over += r[1]; if (process.argv.includes('--each')) console.log('   時刻' + [0, 200, 450, 700, 900][i], '最大', r[0], '12超の値', r[1]);
    }
    check('opacity で書いたときと同じ絵(5つの時刻)', over === 0, `いちばん大きい差 ${worst}/255`);
  } finally { await browser.close(); }
  console.log(failed ? `✗ ${failed}件` : '✓ 曲の始まりの光の線の層: OK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error('✗ 検査を回せなかった:', e && e.stack || e); process.exit(1); });
