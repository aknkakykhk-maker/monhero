// ノーツの種類ごとの拡大写真を、版ごとに横へ並べた1枚を作る(ゲームには入らない道具)。写真は tools/mode/rhythm-view-types.js で撮る。
//   node docs/progress/beat/clear-view-2026-12-22/types-sheet.js <写真のフォルダ> <出力.jpg> "<題>" "now:今の月蝕,ac:前の A+C,new:今回" "タップ,ホールド,…"
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require(path.resolve(__dirname, '../../../../tools/node_modules/playwright'));
const [, , dir, out, title, vers, kinds] = process.argv, V = vers.split(',').map(v => v.split(':')), K = kinds.split(',');
const file = (k, v) => path.join(dir, `${k}-${v}.png`), size = f => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const [w, h] = size(file(K[0], V[0][0])), cw = 720, ch = Math.round(cw * h / w), gap = 14, W = V.length * cw + gap * (V.length + 1);
const uri = f => `data:image/png;base64,${fs.readFileSync(f).toString('base64')}`;
const html = `<meta charset="utf-8"><style>*{box-sizing:border-box;margin:0}body{width:${W}px;background:#0b0d1c;color:#fff;font-family:"IPAPGothic","Noto Sans CJK JP",sans-serif;padding:26px 0 ${gap}px}h1{font-size:58px;padding:0 ${gap + 8}px 16px}
.r{display:flex;gap:${gap}px;padding:0 ${gap}px}.c{width:${cw}px;font-size:46px;font-weight:700;text-align:center;padding:8px 0 10px;border-radius:10px}.c:last-child{background:#2b6cff}.c:not(:last-child){background:#23284a}
h2{font-size:44px;padding:20px ${gap + 8}px 8px;color:#ffe08a}img{width:${cw}px;height:${ch}px;display:block;border-radius:8px}</style><h1>${title}</h1><div class="r">${V.map(v => `<div class="c">${v[1]}</div>`).join('')}</div>`
  + K.map(k => `<h2>${k}</h2><div class="r">${V.map(v => `<img src="${uri(file(k, v[0]))}">`).join('')}</div>`).join('');
(async () => { const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), p = await b.newPage({ viewport: { width: W, height: 400 } }); await p.setContent(html); await p.waitForTimeout(200); await p.screenshot({ path: out, type: 'jpeg', quality: 90, fullPage: true }); await b.close(); console.log(out, Math.round(fs.statSync(out).size / 1024) + 'KB'); })();
