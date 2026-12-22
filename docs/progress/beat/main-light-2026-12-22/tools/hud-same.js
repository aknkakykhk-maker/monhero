// 判定の字の下の「FAST 12ms」と、500・1000コンボの虹色の数字を、2つの版で同じ場面にして拡大で並べる: node hud-same.js <前の置き場> <後の置き場> <絵.png>
const S = require('../../../../../tools/mode/lib/rhythm-play-session'), path = require('path');
const [before, after, out] = process.argv.slice(2);
const shoot = async root => {
  const p = await S.openPlay({ song: 'almagest', diff: 'HELL', view: '縦', from: 33000, lead: 700, raster: true, step: true, root: path.resolve(root), settings: { laneStyle: 'ECLIPSE_STILL', timingDisplay: 'MS' } });
  try {
    await p.page.evaluate(() => window.__mhStep.start(33000));
    return await p.page.evaluate(async () => {
      const V = window.__mhStep, H = RHYTHM_STAGE_HUD, run = window.__mhTestHooks.__mhPerfRun(), num = () => document.querySelector('[data-rhythm-combo]'), frame = () => V.frame(1000 / 60);
      for (let i = 0; i < 600 && !num(); i++) await frame();
      run.notes.forEach(n => { n.done = true; n._rhythmCanvasSettled = true; }); for (let i = 0; i < 90; i++) await frame();
      const cv = document.querySelector('[data-rhythm-note-canvas]'), gl = cv.getContext('webgl'), text = document.querySelector('[data-rhythm-judgment-text]'), shots = [];
      const combo = async v => { const el = num(), t = '0'.repeat(String(v).length); if (el.textContent !== t) el.textContent = t; H.combo(el, v, rhythmComboTier(v)); await frame(); };
      const grab = async (name, box) => {   // box … 板の中の場所(CSS px)
        const k = cv.width / cv.clientWidth, x = Math.round(box.x * k), y = Math.round(box.y * k), w = Math.round(box.w * k), h = Math.round(box.h * k), px = new Uint8Array(w * h * 4);
        V.after = () => gl.readPixels(x, cv.height - y - h, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); await frame(); V.after = null; shots.push({ name, w, h, px: Array.from(px) });
      };
      const area = cv.getBoundingClientRect(), near = (el, l, t, r, b) => { const q = el.getBoundingClientRect(); return { x: q.left - area.left - l, y: q.top - area.top - t, w: q.width + l + r, h: q.height + t + b }; };
      const small = text.nextElementSibling, s = small.getBoundingClientRect(), box = { x: s.left + s.width / 2 - area.left - 60, y: s.top - area.top - 4, w: 120, h: 24 };
      for (const [t, kind] of [['FAST 12ms', 'FAST'], ['SLOW 47ms', 'SLOW']]) { H.judgment(text, false, 'GREAT', '', t, kind); for (let i = 0; i < 30; i++) await frame(); await grab(t, box); }
      H.judgment(text, false, '', '', '', '');
      await combo(120); for (let v = 296; v <= 512; v++) await combo(v); for (let i = 0; i < 40; i++) await frame(); await grab('512コンボ', near(num(), 8, 8, 8, 8));
      for (let v = 796; v <= 1024; v++) await combo(v); for (let i = 0; i < 40; i++) await frame(); await grab('1024コンボ', near(num(), 8, 8, 8, 8));
      return shots;
    });
  } finally { await p.browser.close(); }
};
(async () => {
  const [a, b] = await Promise.all([shoot(before), shoot(after)]);
  const rows = a.map((x, i) => { const y = b[i]; let n = 0, m = 0; for (let k = 0; k < x.px.length; k += 4) { const d = Math.max(...[0, 1, 2, 3].map(j => Math.abs(x.px[k + j] - y.px[k + j]))); if (d) n++; m = Math.max(m, d); } console.log(`${x.name}: 違う画素 ${n} / ${x.w * x.h}・いちばん大きい差 ${m}`); return { ...x, px2: y.px, n }; });
  const { chromium } = require('../../../../../tools/node_modules/playwright'), br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), pg = await br.newPage({ viewport: { width: 1180, height: 400 }, deviceScaleFactor: 1 });
  await pg.setContent('<!doctype html><body style="margin:0;background:#0d1122;color:#fff;font:700 18px system-ui,\'Noto Sans CJK JP\',sans-serif"><div id=r style="display:grid;grid-template-columns:150px 1fr 1fr;gap:10px 14px;padding:14px;align-items:center"><span></span><b>前(第4弾まで)</b><b>後(第5弾)</b></div>');
  await pg.evaluate(rows => {
    const r = document.getElementById('r');
    for (const x of rows) {
      const l = document.createElement('span'); l.textContent = `${x.name} 違う画素 ${x.n}`; r.appendChild(l);
      for (const px of [x.px, x.px2]) { const c = document.createElement('canvas'); c.width = x.w; c.height = x.h; const g = c.getContext('2d'), d = g.createImageData(x.w, x.h); for (let y = 0; y < x.h; y++) for (let i = 0; i < x.w * 4; i++) d.data[y * x.w * 4 + i] = px[(x.h - 1 - y) * x.w * 4 + i]; g.putImageData(d, 0, 0); c.style.cssText = `width:${Math.min(490, x.w * 3)}px;image-rendering:pixelated;background:#1b2140;border:1px solid #39406a`; r.appendChild(c); }
    }
  }, rows);
  await (await pg.$('#r')).screenshot({ path: out }); await br.close();
})().catch(e => { console.error(e); process.exit(1); });
