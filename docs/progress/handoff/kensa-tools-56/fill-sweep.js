// fill-sweep.js: iPhone のアイコンから開いた形で、見た目の点検の場面を全部開き、押す物が切り欠き・下の線に入っていないか、画面が下の端まで届くかを測る
//   ROOT=<写し> MODE=on|off H=short|full KIND=scene|win SIZE=tate|yoko SHARD=i/n OUT=<json> PORT=<口> [ONLY=id,id] [SHOT=<置き場>] node fill-sweep.js
const path = require('path'), http = require('http'), fs = require('fs'), ROOT = process.env.ROOT, E = process.env;
const pw = require(path.join(ROOT, 'tools/node_modules/playwright')), { setSafeArea, measureSafeArea } = require(path.join(ROOT, 'tools/browser/stable-shot.js'));
const SIZE = E.SIZE || 'tate', [W, H] = { tate: [390, 844], yoko: [844, 390] }[SIZE], SA = SIZE === 'tate' ? { top: 47, bottom: 34, left: 0, right: 0 } : { top: 0, bottom: 21, left: 47, right: 47 };
const SHORT = E.H === 'short' && SIZE === 'tate', RAW = SHORT ? H - 47 : H, [si, sn] = (E.SHARD || '0/1').split('/').map(Number);
const launch = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = async (o) => { const b = await launch(o), nc = b.newContext.bind(b);
  b.newContext = async (c) => { const ctx = await nc({ ...c, serviceWorkers: 'block' }), np = ctx.newPage.bind(ctx);
    await ctx.addInitScript(([mode, raw, short]) => {
      Object.defineProperty(navigator, 'standalone', { value: true, configurable: true }); if (mode === 'off') localStorage.setItem('mh_screen_fill_v1', 'off'); else localStorage.removeItem('mh_screen_fill_v1');
      if (short) { const d = Object.getOwnPropertyDescriptor(window, 'innerHeight'); Object.defineProperty(window, 'innerHeight', { configurable: true, enumerable: true, set: d.set, get: () => raw }); }
    }, [E.MODE, RAW, SHORT]);
    ctx.newPage = async () => { const p = await np(); await setSafeArea(ctx, p, SA);
      if (SHORT) await p.route(/monster-hero\/(index\.html)?(\?|$)/, async (r) => { let t = fs.readFileSync(path.join(ROOT, 'monster-hero/index.html'), 'utf8'); t = t.replace(/100svh(?=[ ;)])/g, 'var(--sim-svh)').replace('</head>', `<style>:root{--sim-svh:${RAW}px}html{height:var(--sim-svh)!important;contain:layout}</style></head>`); await r.fulfill({ status: 200, contentType: 'text/html', body: t }); });
      return p; }; return ctx; }; return b; };
const look = async (page) => { const bad = await page.evaluate(measureSafeArea, SA), g = await page.evaluate(([H]) => { const f = document.createElement('div'); f.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none'; document.body.appendChild(f); const fb = f.getBoundingClientRect().bottom; f.remove();
  const a = document.querySelector('.mh-app'); return { ih: innerHeight, fill: document.documentElement.hasAttribute('data-mh-fill'), fixed: fb, app: a ? Math.round(a.getBoundingClientRect().bottom) : 0, sy: scrollY, rot: !!document.querySelector('[data-mh-view-rotation="true"]') }; }, [H]); return { bad, g }; };
(async () => {
  const res = {}, save = () => fs.writeFileSync(E.OUT, JSON.stringify(res)); const only = (E.ONLY || '').split(',').filter(Boolean);
  const pic = async (page, id) => { if (E.SHOT) { fs.mkdirSync(E.SHOT, { recursive: true }); await page.screenshot({ path: path.join(E.SHOT, `${id}-${E.MODE}.png`) }); } };
  if (E.KIND === 'win') {
    const T = require(path.join(ROOT, 'tools/ui/window-look-shoot.js')), { SCENES } = require(path.join(ROOT, 'tools/ui/window-look-scenes.js')); T.SIZES[SIZE] = [W, H];
    const s = await T.openPage(pw, SIZE); for (const sc of SCENES.filter((x, i) => i % sn === si && (!only.length || only.includes(x.id)))) {
      const ev = s.page.evaluate.bind(s.page); let got = null, n = 0; // 開いた直後(__look を呼んだ後)に測る
      s.page.evaluate = async (f, a) => { const r = await ev(f, a); if (/__look\(/.test(String(f))) { got = { ...(await (async () => { s.page.evaluate = ev; const x = await look(s.page); await pic(s.page, sc.id); return x; })()), open: r.open }; } return r; };
      const { err } = await T.openScene(s, sc, ''); s.page.evaluate = ev; res[sc.id] = got || { err }; save();
      if (await ev(() => !document.querySelector('.mh-app') || !document.body.innerText.trim()).catch(() => true)) { await s.page.reload(); await s.boot(); await s.dismissOverlays(10); }
    } await s.close();
  } else {
    const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
    const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); await new Promise((z) => srv.listen(Number(E.PORT), z));
    const { openSession } = require(path.join(ROOT, 'tools/playbot/lib/session')), { prepareVeteran } = require(path.join(ROOT, 'tools/playbot/lib/seeds')), { SCENES } = require(path.join(ROOT, 'tools/browser/visual-scenes'));
    let seed = 12345; const rand = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 2 ** 32; };
    const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() }, bot = path.join(path.dirname(E.OUT), `bot${E.PORT}`); fs.mkdirSync(bot, { recursive: true });
    const s = await openSession({ playwright: pw, pageUrl: `http://localhost:${E.PORT}/monster-hero/index.html`, port: Number(E.PORT), out: bot, rand, persona: 'fill', report, viewport: { width: W, height: H }, contextOptions: { viewport: { width: W, height: H }, hasTouch: true, isMobile: true } });
    await prepareVeteran(s); await s.boot();
    for (const sc of SCENES.filter((x, i) => i % sn === si && (!only.length || only.includes(x.id)))) { let ok = false;
      try { await s.backHome(); await s.dismissOverlays(10); ok = await sc.go(s); } catch (e) { ok = false; } if (!ok) { res[sc.id] = { err: '開けない' }; save(); continue; }
      await s.wait(700); try { const a = await look(s.page); await pic(s.page, sc.id); await s.page.evaluate(() => document.querySelectorAll('*').forEach((e) => { if (e.scrollHeight > e.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)) e.scrollTop = e.scrollHeight; })); await s.wait(250); const b = await look(s.page); res[sc.id] = { bad: [...a.bad, ...b.bad.map((x) => ({ ...x, end: 1 }))], g: a.g }; } catch (e) { res[sc.id] = { err: String(e).slice(0, 120) }; } save(); }
    await s.close(); srv.close();
  }
  console.log('FIN', Object.keys(res).length); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
