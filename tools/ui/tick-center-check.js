#!/usr/bin/env node
// 丸い印の中のチェックが、丸の真ん中にあるかを測る(2027-01-01 社長「チェックの位置がずれてる」)。
//   node tools/ui/tick-center-check.js [--shots <フォルダ>] [--root <版の置き場>] [--webkit]
//     --root   … monster-hero/ を含む別の版を測る(直す前との比べ。無い絵はリポジトリから配る)
//     --webkit … iPhone の Safari と同じ WebKit で測る(外へは出さない: 手元以外の通信を止め、Service Worker も止める)
//
// 【見ること】
//   ① 原稿: 丸い印の中に字の「✓」をじかに置いていない(字体ごとにずれる)。形の部品 TickMark / tickBackground を使う
//   ② 実物: 本物の部品と本物の CSS を本物のページの上に描き、チェックを出した絵と消した絵の差から、チェックの端から端までの真ん中を取り、丸の真ん中と比べる。0.5px まで
// 大きさは 390×844・320×568・844×390・文字140%。
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), val = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : ''; };
const BASE = val('--root') ? path.resolve(val('--root')) : ROOT, SHOTS = val('--shots') && path.resolve(val('--shots')), WEBKIT = args.includes('--webkit');
const LIMIT = 0.5;
let bad = 0; const check = (name, ok, note = '') => { if (!ok) bad += 1; console.log(`${ok ? 'OK' : 'NG'} ${name}${note ? ` … ${note}` : ''}`); };

