// モンヒロサクセスの季節の行事の小物の絵を作る(自作の立体・外の絵は使わない)
//   three・opentype.js・題字の字体(Mochiy Pop One・SIL OFL 1.1)は、別の場所に npm で入れて、そのフォルダを渡す:
//     npm i three@0.170 opentype.js @expo-google-fonts/mochiy-pop-one
//     node tools/success/season-props/render.js --mods <入れたフォルダ>/node_modules [--only tree,box,…] [--out <フォルダ>]
//   試合の終わり・優勝・育成の終わりの題字と表彰台: --set ending(出す先 monster-hero/images/success/ending)
//   出す先: monster-hero/images/success/season/xmas/<名前>.webp と、ツリーの灯りの場所 tree-lights.json(画面の表 MSX_XM_LIGHTS へ写す)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'); const ROOT = path.join(__dirname, '..', '..', '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const mods = path.resolve(arg('--mods', 'node_modules')), SET = arg('--set', 'xmas'), out = arg('--out', path.join(ROOT, SET === 'ending' ? 'monster-hero/images/success/ending' : 'monster-hero/images/success/season/xmas')), only = arg('--only', '').split(',').filter(Boolean);
const TITLE = ['雪の夜の', 'プレゼント'];
// [種類, id, 引数, ファイルの名前, 幅, 高さ, 余白を切るか]
const LIST = SET === 'ending' ? [
  ...[['win', 'gold', ['勝ち！']], ['lose', 'calm', ['負け…']], ['draw', 'blue', ['引き分け']], ['champ', 'gold', ['優勝！']], ['through', 'gold', ['勝ち抜け！']], ['over', 'calm', ['育成は', 'ここまで…']]].map(([n, pal, t]) => ['title', pal, t, `w-${n}`, 0, n === 'over' ? 360 : 260, true]),
  ['podium', '', null, 'podium', 720, 0, true],
] : [
  ...['red', 'blue', 'green'].flatMap((c) => [['box', c, 'body', `box-${c}`, 480, 480, false], ['box', c, 'lid', `lid-${c}`, 480, 480, false]]),
  ...['life', 'pow', 'wise', 'hit', 'eva', 'tough'].map((k) => ['toy', k, null, `toy-${k}`, 256, 256, true]),
  ['tree', '', null, 'tree', 0, 960, true], ['ornament', '', null, 'ornament', 320, 400, false],
  ...['red', 'gold', 'blue', 'green'].flatMap((c) => ['on', 'off'].map((s) => ['bulb', c, s, `bulb-${c}-${s}`, 96, 96, false])),
  ...['on', 'off'].map((s) => ['goal', '', s, `goal-${s}`, 160, 160, false]), ['title', '', 'TITLE', 'title', 0, 430, true],
  ...[['great', 'gold', '大成功！'], ['good', 'blue', '成功！'], ['perfect', 'gold', 'ぴったり！'], ['nice', 'blue', 'いいね！'], ['close', 'calm', 'おしい！']].map(([n, pal, t]) => ['title', pal, [t], `w-${n}`, 0, 190, true]),
];
(async () => {
  const { chromium } = require(path.join(ROOT, 'tools/node_modules/playwright')); const sharp = require(path.join(ROOT, 'tools/node_modules/sharp'));
  const ot = require(path.join(mods, 'opentype.js')); const buf = fs.readFileSync(path.join(mods, '@expo-google-fonts/mochiy-pop-one/400Regular/MochiyPopOne_400Regular.ttf'));
  const font = ot.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)); const u = font.unitsPerEm;
  const glyphs = (L) => L.map((ln, li) => { const w = ln.length * 1.02, k = 1; return [...ln].map((c, i) => ({ x: (i * 1.02 - w / 2) * k, y: li ? -1.2 : 0, cmds: font.charToGlyph(c).getPath(0, 0, 1, {}, font).commands })); }); void u;
  const page0 = '<!doctype html><script type="importmap">{"imports":{"three":"/m/three/build/three.module.js"}}</script><body><script type="module" src="/scene.js"></script>';
  const srv = http.createServer((q, r) => { const p = q.url.split('?')[0]; if (p === '/') { r.setHeader('content-type', 'text/html'); return r.end(page0); } const f = p.startsWith('/m/') ? path.join(mods, p.slice(3)) : path.join(__dirname, 'scene.js'); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', 'text/javascript'); return r.end(fs.readFileSync(f)); }).listen(0);
  await new Promise((ok) => srv.once('listening', ok));
  const b = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('エラー', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text()));
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => window.READY, null, { timeout: 60000 }); fs.mkdirSync(out, { recursive: true }); let sum = 0;
  for (let [kind, id, a, name, w, h, trim] of LIST) {
    if (only.length && !only.includes(kind) && !only.includes(name)) continue;
    const d = await p.evaluate(([k, i, x]) => window.draw(k, i, x), [kind, id, kind === 'title' ? glyphs(a === 'TITLE' ? TITLE : a) : a]); let im = sharp(Buffer.from(d.url.split(',')[1], 'base64')); let cut = null; if (trim) { const M = await im.metadata(), q = await im.trim({ threshold: 4 }).toBuffer({ resolveWithObject: true }); cut = { W: M.width, H: M.height, l: -q.info.trimOffsetLeft, t: -q.info.trimOffsetTop, w: q.info.width, h: q.info.height }; im = sharp(q.data); if (w === 0) { w = Math.round(h * cut.w / cut.h); console.log(name, w, h); } if (h === 0) { h = Math.round(w * cut.h / cut.w); console.log(name, w, h); } }
    const f = path.join(out, `${name}.webp`); await im.resize(w, h, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 86, alphaQuality: 90 }).toFile(f); sum += fs.statSync(f).size; console.log(name, Math.round(fs.statSync(f).size / 1024), 'KB');
    if (d.pts) fs.writeFileSync(path.join(__dirname, 'tree-lights.json'), JSON.stringify(d.pts.map(([x, y]) => [(x * cut.W - cut.l) / cut.w, (y * cut.H - cut.t) / cut.h].map((v) => Math.round(v * 1000) / 1000))));
  }
  if (SET !== 'xmas') { console.log('合計', Math.round(sum / 1024), 'KB'); await b.close(); srv.close(); return; }
  // 回る光の筋(CSS のぼかしや円すいの塗りより軽いので、1枚の絵にしておく)
  for (const [name, c, o] of [['ray-gold', '#ffe48a', 0.62], ['ray-white', '#ffffff', 0.4]]) {
    if (only.length && !only.includes(name)) continue; const w = Array.from({ length: 18 }, (_, i) => { const t = i * Math.PI / 9, q = t + 0.15; return `<path d="M320 320L${320 + Math.cos(t) * 330} ${320 + Math.sin(t) * 330}L${320 + Math.cos(q) * 330} ${320 + Math.sin(q) * 330}Z"/>`; }).join('');
    const f = path.join(out, `${name}.webp`); await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640"><defs><radialGradient id="g"><stop offset=".08" stop-color="${c}" stop-opacity="${o}"/><stop offset=".95" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><g fill="url(#g)" ><mask id="m"><rect width="640" height="640" fill="#000"/><g fill="#fff">${w}</g></mask><circle cx="320" cy="320" r="320" mask="url(#m)"/></g></svg>`)).webp({ quality: 80, alphaQuality: 80 }).toFile(f); console.log(name, Math.round(fs.statSync(f).size / 1024), 'KB');
  }
  console.log('合計', Math.round(sum / 1024), 'KB'); await b.close(); srv.close();
})();
