#!/usr/bin/env node
// 「もらう・達成した」演出の見本の動画を作る(いま / 新しい を並べる)。2026-12-22 オイワイくん
//   node tools/ui/reward-fx-sample.js shoot <now|new> <gift|level|special> <出すフォルダ> [幅x高さ]   1場面をコマに撮る(6本を同時に走らせてよい)
//   node tools/ui/reward-fx-sample.js still <gift|level|special> <幅x高さ> <出す png>            新しい側の最後の形を1枚
// いま = origin/main の本物の画面 / 新しい = 全画面の一新の枝(REV_NEW)の画面に reward-fx-proto.js を差し込んだ物
// 時計を SLOW 倍ゆっくりにして1コマずつ撮るので、撮る重さで動きが飛ばない(値はコマの名前 = 本当の時間のミリ秒)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const serveRev = require('../browser/serve-rev');
const { SCENES } = require('../browser/visual-scenes');
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');
const [mode, a, b, c, d] = process.argv.slice(2);
const still = mode === 'still';
const side = still ? 'new' : a, scene = still ? a : b;
const [W, H] = ((still ? b : d) || '390x844').split('x').map(Number);
const outPath = path.resolve(c);
const SLOW = 14, LONG = { gift: 2700, level: 3400, special: 4200 };
const REV = side === 'new' ? (process.env.REV_NEW || 'origin/claude/all-screens-refresh-20261222') : (process.env.REV_NOW || 'origin/main');
process.env.SHOT_DSF = process.env.SHOT_DSF || (still ? '1' : '1.5');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };

(async () => {
  const rev = serveRev.make(ROOT, REV);
  const server = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(ROOT + path.sep)) { r.writeHead(404); r.end(); return; }
    if (serveRev.serve(rev, ROOT, f, r, MIME[path.extname(f)])) return;
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port;
  const tmp = still ? path.join(path.dirname(outPath), '_bot') : outPath;
  fs.mkdirSync(tmp, { recursive: true });
  let seed = 12345; const rand = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 2 ** 32; };
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  const s = await openSession({ playwright: require('playwright'), pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out: tmp, rand, persona: 'reward-fx', report, viewport: { width: W, height: H } });
  s.page.on('pageerror', (e) => console.log('エラー', String(e).slice(0, 200)));
  await s.page.addInitScript((isNew) => {
    try { if (isNew) localStorage.setItem('mh_home_refresh_preview_proto', '1'); } catch (e) { /* 入れられなければ今の見た目 */ }
    // ゆっくりの時計: __slow(k) を呼んだ後は、時間が 1/k の速さで進む(CSS の動きは __slowCss が合わせる)
    const now = performance.now.bind(performance), st = window.setTimeout.bind(window), raf = window.requestAnimationFrame.bind(window), dn = Date.now.bind(Date);
    let k = 1, r0 = 0, v0 = 0; const v = () => v0 + (now() - r0) / k; const d0 = dn() - now();
    window.__slow = (n) => { v0 = v(); r0 = now(); k = n; window.__t0 = v0; };
    window.__at = () => v() - window.__t0;
    performance.now = v; Date.now = () => Math.floor(d0 + v());
    window.setTimeout = (f, ms = 0, ...r) => st(f, ms * k, ...r);
    window.requestAnimationFrame = (f) => raf(() => f(v()));
    window.__slowCss = () => { if (k > 1) document.getAnimations().forEach((x) => { if (Math.abs(x.playbackRate - 1 / k) > 1e-6) x.playbackRate = 1 / k; }); };
    if (isNew !== null) { const loop = () => { window.__slowCss(); raf(loop); }; raf(loop); }
  }, side === 'new');
  try {
    await prepareVeteran(s); await s.boot(); await s.backHome(); await s.dismissOverlays(10);
    const go = (id) => SCENES.find((x) => x.id === id).go(s);
    if (side === 'new') await s.page.addScriptTag({ path: path.join(__dirname, 'reward-fx-proto.js') });
    const slow = still ? 1 : SLOW;
    if (scene === 'gift') {
      await go('gift'); await s.wait(1200);
      if (side === 'new') await s.page.addStyleTag({ content: '[role="dialog"]:has([data-reward-receipt]),.mh-mframe:has([data-reward-receipt]){display:none!important}' });
      await s.page.evaluate(([k, isNew]) => {
        window.__slow(k);
        if (isNew) { const m = new MutationObserver(() => { const rows = [...document.querySelectorAll('[data-reward-receipt-row]')]; if (!rows.length) return; m.disconnect();
          window.RewardFx.small({ title: 'ギフトを受け取りました', rows: rows.map((r) => { const t = r.textContent.trim(), i = t.lastIndexOf('×'); return { name: t.slice(0, i).replace(/[^\p{L}\p{N}・ー ]/gu, '').trim(), amount: t.slice(i) }; }) }); }); m.observe(document.body, { childList: true, subtree: true }); }
        setTimeout(() => document.querySelector('[data-gift-claim-all]').click(), 250);
      }, [slow, side === 'new']);
    } else if (scene === 'level') {
      await s.wait(800);
      await s.page.evaluate(([k, isNew]) => { window.__slow(k); setTimeout(() => {
        if (!isNew) growthFxBreederLevel(17, 18, 'モンヒロくん');
        else window.RewardFx.happy({ label: 'ブリーダーLv', from: 17, to: 18, got: 'ブリーダーP <b>+1</b>' });
      }, 250); }, [slow, side === 'new']);
    } else {
      // いま: 本物の対戦を AUTO で最後まで進めて、優勝の画面が出た所から。新しい: 同じ所に出る演出なので、ホームの上で撮る
      if (side === 'now') {
        await s.page.evaluate((k) => { const m = new MutationObserver(() => { if (document.querySelector('[data-champion-screen]')) { m.disconnect(); window.__slow(k); window.__go = 1; } }); m.observe(document.body, { childList: true, subtree: true }); }, slow);
        go('battle-champion').catch(() => {});
        await s.page.waitForFunction(() => window.__go, null, { timeout: 420000, polling: 30 });
      } else {
        await s.page.evaluate((k) => { window.__slow(k); setTimeout(() => {
          const mon = ALL_PLAYER_MONSTERS.Mocchi; window.RewardFx.special({ small: 'Master をはじめてクリア', big: 'CHAMPION', art: mon.imgUrl, openSub: '新しい難易度が開いた', open: 'EXTREME', color: '#ff9f90' }); }, 250); }, slow);
      }
    }
    if (still) { await s.wait(scene === 'gift' ? 1300 : 2800); await s.page.screenshot({ path: outPath }); } else {
      let t = 0, n = 0;
      while (t < LONG[scene]) { t = await s.page.evaluate(() => { window.__slowCss(); return window.__at(); }); await s.page.screenshot({ path: path.join(outPath, `${String(Math.round(t)).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 }); n += 1; }
      console.log(`${side} ${scene}: ${n}コマ / ${Math.round(t)}ミリ秒`);
    }
  } finally { await s.close(); server.close(); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