// ---- ① 原稿 ----
if (BASE === ROOT) {
  const dir = path.join(ROOT, 'monster-hero/src/parts'), hits = [];
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.jsx'))) fs.readFileSync(path.join(dir, f), 'utf8').split('\n').forEach((line, i) => {
    const cls = /rounded-full[^"`>]*["`]\}?>\s*[✓✔]\s*</.test(line), css = /content:\s*["'][✓✔]["'][^}]*border-radius:\s*(50%|999px)/.test(line), inl = /borderRadius:\s*999[^>]*\}\}>\{[^}]*['"][✓✔]['"]/.test(line);
    if (cls || css || inl) hits.push(`${f}:${i + 1}`);
  });
  check('丸い印の中に字の「✓」を置いていない(TickMark / tickBackground を使う)', !hits.length, hits.join(' '));
}

// ---- ② 実物 ----
let playwright, sharp;
try { playwright = require('playwright'); } catch (_) { try { playwright = require(path.join(ROOT, 'tools/node_modules/playwright')); } catch (e) { console.log('SKIP: playwright が無い'); process.exit(bad ? 1 : 0); } }
sharp = require(path.join(ROOT, 'tools/node_modules/sharp'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]); const f = [path.join(BASE, rel), path.join(ROOT, rel)].find((p) => p.startsWith(ROOT) && fs.existsSync(p) && fs.statSync(p).isFile());
  if (!f || /\.(mp3|m4a)$/.test(rel)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
// [名前, 描く物(ページの中で作る), 丸のセレクタ]
const CASES = [
  ['設定の入・切(自動ダウンロード)', 'lamp', '.mhg-lamp-dot'],
  ['モンサクの札の印', 'moncard', '.mcd-ck'],
  ['モンサクの覚えた技', 'tech', '.tc.got'],
  ['モンサクの段取り', 'steps', 'span.ok'],
  ['育成の済んだ段', 'phase', '.mh-ph-step-done'],
  ['助手ライフの今日の丸', 'lifeday', '[data-h]'],
  ['寄付の札の印', 'donate', '[data-h]'],
  ['おうえん・相棒の選んだ印', 'buddy', '[data-h]'],
];
const COND = [['390x844', 390, 844, 100], ['320x568', 320, 568, 100], ['844x390', 844, 390, 100], ['390x844-字140%', 390, 844, 140]];
const DSF = 4;

async function mount(page) {
  await page.evaluate(() => {
    document.documentElement.setAttribute('data-mh-refresh', '1');
    const h = React.createElement, tick = typeof TickMark === 'undefined' ? '✓' : h(TickMark);
    const box = document.createElement('div'); box.id = 'tick-lab'; box.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#1a2723;color:#fff;overflow:auto;padding:12px';
    document.body.appendChild(box);
    if (!document.getElementById('tick-lab-css')) { const s = document.createElement('style'); s.id = 'tick-lab-css'; s.textContent = [typeof MSX_CSS === 'string' ? MSX_CSS : '', typeof MONSUC_CARD_CSS === 'string' ? MONSUC_CARD_CSS : ''].join('\n'); document.head.appendChild(s); }
    const wrap = (k, el) => h('div', { key: k, 'data-case': k, style: { margin: '0 0 10px', position: 'relative' } }, el);
    ReactDOM.render(h(React.Fragment, null,
      wrap('lamp', h(LampToggle, { on: true, label: '自動ダウンロード', style: { width: '100%' } })),
      wrap('moncard', h('div', { className: 'mcd', style: { position: 'relative', width: 110, height: 110, containerType: 'inline-size' } }, h('i', { className: 'mcd-ck' }, tick))),
      wrap('tech', h('div', { className: 'msx', style: { height: 84 } }, h('div', { className: 'msx-md-tg' }, h('div', { className: 'tc got', style: { position: 'relative', width: 60, height: 60 } })))),
      wrap('steps', h('div', { className: 'msx', style: { height: 84 } }, h('div', { className: 'v-steps' }, h('span', { className: 'ok' }, tick)))),
      wrap('phase', h(PhaseSteps, { plan: ['training', 'ally', 'slot'], current: 'slot', nextWave: 2 })),
      wrap('lifeday', h('i', { 'data-h': 1, className: 'grid h-5 w-5 place-items-center rounded-full text-[11px] not-italic bg-amber-300 text-slate-900' }, tick)),
      wrap('donate', h('span', { 'data-h': 1, className: 'relative flex h-5 w-5 items-center justify-center rounded-full bg-amber-300 font-black text-slate-950' }, tick)),
      wrap('buddy', h('b', { 'data-h': 1, className: 'relative flex h-6 w-6 items-center justify-center rounded-full bg-lime-400 text-[12px] font-black text-slate-950' }, tick))), box);
  });
  await page.waitForTimeout(150);
}
// 出した絵と消した絵の差の、端から端まで(px)
async function inkBox(page, rect) {
  const clip = { x: Math.floor(rect.x) - 2, y: Math.floor(rect.y) - 2, width: Math.ceil(rect.width) + 5, height: Math.ceil(rect.height) + 5 };
  const raw = async () => sharp(await page.screenshot({ clip })).removeAlpha().greyscale().raw().toBuffer({ resolveWithObject: true });
  const a = await raw();
  await page.evaluate(() => document.getElementById('tick-lab').setAttribute('data-hide', '1'));
  const b = await raw();
  await page.evaluate(() => document.getElementById('tick-lab').removeAttribute('data-hide'));
  const { width, height } = a.info; let l = 1e9, r = -1, t = 1e9, bt = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (Math.abs(a.data[y * width + x] - b.data[y * width + x]) > 50) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); bt = Math.max(bt, y); }
  if (r < 0) return null;
  const k = width / clip.width; return { cx: clip.x + (l + r + 1) / 2 / k, cy: clip.y + (t + bt + 1) / 2 / k };
}
(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const port = server.address().port, origin = `http://127.0.0.1:${port}`;
  const browser = WEBKIT ? await playwright.webkit.launch() : await playwright.chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: DSF, serviceWorkers: 'block', isMobile: true, hasTouch: true });
    await ctx.route((u) => u.origin !== origin, (r) => r.abort());
    const page = await ctx.newPage(); await page.goto(`${origin}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => { try { return !!LampToggle && !!PhaseSteps && !!document.querySelector('#root > *'); } catch (_) { return false; } }, null, { timeout: 90000 });
    // 済んだ段の地だけ単色にする(照りの白と重なって、チェックの端が測れないため)
    await page.addStyleTag({ content: '#tick-lab .mh-ph-step-done{background:#053b2c!important}#tick-lab *,#tick-lab *::before,#tick-lab *::after{animation:none!important;transition:none!important}[data-hide] [data-tick]{visibility:hidden}[data-hide] .mhg-lamp-dot::after{opacity:0!important}[data-hide] :is(.mcd-ck,.ok,.mh-ph-step-done,[data-h]){color:transparent!important}[data-hide] .tc.got::after{color:transparent!important;background:#22c55e!important}' });
    await mount(page);
    for (const [tag, w, h, scale] of COND) {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate((z) => { const e = document.getElementById('tick-scale') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'tick-scale' })); e.textContent = z === 100 ? '' : `html,body{-webkit-text-size-adjust:${z}%!important;text-size-adjust:${z}%!important}`; }, scale);
      await page.waitForTimeout(150);
      const rows = [];
      for (const [name, key, sel] of CASES) {
        const loc = page.locator(`[data-case="${key}"] ${sel}`).first(); await loc.scrollIntoViewIfNeeded();
        const rect = await loc.evaluate((e, k) => { const q = e.getBoundingClientRect(); if (k !== 'tech') return { x: q.x, y: q.y, width: q.width, height: q.height }; const s = getComputedStyle(e, '::after'), W = parseFloat(s.width), H = parseFloat(s.height); return { x: q.left + e.clientLeft + e.clientWidth - 2 - W, y: q.top + e.clientTop + 2, width: W, height: H }; }, key);
        const ink = await inkBox(page, rect); if (!ink) { rows.push([name, null]); continue; }
        rows.push([name, ink.cx - rect.x - rect.width / 2, ink.cy - rect.y - rect.height / 2]);
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); const m = 6; await page.screenshot({ path: path.join(SHOTS, `${key}-${tag.replace('%', '')}.png`), clip: { x: rect.x - m, y: rect.y - m, width: rect.width + m * 2, height: rect.height + m * 2 } }); }
      }
      for (const [name, dx, dy] of rows) check(`${tag} ${name}`, dx !== null && Math.abs(dx) <= LIMIT && Math.abs(dy) <= LIMIT, dx === null ? 'チェックが見えない' : `右へ ${dx.toFixed(2)}px・下へ ${dy.toFixed(2)}px`);
    }
  } finally { await browser.close(); server.close(); }
  console.log(bad ? `\nNG ${bad} 件` : '\nすべてOK'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
