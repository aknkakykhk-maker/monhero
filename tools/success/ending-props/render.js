// モンヒロサクセスの試合の終わり・優勝・育成の終わりの絵を作る(題字7つ・表彰台・回る光)と、技の伝授の的・巻物。自作の立体で、外の絵は使わない
//   three・opentype.js・題字の字体(Mochiy Pop One・SIL OFL 1.1)は、別の場所に npm で入れて、そのフォルダを渡す:
//     npm i three@0.170 opentype.js @expo-google-fonts/mochiy-pop-one
//     node tools/success/ending-props/render.js --mods <入れたフォルダ>/node_modules [--only w-win,podium,ray,…] [--out <フォルダ>]
//   出す先: monster-hero/images/success/ending/<名前>.webp。題字の幅が変わったら、画面の表 MSX_EN_W(56-monsuc-ending.jsx)の比も直す
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'); const ROOT = path.join(__dirname, '..', '..', '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const mods = path.resolve(arg('--mods', 'node_modules')), out = arg('--out', path.join(ROOT, 'monster-hero/images/success/ending')), only = arg('--only', '').split(',').filter(Boolean);
// [名前, 色の組, 字の行, 高さ]
const WORDS = [['w-win', 'gold', ['勝ち！'], 260], ['w-lose', 'calm', ['負け…'], 260], ['w-draw', 'blue', ['引き分け'], 260], ['w-champ', 'gold', ['優勝！'], 260], ['w-through', 'gold', ['勝ち抜け！'], 260], ['w-over', 'calm', ['育成は', 'ここまで…'], 360], ['w-learn', 'gold', ['覚えた！'], 260], ['w-ep1', 'sun', ['第1話'], 260], ['w-ep2', 'leaf', ['第2話'], 260], ['w-ep3', 'dusk', ['第3話'], 260], ['w-ep4', 'gold', ['第4話'], 260], ['w-epsp', 'night', ['特別な', '1話'], 360]];
(async () => {
  const { chromium } = require(path.join(ROOT, 'tools/node_modules/playwright')); const sharp = require(path.join(ROOT, 'tools/node_modules/sharp'));
  const ot = require(path.join(mods, 'opentype.js')); const buf = fs.readFileSync(path.join(mods, '@expo-google-fonts/mochiy-pop-one/400Regular/MochiyPopOne_400Regular.ttf'));
  const font = ot.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  // 字を並べる。「！」だけは、全角のます目のまん中ではなく、前の字のすぐ横に置く(ます目のまま置くと、字から離れて見える)。行は、墨のある所の左右でまん中にそろえる
  const GAP = 0.2, glyphs = (rows) => rows.map((ln, li) => {
    let ink = 0; const row = [...ln].map((c, i, all) => { const q = font.charToGlyph(c).getPath(0, 0, 1, {}, font), b = q.getBoundingBox(), x = (c === '！' || /\d/.test(c) || /\d/.test(all[i - 1] || '')) && i ? ink + (c === '！' ? GAP : 0.1) - b.x1 : i * 1.02; ink = x + b.x2; return { x, y: li ? -1.2 : 0, cmds: q.commands, l: x + b.x1, r: ink }; });
    const mid = (row[0].l + ink) / 2; return row.map(({ x, y, cmds }) => ({ x: x - mid, y, cmds }));
  });
  const page0 = '<!doctype html><script type="importmap">{"imports":{"three":"/m/three/build/three.module.js"}}</script><body><script type="module" src="/scene.js"></script>';
  const srv = http.createServer((q, r) => { const p = q.url.split('?')[0]; if (p === '/') { r.setHeader('content-type', 'text/html'); return r.end(page0); } const f = p.startsWith('/m/') ? path.join(mods, p.slice(3)) : path.join(__dirname, 'scene.js'); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', 'text/javascript'); return r.end(fs.readFileSync(f)); }).listen(0);
  await new Promise((ok) => srv.once('listening', ok));
  const b = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('エラー', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text()));
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => window.READY, null, { timeout: 60000 }); fs.mkdirSync(out, { recursive: true });
  const save = async (name, url, size) => { const cut = await sharp(Buffer.from(url.split(',')[1], 'base64')).trim({ threshold: 4 }).toBuffer(), f = path.join(out, `${name}.webp`), i = await sharp(cut).resize(size).webp({ quality: 86, alphaQuality: 90 }).toFile(f); console.log(name, i.width, i.height, `${Math.round(i.size / 1024)}KB`); };
  const want = (n) => !only.length || only.includes(n);
  for (const [name, pal, rows, height] of WORDS) if (want(name)) await save(name, await p.evaluate((a) => window.draw(...a), ['title', pal, glyphs(rows)]), { height });
  if (want('podium')) await save('podium', await p.evaluate((a) => window.draw(...a), ['podium', '', null]), { width: 720 });
  // 技の伝授の小物は images/success/teach へ
  for (const [name, width] of [['post', 440], ['scroll', 1000]]) if (want(name)) { fs.mkdirSync(path.join(path.dirname(out), 'teach'), { recursive: true }); await save(path.join('..', 'teach', name), await p.evaluate((a) => window.draw(...a), [name, '', null]), { width }); }
  // 回る光の筋(CSS の円すいの塗りより軽いので、1枚の絵にしておく)
  if (want('ray')) { const w = Array.from({ length: 18 }, (_, i) => { const t = i * Math.PI / 9, q = t + 0.15; return `<path d="M320 320L${320 + Math.cos(t) * 330} ${320 + Math.sin(t) * 330}L${320 + Math.cos(q) * 330} ${320 + Math.sin(q) * 330}Z"/>`; }).join(''); await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640"><defs><radialGradient id="g"><stop offset=".08" stop-color="#ffe48a" stop-opacity=".62"/><stop offset=".95" stop-color="#ffe48a" stop-opacity="0"/></radialGradient></defs><mask id="m"><rect width="640" height="640" fill="#000"/><g fill="#fff">${w}</g></mask><circle cx="320" cy="320" r="320" fill="url(#g)" mask="url(#m)"/></svg>`)).webp({ quality: 62, alphaQuality: 60 }).toFile(path.join(out, 'ray.webp')); }
  await b.close(); srv.close();
})();
