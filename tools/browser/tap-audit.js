#!/usr/bin/env node
// タップの点検(2026-12-05 社長「ボタンのタップ関係けっこうおかしくなってない？全部確認したほうがよさそう」)。
//
// iPhone を名前で真似たブラウザ(isMobile・hasTouch)で HOME から指のタップだけで各場面へ進み、
// 場面の中の押せる物を1つずつ指でタップして、次を確かめる。
//   ・覆われ … ボタンの中の5点のどこかで、いちばん上に別の物(窓・お知らせ・広げた押せる範囲)が重なっている
//   ・効かない … 指で押しても、そのボタンに click が届かない(2回目で届けば「2回目で効く」)
//   ・別の物に届く … click が別の押せる物へ届いた
//   ・跳ねる … 押したあとに画面(スクロール)やボタンの位置が大きく動いた
// ゲームの動きは起こさない: 押した click はブラウザの入口(window の capture)で止める。
//   (onPointerDown など click 以外で動く部品だけは動く。その場合は場面を開き直す)
//
//   node tools/browser/tap-audit.js                         全場面(既定の場面 + ビート・モンサク・事件簿・レイド) × iPhone 13 / iPhone SE
//   node tools/browser/tap-audit.js --only home,life-top     場面を絞る(id は visual-shoot.js --list)
//   node tools/browser/tap-audit.js --devices "iPhone SE"    端末を絞る
//
// 結果: tools/out/tap-audit/<日時>/results.json・summary.md(git に入らない)
// 守ること: visual-shoot.js と同じ(にせの Supabase・手元以外の通信は止める・デバッグの合言葉は使わない)
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const { SCENES } = require('./visual-scenes');
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');

const argv = process.argv.slice(2);
const opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : ''; };
let playwright;
try { playwright = require('playwright'); } catch (e) { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); }

const only = opt('--only').split(',').filter(Boolean);
const scenes = SCENES.filter((sc) => (only.length ? only.includes(sc.id) : true));
const devices = (opt('--devices') || 'iPhone 13,iPhone SE').split(',').map((x) => x.trim()).filter(Boolean);
const stamp = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace(/[-:T]/g, '').replace(/^(\d{8})/, '$1-');
const OUT = opt('--out') || path.join(ROOT, 'tools', 'out', 'tap-audit', stamp);
const PORT = Number(process.env.TAP_PORT) || 8994;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  server.listen(PORT, () => resolve(server));
});

