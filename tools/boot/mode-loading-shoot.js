#!/usr/bin/env node
// 途中のロード(HOME からモードを開いた時・曲や対戦が始まる前)で、押してから画面が出るまでに何が見えているかを、コマの写真と時間で残す道具。
//   node tools/boot/mode-loading-shoot.js <出力> [--slow] [--only beat,card,…]
// --slow … CPU を4分の1・回線を 8Mbps にして、遅い端末をまねる。大型アプデの印は入で撮る(--old で切)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
let playwright; try { playwright = require('playwright'); } catch (_) { console.log('SKIP: playwright が無い'); process.exit(0); }
const sharp = require(path.join(ROOT, 'tools/node_modules/sharp'));
const { openSession } = require('../playbot/lib/session'); const { prepareVeteran } = require('../playbot/lib/seeds'); const { SCENES } = require('../browser/visual-scenes');
const args = process.argv.slice(2), OUT = path.resolve(args[0]), SLOW = args.includes('--slow'), OLD = args.includes('--old');
const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const home = (label) => async (s) => { await s.page.evaluate((l) => { const b = [...document.querySelectorAll('button')].find((x) => (x.getAttribute('aria-label') || x.innerText || '').replace(/\s/g, '').includes(l)); if (b) b.click(); }, label); await s.wait(5000); };
const scene = (id) => async (s) => { await SCENES.find((x) => x.id === id).go(s); await s.wait(1500); };
const JOBS = { beat: ['モンヒロビートを開く', home('モンヒロビート')], battle: ['モンヒロバトルを開く', home('モンヒロバトル')], monsuc: ['モンヒロサクセスを開く', home('モンヒロサクセス')], card: ['MFバトルカードを開く', home('MFバトルカード')], life: ['助手ライフを開く', home('助手ライフ')], temple: ['神殿を開く', home('神殿')], song: ['モンヒロビートの曲が始まる前', scene('beat-play')], fight: ['モンヒロバトルの対戦が始まる前', scene('battle-play')] };
async function run(id, port) {
  const [name, go] = JOBS[id], dir = path.join(OUT, id); fs.mkdirSync(dir, { recursive: true });
  const s = await openSession({ playwright, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out: dir, rand: () => 0.4, persona: id, report: { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() } });
  const p = s.page; if (!OLD) await p.addInitScript(() => localStorage.setItem('mh_home_refresh_preview_proto', '1'));
  await p.addInitScript(() => { window.__clicks = []; addEventListener('click', () => window.__clicks.push(Date.now()), true); });
  try {
    await prepareVeteran(s); await s.backHome(); for (let i = 0; i < 4; i++) { await p.waitForTimeout(700); await s.dismissOverlays(10); }
    await p.screenshot({ path: path.join(dir, 'home.png') });
    const cdp = await p.context().newCDPSession(p);
    if (SLOW) { await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 120, downloadThroughput: 1e6, uploadThroughput: 5e5 }); }
    const frames = []; cdp.on('Page.screencastFrame', (f) => { frames.push({ t: f.metadata.timestamp * 1000, d: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 70, everyNthFrame: 1 });
    await p.evaluate(() => { window.__clicks = []; }); await go(s).catch((e) => console.log('  ', id, String(e.message).slice(0, 80)));
    await cdp.send('Page.stopScreencast'); const clicks = await p.evaluate(() => window.__clicks); const t0 = ['beat', 'battle', 'monsuc', 'card', 'life', 'temple'].includes(id) ? clicks[0] : clicks[clicks.length - 1];
    const at = [0, 150, 350, 600, 1000, 1500, 2200, 3200, 4500], pics = [];
    for (const ms of at) { const f = [...frames].reverse().find((x) => x.t <= t0 + ms) || frames[0]; if (f) pics.push(await sharp(Buffer.from(f.d, 'base64')).resize({ width: 195 }).png().toBuffer()); }
    const m = await sharp(pics[0]).metadata(); await sharp({ create: { width: pics.length * 203, height: m.height, channels: 3, background: '#fff' } }).composite(pics.map((input, i) => ({ input, left: i * 203, top: 0 }))).png().toFile(path.join(OUT, `${id}.png`));
    // いちばん長く絵が止まった時間と、最後に大きく変わった時刻
    const after = frames.filter((f) => f.t >= t0), small = []; for (const f of after) small.push({ t: f.t - t0, b: await sharp(Buffer.from(f.d, 'base64')).resize(24, 52, { fit: 'fill' }).greyscale().raw().toBuffer() });
    let first = null, settle = 0; for (let i = 1; i < small.length; i++) { let d = 0; for (let k = 0; k < small[i].b.length; k++) d += Math.abs(small[i].b[k] - small[i - 1].b[k]); d /= small[i].b.length; if (d > 6) { if (first === null) first = small[i].t; settle = small[i].t; } }
    console.log(`${name}: 最初に替わる ${first === null ? '—' : Math.round(first)}ms・最後に大きく替わる ${Math.round(settle)}ms(押してから)・コマ ${after.length}`);
  } catch (e) { console.log(`${name}: 撮れない ${String(e.message).slice(0, 120)}`); } finally { await s.close(); }
}
(async () => {
  const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => server.listen(0, ok));
  const ids = only || Object.keys(JOBS); for (let i = 0; i < ids.length; i += 2) await Promise.all(ids.slice(i, i + 2).map((id) => run(id, server.address().port))); // 時間を測るので2つずつ
  server.close(); process.exit(0);
})();
