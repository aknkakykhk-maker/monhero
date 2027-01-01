#!/usr/bin/env node
// HOME の入口の動きで、キャラが消える・飛ぶコマが無いかを数える(2027-01-01 r1226-828。動き出しの1コマ目で、きゅうことイルミネが丸ごと消えた事があった)
//   node tools/ui/home-entry-move-frames.js [--times 5] [--slow 6] [--webkit] [--only rhythm,battle] [--root <版の置き場>]
// 数え方 … 動きの最初の5コマと終わりの5コマを止めて撮り、同じ瞬間をもう一度、落ち着いてから撮った物と比べる。差が大きいコマ = 絵の読みほぐしが間に合わず欠けたコマ
// 絵の中へ入り込む所(69-home-sign-dive.jsx)も同じに数える: 止めて撮る時は画面ぜんぶ・録画の時は「前後のコマは似ているのに、そのコマだけ違う」「一色だけ」のコマ
// --webkit は iPhone と同じ WebKit(PLAYWRIGHT_BROWSERS_PATH=tools/out/pw-webkit)。通信は全部止める
'use strict';
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), val = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const ROOT = path.resolve(val('--root', path.join(__dirname, '../..'))), TIMES = Number(val('--times', 5)), SLOW = Number(val('--slow', 1)), WEBKIT = args.includes('--webkit');
const { serve, boot, DOORS } = require('./home-entry-move-lib');
const sharp = require(path.join(__dirname, '../node_modules/sharp'));
const SIZES = [[390, 844, 3], [844, 390, 3]], STEPS = [1, 2, 3, 4, 5, 12, 13, 14, 15, 16].map((n) => Math.min(279, n * 1000 / 60));
const raw = (buf) => sharp(buf).removeAlpha().raw().toBuffer();
// 2枚の違い: 明るさが30より大きく違う画素の割合
const differ = async (a, b) => { const [x, y] = await Promise.all([raw(a), raw(b)]); if (x.length !== y.length) return 1; let n = 0; for (let i = 0; i < x.length; i += 3) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 90) n++; return n / (x.length / 3); };
const one = async (browser, port, [w, h, dsf], kind) => {
  const page = await boot(browser, port, { w, h, dsf, slow: SLOW, webkit: WEBKIT }), sel = DOORS[kind][0], out = [];
  // キャラの所だけ。印・歩くモンスターなど、ほかの動く物は消しておく
  await page.addStyleTag({ content: '[data-home-face-spot],[data-home-face-spot] *,.mh-home-event-badge{visibility:hidden!important}' });
  const clip = await page.evaluate((s) => { const r = document.querySelector(`${s} .mh-hr-sign-pair`).getBoundingClientRect(); return { x: Math.max(0, r.left), y: Math.max(0, r.top), width: r.width, height: r.height }; }, sel);
  await page.evaluate(([s, k]) => { document.getAnimations().forEach((a) => a.pause()); if (typeof readyHomeSign === 'function') readyHomeSign(document.querySelector(s)); const was = new Set(document.getAnimations()); playHomeSign(document.querySelector(s), k); window.__a = document.getAnimations().filter((a) => !was.has(a)); window.__a.forEach((a) => a.pause()); }, [sel, kind]);
  const at = (t) => page.evaluate((x) => window.__a.forEach((a) => { a.currentTime = x; }), t), first = [];
  for (const t of STEPS) { await at(t); first.push(await page.screenshot({ clip })); }
  await page.waitForTimeout(600);
  for (let i = 0; i < STEPS.length; i++) { await at(STEPS[i]); await page.waitForTimeout(40); await page.screenshot({ clip }); out.push(await differ(first[i], await page.screenshot({ clip }))); }
  if (process.env.SHOT_DIR) for (let i = 0; i < out.length; i++) if (out[i] > .03) fs.writeFileSync(path.join(process.env.SHOT_DIR, `kieta-${kind}-${w}-${i}-${Date.now()}.png`), first[i]);
  // 入り込む所: 画面ぜんぶを、写しが出た直後から覆い終えた後まで
  await page.addStyleTag({ content: '.mh-home-masumon-layer,[data-assistant-life-home-faces],[data-assistant-life-home-card-up]{visibility:hidden!important}' });
  const dive = await page.evaluate(async ([s, k]) => { const sign = document.querySelector(s); document.querySelectorAll('[data-home-sign-fx]').forEach((e) => e.remove()); window.__a.forEach((a) => a.cancel()); readyHomeSign(sign); for (let i = 0; i < 100 && !homeDiveArt[k]; i++) await new Promise((r) => setTimeout(r, 30));
    const was = new Set(document.getAnimations()); playHomeSign(sign, k); const ok = !!homeSignDive(sign, k); window.__a = document.getAnimations().filter((a) => !was.has(a)); window.__a.forEach((a) => a.pause()); return ok; }, [sel, kind]);
  if (!dive) { out.push(1); await page.context().close(); return out; }
  const to = (t) => page.evaluate((x) => window.__a.forEach((a) => { a.currentTime = Math.min(x, a.effect.getTiming().duration - .1); }), t), early = [], DIVE = [121, 138, 155, 188, 222, 255, 288, 322, 341, 400];
  for (const t of DIVE) { await to(t); early.push(await page.screenshot({ scale: 'css' })); }
  await page.waitForTimeout(500);
  for (let i = 0; i < DIVE.length; i++) { await to(DIVE[i]); await page.waitForTimeout(40); await page.screenshot({ scale: 'css' }); out.push(await differ(early[i], await page.screenshot({ scale: 'css' }))); if (process.env.SHOT_DIR && out[out.length - 1] > .03) fs.writeFileSync(path.join(process.env.SHOT_DIR, `dive-${kind}-${w}-${i}-${Date.now()}.png`), await sharp({ create: { width: w * 2, height: h, channels: 3, background: '#fff' } }).composite([{ input: early[i], left: 0, top: 0 }, { input: await page.screenshot({ scale: 'css' }), left: w, top: 0 }]).png().toBuffer()); }
  await page.context().close(); return out;
};
// --proof を付けると、わざと1コマだけ絵を消す(この道具が見つけられるかの確かめ。必ず NG になる)
// --live: 本当に押して、画面の移り変わりを録り、前後のコマと違って1コマだけ絵が欠ける所を数える(Chromium だけ)
const live = async (browser, port, [w, h], kind) => {
  const page = await boot(browser, port, { w, h, dsf: 2, slow: SLOW }), sel = DOORS[kind][0], cdp = await page.context().newCDPSession(page), got = [];
  await page.addStyleTag({ content: '[data-home-face-spot],[data-home-face-spot] *,.mh-home-event-badge,span[data-home-sign-fx]{visibility:hidden!important}' });
  const box = await page.evaluate((s) => { const r = document.querySelector(`${s} .mh-hr-sign-pair`).getBoundingClientRect(); return { x: r.left, y: Math.max(0, r.top), width: r.width, height: r.height }; }, sel);
  cdp.on('Page.screencastFrame', (f) => { got.push([f.metadata.timestamp, f.data]); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });
  // 絵だけを消した時の景色(絵の画素 = これと違う所)と、止まっている時の絵。どちらも録画のコマから取る
  const look = async (v) => { await page.evaluate(([s, x]) => document.querySelectorAll(`${s} .mh-hr-sign-pair img`).forEach((i) => { i.style.visibility = x; }), [sel, v]); await page.waitForTimeout(350); return got[got.length - 1][1]; };
  const empty = await look('hidden'), still = await look('');
  const at = await page.evaluate(([s, proof]) => new Promise((done) => { const e = document.querySelector(s); e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); setTimeout(() => { const t = Date.now() / 1000; e.click(); if (proof) setTimeout(() => { const all = e.querySelectorAll('.mh-hr-sign-pair img'); all.forEach((i) => { i.style.visibility = 'hidden'; }); requestAnimationFrame(() => requestAnimationFrame(() => all.forEach((i) => { i.style.visibility = ''; }))); }, 30); const wait = () => ((e.isConnected && !document.querySelector('.msx') || document.querySelector('[data-home-dive]')) && Date.now() / 1000 - t < 9 ? setTimeout(wait, 4) : done([t, Date.now() / 1000])); wait(); }, 70); }), [sel, args.includes('--proof')]);
  await page.waitForTimeout(100); await cdp.send('Page.stopScreencast'); got.sort((x, y) => x[0] - y[0]); // 届く順は、時刻の順と入れ替わる事がある
  const W = Math.round(box.width), H = Math.round(box.height);
  const cut = async (data) => { const img = sharp(Buffer.from(data, 'base64')), m = await img.metadata(), k = m.width / w; return raw(await img.extract({ left: Math.round(box.x * k), top: Math.round(box.y * k), width: Math.round(W * k), height: Math.round(H * k) }).png().toBuffer()); };
  const ref = await cut(empty), count = async (data) => { const x = await cut(data); let n = 0; for (let i = 0; i < x.length; i += 3) if (Math.abs(x[i] - ref[i]) + Math.abs(x[i + 1] - ref[i + 1]) + Math.abs(x[i + 2] - ref[i + 2]) > 90) n++; return n; };
  const base = await count(still), list = [], thumbs = [];
  // 入り込む所: 小さく縮めた画面どうしを比べる
  for (const [t, data] of got) if (t >= at[0] - .02 && t <= at[1]) thumbs.push([Math.round((t - at[0]) * 1000), await raw(await sharp(Buffer.from(data, 'base64')).resize(48, 48, { fit: 'fill' }).png().toBuffer())]);
  // --proof: 覆い終えた後の1枚を、HOME のままの絵に差し替える(重ねた絵が1コマだけ消えた時と同じ形)
  if (args.includes('--proof')) { const k = thumbs.findIndex((x) => x[0] > 400); if (k > 0) thumbs[k][1] = thumbs[0][1]; }
  const gap = (x, y) => { let n = 0; for (let i = 0; i < x.length; i++) n += Math.abs(x[i] - y[i]); return n / x.length; }, flash = [];
  thumbs.forEach(([t, x], i) => { const m = x.reduce((a, b) => a + b, 0) / x.length; if (gap(x, x.map(() => m)) < 4) flash.push([t, '一色']); if (!i || i === thumbs.length - 1) return; const a = gap(thumbs[i - 1][1], x), b = gap(x, thumbs[i + 1][1]), c = gap(thumbs[i - 1][1], thumbs[i + 1][1]); if (Math.min(a, b) > 8 && Math.min(a, b) > c * 1.6) flash.push([t, Math.round(Math.min(a, b)), Math.round(c)]); });
  for (const [t, data] of got) if (t >= at[0] - .02 && t <= at[0] + .14) list.push([Math.round((t - at[0]) * 1000), await count(data) / base]);
  await page.context().close(); return { list, flash, all: thumbs.length, moved: new Set(list.map((x) => x[1].toFixed(3))).size };
};
(async () => {
  const pw = require('playwright'), { server, port } = await serve(ROOT), browser = WEBKIT ? await pw.webkit.launch() : await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const kinds = val('--only', '') ? val('--only', '').split(',') : Object.keys(DOORS), jobs = [], res = {};
  for (const size of SIZES) for (const kind of kinds) for (let n = 0; n < TIMES; n++) jobs.push([size, kind]);
  let bad = 0, all = 0;
  if (args.includes('--live')) {
    await Promise.all((SLOW > 1 ? [0] : [0, 1]).map(async () => { while (jobs.length) { const [size, kind] = jobs.shift(), r = await live(browser, port, size, kind), low = r.list.filter((x) => x[1] < (kind === 'card' ? .12 : .6)) /* カードは真横を向く瞬間があり、ソラシドだけの量(約2割)まで減る */; all += r.all; bad += low.length + r.flash.length; console.log(`${low.length || r.flash.length ? 'NG' : 'OK'}: 録画 ${kind} ${size[0]}: ${r.all}コマ(ちらつき ${r.flash.length ? JSON.stringify(r.flash) : 0})・違う形 ${r.moved}・絵の量 最小 ${Math.min(...r.list.map((x) => x[1])).toFixed(2)}・時刻 ${r.list.map((x) => x[0]).join(',')}${low.length ? ` 欠け ${JSON.stringify(low)}` : ''}`); } }));
    console.log(`${bad ? 'NG' : 'OK'}: 録画${SLOW > 1 ? `・${SLOW}倍遅い` : ''}: 欠けたコマ ${bad} / ${all}`); await browser.close(); server.close(); process.exitCode = bad || !all ? 1 : 0; return;
  }
  await Promise.all([0, 1, 2].map(async () => { while (jobs.length) { const [size, kind] = jobs.shift(), key = `${kind} ${size[0]}×${size[1]}`; const r = await one(browser, port, size, kind); const k = r.filter((x) => x > .03).length; all += r.length; bad += k; (res[key] = res[key] || []).push(`${k ? '欠け' + k : 'ok'}(最大${(Math.max(...r) * 100).toFixed(1)}%)`); } }));
  Object.keys(res).sort().forEach((k) => console.log(`${res[k].some((x) => x.startsWith('欠け')) ? 'NG' : 'OK'}: ${k}: ${res[k].join(' ')}`));
  console.log(`${bad ? 'NG' : 'OK'}: ${WEBKIT ? 'WebKit' : 'Chromium'}${SLOW > 1 ? `・${SLOW}倍遅い` : ''}: 欠けたコマ ${bad} / ${all}`);
  await browser.close(); server.close(); process.exitCode = bad ? 1 : 0;
})();
