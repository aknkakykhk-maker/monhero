// 案の画面を描く。ゲームの画面(字の形・石の絵が読める所)の上に重ねて撮る: node draw.js <出力フォルダ> [movie]
const fs = require('fs'), path = require('path'), B = require('/tmp/claude-0/s/062009717629/scratchpad/bench/bench4.js'); const M = require('./mock.js');
const [,, out, mode] = process.argv; fs.mkdirSync(out, { recursive: true }); const D = __dirname; const uri = (f) => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(D, f)).toString('base64');
(async () => {
  const s = await B.open('songs', process.env.REFRESH !== '0'), p = s.page;
  const put = async (h, [w, H]) => { const v = p.viewportSize(); if (v.width !== w || v.height !== H) await p.setViewportSize({ width: w, height: H }); await p.evaluate(([css, html]) => { document.getElementById('oxs')?.remove(); document.getElementById('oxr')?.remove(); const t = document.createElement('style'); t.id = 'oxs'; t.textContent = css; document.head.appendChild(t); const r = document.createElement('div'); r.id = 'oxr'; r.innerHTML = html; document.body.appendChild(r); }, [M.css, h]); await p.waitForTimeout(250); };
  if (mode === 'movie') {
    const pick = (i) => i < 48 ? 'a' : i < 63 ? 'b' : i < 78 ? 'c' : i < 141 ? 'd' : i < 156 ? 'e' : 'f';
    await put(M.html({ size: 'tate', on: 'speed', frame: uri('a/0000.jpg') }), [390, 844]);
    // 指の印(押した所)
    await p.evaluate(() => { const f = document.createElement('div'); f.id = 'fg'; f.style.cssText = 'position:fixed;z-index:2147483600;width:44px;height:44px;margin:-22px;border-radius:50%;background:#ffffff80;box-shadow:0 0 0 2px #fff,0 2px 8px #000;opacity:0;pointer-events:none'; document.body.appendChild(f); });
    const T = [[48, '+', { speed: '7.0' }], [63, '+', { speed: '8.0' }], [78, '+', { speed: '9.0' }], [126, 'size', {}], [141, '+', { size: '110%' }], [156, '+', { size: '120%' }]]; let vals = {}, on = 'speed';
    for (let i = 0; i < 199; i++) {
      const hit = T.find((t) => t[0] === i); if (hit) { if (hit[1] === 'size') on = 'size'; vals = { ...vals, ...hit[2] }; }
      const near = T.find((t) => i >= t[0] - 1 && i < t[0] + 5), press = near && near[1] === '+' ? '+' : '';
      const html = M.html({ size: 'tate', on, vals, press, dirty: Object.keys(vals).length > 0, frame: uri(`${pick(i)}/${String(i).padStart(4, '0')}.jpg`) });
      await p.evaluate(async ([html, near]) => { const r = document.getElementById('oxr'); r.innerHTML = html; await r.querySelector('.phone img').decode(); const f = document.getElementById('fg'); if (near) { const e = near === '+' ? r.querySelectorAll('.pm')[1] : r.querySelectorAll('.st')[1]; const b = e.getBoundingClientRect(); f.style.left = b.left + b.width / 2 + 'px'; f.style.top = b.top + b.height * .62 + 'px'; f.style.opacity = 1; } else f.style.opacity = 0; }, [html, near ? near[1] : '']);
      await p.screenshot({ path: path.join(out, `${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 92 });
    }
    console.log('MOVIE DONE'); process.exit(0);
  }
  const shot = async (name, h, vp) => { await put(h, vp); await p.screenshot({ path: path.join(out, name + '.png') }); };
  await shot('new-tate', M.html({ size: 'tate', frame: uri('still-tate/0000.jpg') }), [390, 844]);
  await shot('new-s320', M.html({ size: 's320', frame: uri('still-s320/0000.jpg') }), [320, 568]);
  await shot('new-yoko', M.html({ size: 'yoko', frame: uri('still-yoko/0000.jpg') }), [844, 390]);
  await shot('deep-tate', M.deep({ size: 'tate', frame: uri('still-tate/0000.jpg') }), [390, 844]);
  await shot('shelf-tate', M.deep({ size: 'tate', shelf: 'note', frame: uri('still-tate/0000.jpg') }), [390, 844]);
  await shot('deep-s320', M.deep({ size: 's320', frame: uri('still-s320/0000.jpg') }), [320, 568]);
  console.log('DRAW DONE'); process.exit(0);
})().catch((e) => { console.log('DRAW FAILED', String(e && e.stack || e).slice(0, 500)); process.exit(1); });