// ページの中で使う道具(押せる物を集める・重なりを測る・click を止めて記録する)
const PAGE_TOOLS = () => {
  if (window.__tapAudit) return;
  const A = window.__tapAudit = { log: [], block: true };
  const rp = (el) => { const k = Object.keys(el).find((x) => x.startsWith('__reactProps')); return k ? el[k] : null; };
  const isPress = (el) => {
    if (!el || el.nodeType !== 1) return false;
    if (el.matches('button, [role="button"], a[href], input[type="checkbox"], input[type="radio"], select, summary, label[for]')) return true;
    const p = rp(el); return !!(p && (p.onClick || p.onPointerDown || p.onTouchStart || p.onPointerUp || p.onTouchEnd));
  };
  A.pressOf = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) if (isPress(e)) return e; return null; };
  A.desc = (el) => {
    if (!el) return '(なし)';
    const lab = (el.getAttribute && (el.getAttribute('aria-label') || '')) || '';
    const t = (lab || el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24);
    const cls = (typeof el.className === 'string' ? el.className : '').split(/\s+/).filter((c) => c && !/^(?:[a-z]+:)?[a-z]+-\[|^\w+:/.test(c)).slice(0, 3).join('.');
    const data = [...(el.attributes || [])].map((a) => a.name).find((n) => n.startsWith('data-') && n !== 'data-reactroot') || '';
    return `${el.tagName.toLowerCase()}${cls ? '.' + cls : ''}${data ? '[' + data + ']' : ''}「${t}」`;
  };
  A.label = (el) => (el.getAttribute('aria-label') || el.innerText || el.textContent || el.title || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  A.list = () => {
    const seen = new Set(); const out = [];
    const cand = [...document.querySelectorAll('body *')].filter(isPress);
    cand.forEach((el) => {
      if (seen.has(el)) return;
      // 押せる物の中の押せる物(ボタンの中の絵など)は外側だけ
      if (el.parentElement && A.pressOf(el.parentElement) && !el.matches('button, [role="button"], a[href], input, select')) return;
      seen.add(el);
      if (el.disabled || el.getAttribute('aria-disabled') === 'true') return;
      if (el.tagName === 'A' && (el.target === '_blank' || /^https?:/.test(el.getAttribute('href') || ''))) return;
      const st = getComputedStyle(el);
      if (st.visibility === 'hidden' || st.display === 'none' || Number(st.opacity) === 0 || st.pointerEvents === 'none') return;
      const r = el.getBoundingClientRect();
      if (r.width < 6 || r.height < 6) return;
      for (let e = el; e && e !== document.body; e = e.parentElement) { const s2 = getComputedStyle(e); if (Number(s2.opacity) === 0 || s2.visibility === 'hidden') return; }
      out.push(el);
    });
    A.els = out;
    return out.map((el, i) => ({ i, label: A.label(el), desc: A.desc(el) }));
  };
  A.measure = (i) => {
    const el = A.els[i]; if (!el || !el.isConnected) return null;
    const r = el.getBoundingClientRect();
    const vw = innerWidth, vh = innerHeight;
    const pts = [[0.5, 0.5], [0.22, 0.3], [0.78, 0.3], [0.22, 0.72], [0.78, 0.72]].map(([fx, fy]) => [r.left + r.width * fx, r.top + r.height * fy]);
    const res = pts.map(([x, y]) => {
      if (x < 1 || y < 1 || x > vw - 1 || y > vh - 1) return { x, y, out: true };
      const top = document.elementFromPoint(x, y);
      const ok = !!top && (top === el || el.contains(top));
      if (ok) return { x, y, ok: true };
      const p = top && A.pressOf(top);
      // ボタンの中に置いた見た目だけの物がボタンの外の親から来ている、など
      if (top && top.contains(el)) return { x, y, ok: true, note: 'parent' };
      // 覆っている物の大きさ(画面いっぱいの画面・窓の下に隠れているだけなら数えない)
      let big = false;
      for (let e = top; e && e !== document.body; e = e.parentElement) { const rr = e.getBoundingClientRect(); if (rr.width * rr.height > vw * vh * 0.45) { const s3 = getComputedStyle(e); if (s3.position === 'fixed' || s3.position === 'absolute' || e.getAttribute('role') === 'dialog') { big = true; break; } } }
      return { x, y, ok: false, big, by: A.desc(p || top), byPress: !!p, byFixed: (() => { for (let e = top; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (s.position === 'fixed') return true; } return false; })() };
    });
    return { rect: { x: r.left, y: r.top, w: r.width, h: r.height }, pts: res, scrollY: scrollY };
  };
  A.scrollTo = (i) => { const el = A.els[i]; if (el && el.isConnected) el.scrollIntoView({ block: 'center', inline: 'nearest' }); };
  A.rectOf = (i) => { const el = A.els[i]; if (!el || !el.isConnected) return null; const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
  A.whoGot = (i) => {
    const el = A.els[i]; const last = A.log.slice(-3);
    const clicks = last.filter((x) => x.type === 'click');
    if (!clicks.length) return { got: false, touches: last.map((x) => x.type) };
    const c = clicks[clicks.length - 1];
    const mine = !!el && (c.target === el || el.contains(c.target) || (c.target && c.target.contains && c.target.contains(el) && false));
    return { got: true, mine, to: A.desc(A.pressOf(c.target) || c.target), touchPrevented: A.log.some((x) => x.type === 'touchend' && x.prevented) };
  };
  ['touchstart', 'touchend'].forEach((t) => window.addEventListener(t, (e) => { A.log.push({ type: t, target: e.target, at: performance.now() }); setTimeout(() => { const L = A.log.find((x) => x.type === t && x.target === e.target); if (L) L.prevented = e.defaultPrevented; }, 0); }, { capture: true, passive: true }));
  window.addEventListener('click', (e) => { A.log.push({ type: 'click', target: e.target, at: performance.now() }); if (A.block) { e.stopPropagation(); e.preventDefault(); } }, { capture: true });
};

const findings = [];
const add = (dev, sc, kind, pri, label, detail) => findings.push({ device: dev, scene: sc.id, name: `${sc.area} / ${sc.name}`, kind, pri, label, detail: String(detail).slice(0, 260) });

async function auditScene(s, dev, sc) {
  const page = s.page;
  await page.evaluate(PAGE_TOOLS);
  await page.evaluate(() => { window.__tapAudit.block = true; });
  const list = await page.evaluate(() => window.__tapAudit.list());
  const sig = (l) => l.map((x) => x.label).join('|');
  const startSig = sig(list);
  let tested = 0, reopen = 0;
  for (const b of list) {
    let m = await page.evaluate((i) => { window.__tapAudit.scrollTo(i); return window.__tapAudit.measure(i); }, b.i).catch(() => null);
    if (!m) continue;
    await s.wait(120);
    m = await page.evaluate((i) => window.__tapAudit.measure(i), b.i).catch(() => null);
    if (!m) continue;
    const inView = m.pts.filter((p) => !p.out);
    if (!inView.length) continue;
    const bad = inView.filter((p) => !p.ok);
    const center = m.pts[0];
    // 全部の点が大きな画面・窓の下 → 別の画面の後ろにあるだけ(押せなくて当たり前)。押しもしない
    if (bad.length === inView.length && bad.every((p) => p.big)) continue;
    if (bad.length) {
      const by = [...new Set(bad.map((p) => p.by))].join(' / ');
      add(dev, sc, bad.length >= 3 || (center && center.ok === false) ? '覆われ(押せない所が大きい)' : '覆われ(端が一部)', center && center.ok === false ? '高' : '中', b.label || b.desc, `${bad.length}/${inView.length}点で上に ${by}${bad.some((p) => p.byFixed) ? '(画面に固定の物)' : ''}`);
    }
    // 指でタップ(押せる所の中心。中心が覆われていれば押せる点)
    const tp = center && center.ok ? center : inView.find((p) => p.ok);
    if (!tp) continue;
    await page.evaluate(() => { window.__tapAudit.log.length = 0; });
    const before = await page.evaluate((i) => ({ y: scrollY, r: window.__tapAudit.rectOf(i) }), b.i);
    await page.touchscreen.tap(tp.x, tp.y);
    await s.wait(260);
    let got = await page.evaluate((i) => window.__tapAudit.whoGot(i), b.i).catch(() => null);
    tested += 1;
    if (got && !got.got) {
      await page.evaluate(() => { window.__tapAudit.log.length = 0; });
      await page.touchscreen.tap(tp.x, tp.y);
      await s.wait(260);
      const g2 = await page.evaluate((i) => window.__tapAudit.whoGot(i), b.i).catch(() => null);
      const hasPtr = await page.evaluate((i) => { const el = window.__tapAudit.els[i]; const k = el && Object.keys(el).find((x) => x.startsWith('__reactProps')); const p = k ? el[k] : {}; return !p.onClick && !!(p.onPointerDown || p.onTouchStart || p.onPointerUp || p.onTouchEnd); }, b.i).catch(() => false);
      if (g2 && g2.got && g2.mine) add(dev, sc, '2回目で効く', '高', b.label || b.desc, '1回目のタップで click が届かず、2回目で届いた');
      else if (!hasPtr) add(dev, sc, '効かない', '高', b.label || b.desc, `2回タップしても click が届かない(届いた物: ${g2 && g2.got ? g2.to : 'なし'}・指の出来事: ${(got.touches || []).join(',')})`);
    } else if (got && got.got && !got.mine) {
      add(dev, sc, '別の物に届く', '高', b.label || b.desc, `タップの click が ${got.to} へ届いた`);
    }
    const after = await page.evaluate((i) => ({ y: scrollY, r: window.__tapAudit.rectOf(i) }), b.i).catch(() => null);
    if (after && before && after.r && before.r) {
      const dy = Math.abs(after.r.y - before.r.y);
      if (dy > 6 && Math.abs(after.y - before.y) > 6) add(dev, sc, '跳ねる', '中', b.label || b.desc, `押したあと画面が ${Math.round(after.y - before.y)}px スクロールした`);
      else if (dy > 6) add(dev, sc, '跳ねる', '低', b.label || b.desc, `押したあとボタンが ${Math.round(after.r.y - before.r.y)}px 動いた`);
    }
    // 場面が変わった(click 以外で動く部品が動いた・窓が開いた)ら開き直す
    const nowSig = await page.evaluate(() => { const A = window.__tapAudit; const keep = A.els; const l = A.list(); A.els = keep; return l.map((x) => x.label).join('|'); }).catch(() => '');
    if (nowSig !== startSig) {
      reopen += 1;
      if (reopen > 12 || !(await openScene(s, sc))) break;
      await s.wait(500);
      await page.evaluate(PAGE_TOOLS);
      await page.evaluate(() => { window.__tapAudit.block = true; });
      const l2 = await page.evaluate(() => window.__tapAudit.list());
      if (sig(l2) !== startSig) { add(dev, sc, '(点検の注)', '低', b.label || b.desc, '押したあと開き直しても同じ並びにならず、残りのボタンは押していない'); break; }
    }
  }
  const endList = await page.evaluate(() => window.__tapAudit && window.__tapAudit.list()).catch(() => null);
  await page.evaluate(() => { if (window.__tapAudit) window.__tapAudit.block = false; }).catch(() => {});
  return { buttons: list.length, tested, reopen, changed: endList ? sig(endList) !== startSig : true };
}

async function openScene(s, sc) {
  if (sc.reopen) { await s.page.evaluate(() => { if (window.__tapAudit) window.__tapAudit.block = false; }).catch(() => {}); try { return !!(await sc.reopen(s)); } catch (e) { return false; } }
  // 点検のための click の止めを外してから、人と同じように指のタップで進む
  await s.page.evaluate(() => { if (window.__tapAudit) window.__tapAudit.block = false; }).catch(() => {});
  try { await s.backHome(); await s.dismissOverlays(10); return !!(await sc.go(s)); } catch (e) { return false; }
}

async function runDevice(dev) {
  const out = path.join(OUT, '_bot', dev.replace(/\W+/g, '-'));
  fs.mkdirSync(out, { recursive: true });
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  let seed = 4242; const rand = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 2 ** 32; };
  const s = await openSession({ playwright, pageUrl: `http://localhost:${PORT}/monster-hero/index.html`, port: PORT, out, rand, persona: `tap-${dev}`, report, contextOptions: playwright.devices[dev] });
  // ★進む道もすべて指のタップで(マウスのクリックを使わない)
  const page = s.page;
  page.mouse.click = async (x, y) => page.touchscreen.tap(x, y);
  const done = [];
  try {
    await prepareVeteran(s);
    await s.boot();
    for (const sc of scenes) {
      const t0 = Date.now();
      const ok = await openScene(s, sc);
      if (!ok) { add(dev, sc, '開けなかった(指のタップで進めない)', '中', '-', 'HOME から指のタップで場面まで進めなかった(手順の古さか、途中のボタンが効かない)'); done.push({ id: sc.id, ok: false }); continue; }
      await s.wait(700);
      const shot = path.join(OUT, 'shots', dev.replace(/\W+/g, '-'), `${sc.id}.png`);
      fs.mkdirSync(path.dirname(shot), { recursive: true });
      await page.screenshot({ path: shot }).catch(() => {});
      const r = await auditScene(s, dev, sc).catch((e) => ({ error: e.message }));
      done.push({ id: sc.id, ok: true, ...r, sec: Math.round((Date.now() - t0) / 1000) });
      process.stdout.write(`  ${dev} ${sc.id} ボタン${r.buttons || 0} 押した${r.tested || 0} ${Math.round((Date.now() - t0) / 1000)}秒${r.error ? ' ERR ' + r.error : ''}\n`);
    }
  } finally { await s.close(); }
  return { device: dev, done };
}

module.exports = { PAGE_TOOLS, auditScene, findings };
if (require.main === module) (async () => {
  fs.mkdirSync(OUT, { recursive: true });
  console.log(`タップの点検: ${scenes.length}場面 × ${devices.join(' / ')} → ${path.relative(ROOT, OUT)}`);
  const server = await serve();
  let per = [];
  try { per = await Promise.all(devices.map((d) => runDevice(d).catch((e) => ({ device: d, error: e.message, done: [] })))); } finally { server.close(); }
  fs.rmSync(path.join(OUT, '_bot'), { recursive: true, force: true });
  const order = { 高: 0, 中: 1, 低: 2 };
  findings.sort((a, b) => order[a.pri] - order[b.pri] || a.scene.localeCompare(b.scene) || a.device.localeCompare(b.device));
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ at: stamp, devices, per, findings }, null, 2));
  const lines = [`# タップの点検 ${stamp}`, '', `- 端末: ${devices.join(' / ')} / 場面 ${scenes.length}`,
    ...per.map((p) => `- ${p.device}: 開けた ${p.done.filter((d) => d.ok).length} / 押したボタン ${p.done.reduce((n, d) => n + (d.tested || 0), 0)}${p.error ? ' / 途中で止まった ' + p.error : ''}`),
    '', '| 優先 | 端末 | 画面 | 起きること | ボタン | 中身 |', '|---|---|---|---|---|---|',
    ...findings.map((f) => `| ${f.pri} | ${f.device} | ${f.name} | ${f.kind} | ${String(f.label).replace(/\|/g, '／')} | ${f.detail.replace(/\|/g, '／')} |`)];
  fs.writeFileSync(path.join(OUT, 'summary.md'), lines.join('\n') + '\n');
  const cnt = (p) => findings.filter((f) => f.pri === p).length;
  console.log(`\n見つけた物 高 ${cnt('高')}・中 ${cnt('中')}・低 ${cnt('低')} → ${path.relative(ROOT, path.join(OUT, 'summary.md'))}`);
})();
