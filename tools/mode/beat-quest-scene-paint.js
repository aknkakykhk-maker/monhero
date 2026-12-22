#!/usr/bin/env node
// ビートクエストの、絵がまだ無い場所の背景をプログラムだけ(SVG の図形)で描く。外の絵・画像を作る AI は使わない。決まり: docs/spec/BEAT_QUEST_SCENE_ART.md
//   node tools/mode/beat-quest-scene-paint.js --ch 4 [--only gate,inn] --out <フォルダ> [--sheet <一覧.jpg>] [--quality 82]
// 出来た絵は bq4_bg_<場所>.webp(1080×1080)。1枚の上限 200KB(超えたら赤字で止まる)
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '..', '..'), A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const ch = Number(opt('--ch', 4)), OUT = opt('--out', '.'), SHEET = opt('--sheet', ''), LIMIT = 200, only = opt('--only', '').split(',').filter(Boolean);
const S = require(`./beat-quest-scenes/ch${String(ch).padStart(2, '0')}.js`), sharp = require(path.join(ROOT, 'tools/node_modules/sharp'));
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (_) { ({ chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'))); }
  const br = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), ids = Object.keys(S).filter((i) => !only.length || only.includes(i)), q = ids.slice(); let bad = 0, sum = 0; fs.mkdirSync(OUT, { recursive: true });
  await Promise.all([0, 1, 2].map(async () => { while (q.length) { const id = q.shift(), svg = S[id](); if (/NaN|undefined/.test(svg)) { console.log('NG', id, '数でない値', (svg.match(/.{60}(NaN|undefined).{40}/) || [''])[0]); bad++; }
    const p = await br.newPage({ viewport: { width: 1080, height: 1080 } }); await p.setContent(`<body style="margin:0">${svg}</body>`); const png = await p.screenshot(); await p.close(); const o = path.join(OUT, `bq${ch}_bg_${id}.webp`); await sharp(png).modulate({ saturation: 1.1, brightness: 1.03 }).webp({ quality: Number(opt('--quality', 82)), effort: 6 }).toFile(o); const kb = fs.statSync(o).size / 1024; sum += kb; if (kb > LIMIT) bad++; console.log(kb > LIMIT ? 'NG' : 'OK', id, Math.round(kb), 'KB'); } }));
  await br.close(); console.log(`${ids.length}枚 計${Math.round(sum)}KB`);
  if (SHEET) { const n = 5, w = 380, r = Math.ceil(ids.length / n); await sharp({ create: { width: n * w, height: r * w, channels: 3, background: '#1b1420' } }).composite(await Promise.all(ids.map(async (id, i) => ({ input: await sharp(path.join(OUT, `bq${ch}_bg_${id}.webp`)).resize(w - 6).toBuffer(), left: (i % n) * w + 3, top: Math.floor(i / n) * w + 3 })))).jpeg({ quality: 86 }).toFile(SHEET); }
  process.exit(bad ? 1 : 0);
})();
