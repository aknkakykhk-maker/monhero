// 見本の絵を焼く: node <ここ>/bake.js [話の番号…] → art/<番号>.webp(1000四方)
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'); const S = require('./specs.js');
const M = path.resolve(__dirname, '../../../../monster-hero/images/monsters') + '/';
const only = process.argv.slice(2).map(Number);
(async () => { const br = await chromium.launch(); const todo = Object.keys(S).map(Number).filter((n) => !only.length || only.includes(n)); const one = async (n) => { const s = S[n], p = await br.newPage();
  const src = s.src ? 'data:image/png;base64,' + fs.readFileSync(M + s.src).toString('base64') : null;
  const out = await p.evaluate(async ({ defs, src, dye, w, h, size, flip, under, over }) => {
    const N = 1000, img = (u) => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ng(new Error('img')); i.src = u; });
    const svg = (g) => img('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="-100 -100 600 600">${defs}${g}</svg>`));
    const big = document.createElement('canvas'); big.width = big.height = 1200; const g = big.getContext('2d', { willReadFrequently: true });
    if (under) g.drawImage(await svg(under), 0, 0);
    if (src) { const i = await img(src), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const q = c.getContext('2d'); q.drawImage(i, 0, 0); const d = q.getImageData(0, 0, c.width, c.height), a = d.data, k = 400 / Math.max(i.width, i.height), f = eval(dye);
      for (let j = 0; j < a.length; j += 4) { if (!a[j + 3]) continue; const r = a[j] / 255, G = a[j + 1] / 255, b = a[j + 2] / 255, mx = Math.max(r, G, b), mn = Math.min(r, G, b), e = mx - mn, l = (mx + mn) / 2; const sa = e ? e / (1 - Math.abs(2 * l - 1)) : 0; let H = e ? (mx === r ? ((G - b) / e) % 6 : mx === G ? (b - r) / e + 2 : (r - G) / e + 4) * 60 : 0; if (H < 0) H += 360; const px = (j / 4) % c.width, py = (j / 4 - px) / c.width;
        const R = f(H, sa, l, px * k, py * k); const rgb = ([hh, s1, ll]) => { hh = ((hh % 360) + 360) % 360; s1 = Math.min(1, Math.max(0, s1)); ll = Math.min(1, Math.max(0, ll)); const C = (1 - Math.abs(2 * ll - 1)) * s1, X = C * (1 - Math.abs((hh / 60) % 2 - 1)), m = ll - C / 2; return [[C, X, 0], [X, C, 0], [0, C, X], [0, X, C], [X, 0, C], [C, 0, X]][Math.floor(hh / 60) % 6].map((v) => v + m); }; let t; if (Array.isArray(R[0])) { const A = rgb(R[0]), B = rgb(R[1]); t = A.map((v, z) => v + (B[z] - v) * R[2]); } else t = rgb(R); a[j] = t[0] * 255; a[j + 1] = t[1] * 255; a[j + 2] = t[2] * 255; }
      q.putImageData(d, 0, 0); g.drawImage(c, 200, 200, i.width * k * 2, i.height * k * 2); }
    if (over) g.drawImage(await svg(over), 0, 0);
    // 本体の外枠で切り抜き、まん中・下寄せ
    const d = g.getImageData(0, 0, 1200, 1200).data; let x0 = 1200, x1 = 0, y0 = 1200, y1 = 0; for (let y = 0; y < 1200; y++) for (let x = 0; x < 1200; x++) if (d[(y * 1200 + x) * 4 + 3] > 150) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const bw = (x1 - x0 + 1) * w, bh = (y1 - y0 + 1) * h, z = Math.min(N * .94 / bw, N * .91 / bh) * size, o = document.createElement('canvas'); o.width = o.height = N; const t = o.getContext('2d'); if (flip) { t.translate(N, 0); t.scale(-1, 1); } t.imageSmoothingQuality = 'high';
    t.drawImage(big, (N - bw * z) / 2 - x0 * w * z, N * .96 - bh * z - y0 * h * z, 1200 * w * z, 1200 * h * z); return o.toDataURL('image/webp', .9);
  }, { defs: require('./props.js').DEFS, src, dye: s.dye ? `(()=>{const near=(h,a,b)=>(a<=b?h>=a&&h<=b:h>=a||h<=b);const hs=(a,...r)=>{const [h,s,l]=a;for(const [lo,hi,dh,sm=1,lm=1,sn=.14] of r)if(near(h,lo,hi)&&s>=sn)return [h+dh,s*sm,l*lm];return a};const ss=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};return ${s.dye}})()` : '', w: s.w || 1, h: s.h || 1, size: s.size, flip: !!s.flip, under: s.under || '', over: s.over || '' });
  const b = Buffer.from(out.split(',')[1], 'base64'); fs.writeFileSync(path.join(__dirname, 'art', n + '.webp'), b); console.log(n, Math.round(b.length / 1024) + 'KB', s.src ? '元 ' + Math.round(fs.statSync(M + s.src).size / 1024) + 'KB' : '新規'); await p.close(); }; await Promise.all(Array.from({ length: 6 }, async () => { while (todo.length) await one(todo.shift()); })); await br.close(); })();
