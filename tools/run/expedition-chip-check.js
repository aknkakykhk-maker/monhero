#!/usr/bin/env node
// ホームの「遠征」(方位磁針・社長 r1223-991)を、本物のゲームで見る(約1分)
//   1. 縦390・縦320・横844・横568 × 助手の台詞の開閉 × レイドあり/なし の全部で、消えない・画面に収まる・ほかの押せる物と重ならない・押せる大きさ44
//   2. 始める前・NEW・0周・5桁・10万周以上の全部で、字が切れない
//      横568×320 は、台詞を開いている間はレイドの絵を出さない作り(その時はレイドなしとして見る)
//   node tools/run/expedition-chip-check.js     SHOT_DIR=… で止め絵も撮る
'use strict';
process.env.PORT = process.env.PORT || '8951';
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = path.resolve(__dirname, '..', '..'), SHOT = process.env.SHOT_DIR || '', file = path.join(ROOT, 'tools/battle/quick-run-anywhere-browser-check.js');
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
let src = fs.readFileSync(file, 'utf8').replace(/^#!.*\n/, ''); src = src.slice(0, src.indexOf('(async () => {\n  let playwright')).replace('browser.newPage({ viewport })', `browser.newPage({ viewport, deviceScaleFactor: ${SHOT ? 2 : 1} })`);
// 画面の時計は、実行した日によらず決まった日に合わせる。レイドは期間のある行事なので、今日のまま見ると、終わった日(2026-12-31)から「レイドあり」が落ちた。
//   日付は本体のレイドの期間(RAID_XMAS_EVENT)から読む。あり = 終わる3日前 / なし = 終わって5日後
const RAID_END = Date.parse((fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/35-raid-xmas.jsx'), 'utf8').match(/const RAID_XMAS_EVENT = Object\.freeze\(\{[\s\S]*?endAt: '([^']+)'/) || [])[1]);
if (!Number.isFinite(RAID_END)) throw new Error('レイドの期間(RAID_XMAS_EVENT の endAt)を読めませんでした');
const DAY = 86400000, DURING = RAID_END - 3 * DAY, AFTER = RAID_END + 5 * DAY, SIZES = [[390, 844], [320, 568], [844, 390], [568, 320]];
const trip = (laps) => ({ v: 1, uncapped: true, started: true, pace: { Normal: 72000 }, pool: laps ? { Normal: { laps, units: laps } } : {}, total: { trips: 11, laps: 2100, ms: 1e8 }, prefs: { policy: 'growth', difficulty: 'Normal' }, since: { ms: 1e7 } });
const seeded = ({ raid = true, saved = trip(88888), fresh = false } = {}) => {
  let code = src.replace("put('mh_gold', 1000);", () => `put('mh_gold', 1000); put('mh_beat_shop_vip_letter_seen_v1',true); put('mh_home_assistant_comment_v1',true); put('mh_expedition_tutorial_v1',{ v:1, home:true, opened:${!fresh} }); ${saved ? `put('mh_expedition_v1',${JSON.stringify(saved)});` : ''}`)
    .replace("if (sessionStorage.getItem('__qaSeeded')) return;", () => `window.__mhExpeditionPreview = true; { const D = Date, gap = ${raid ? DURING : AFTER} - D.now(); window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + gap); } static now() { return D.now() + gap; } }; } if (sessionStorage.getItem('__qaSeeded')) return;`);
  const m = new Module(file); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(`${code}\nmodule.exports={serve,boot};`, file); return m.exports;
};
const look = (p) => p.evaluate(() => {
  const e = document.querySelector('[data-expedition-chip]'); if (!e) return { bad: ['無い'] };
  const r = e.getBoundingClientRect(), cs = getComputedStyle(e), bad = [], over = (o) => { const q = o.getBoundingClientRect(); return q.width > 2 && q.height > 2 && Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1; };
  if (e.dataset.quickAnywhereSpot === 'hidden' || cs.visibility === 'hidden' || r.width < 2) bad.push('消えている');
  if (r.width < 44 || r.height < 44) bad.push(`小さい ${r.width}×${r.height}`); if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) bad.push('画面の外');
  for (const o of document.querySelectorAll('button,a,[role=button],[data-quick-avoid],.mh-talk-hd')) { const c = getComputedStyle(o); if (o === e || e.contains(o) || o.contains(e) || o.closest('[aria-hidden="true"]') || c.visibility === 'hidden' || c.pointerEvents === 'none' || Number(c.opacity) === 0) continue; if (over(o)) bad.push(`重なり: ${(o.getAttribute('aria-label') || o.textContent || '').trim().slice(0, 14)}`); }
  for (const [x, y] of [[0.5, 0.5], [0.1, 0.5], [0.9, 0.5]]) { const h = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); if (!h || !e.contains(h)) bad.push(`押せない所 ${x}`); }
  for (const t of e.querySelectorAll('strong,.laps b,.laps small,[data-expedition-new]')) { const q = t.getBoundingClientRect(); if (t.scrollWidth > t.clientWidth + 1 && t.clientWidth || q.left < r.left - 1 || q.right > r.right + 1 || q.top < r.top - 1 || q.bottom > r.bottom + 1) bad.push(`字がはみ出す: ${t.textContent}`); }
  const laps = e.querySelector('.laps'); if (laps && laps.scrollWidth > laps.clientWidth + 1) bad.push(`数が切れる ${laps.scrollWidth}>${laps.clientWidth}`);
  return { bad, at: [r.left, r.top].map(Math.round).join(), spot: e.dataset.quickAnywhereSpot, word: laps?.textContent, name: e.getAttribute('aria-label'), talk: !!document.querySelector('[data-home-talk-bubble]'), raid: !!document.querySelector('[data-home-raid-jack]')?.getClientRects().length, badge: !!e.querySelector('[data-expedition-new]') };
});
const shot = async (p, name) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await p.screenshot({ path: path.join(SHOT, `${name}.png`) }); } };
const talk = async (p, on) => { await p.evaluate((want) => { const open = !!document.querySelector('[data-home-talk-bubble]'); if (open === want) return; const b = [...document.querySelectorAll('button')].find((x) => x.getClientRects().length && (want ? x.closest('.mh-home-assistant-fold') : x.closest('.mh-home-assistant,[data-home-talk-panel]') && /閉じる|しまう|たたむ|×|✕/.test(`${x.getAttribute('aria-label') || ''}${x.textContent}`))); if (b) b.click(); }, on); await p.waitForTimeout(1500); };
const places = (raid) => async (browser) => {
  const { page, fatal } = await seeded({ raid }).boot(browser, false, undefined, 'Normal'); await page.waitForSelector('[data-expedition-chip]', { timeout: 40000 }); await page.waitForTimeout(1500);
  for (const [w, h] of SIZES) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(1500); for (const on of [true, false, true]) { await talk(page, on); const s = await look(page), there = raid && !(h < 340 && on), name = `${w}×${h}・台詞${on ? '開' : '閉'}・レイド${raid ? 'あり' : 'なし'}`; check(name, !s.bad.length && s.talk === on && s.raid === there, `${s.bad.join('・')} ${s.spot} ${s.at}${s.talk === on ? '' : ' 台詞の開閉ができていない'}${s.raid === there ? '' : ' レイドの有無が違う'}`); await shot(page, name); } }
  check(`レイド${raid ? 'あり' : 'なし'}: エラーが出ない`, !fatal.length, fatal.join(' / ')); await page.close();
};
const words = (name, saved, want, label, badge) => async (browser) => {
  const { page, fatal } = await seeded({ saved, fresh: badge }).boot(browser, false, undefined, 'Normal'); await page.waitForSelector('[data-expedition-chip]', { timeout: 40000 }); await page.waitForTimeout(1500);
  const s = await look(page); check(`${name}: 字が切れず「${want}」と出る`, !s.bad.length && s.word === want && s.name === label && s.badge === badge && !fatal.length, `${s.bad.join('・')} ${s.word} / ${s.name} / NEW ${s.badge} ${fatal.join()}`);
  if (SHOT) await page.locator('[data-expedition-chip]').screenshot({ path: path.join(SHOT, `札-${name}.png`) }); await page.close();
};
(async () => {
  const jobs = [places(true), places(false), words('始める前・NEW', null, '始める', '遠征を開く', true), words('NEWと5桁', { ...trip(88888), started: false, total: {} }, '88,888周', '遠征 88888周ぶん。押すと受け取り', true), words('0周', trip(0), '0周', '遠征 0周ぶん。押すと受け取り', false), words('4桁', trip(3260), '3,260周', '遠征 3260周ぶん。押すと受け取り', false), words('10万周以上', trip(123456), '12.3万周', '遠征 123456周ぶん。押すと受け取り', false), words('1000万周以上', trip(98765432), '9880万周', '遠征 98765432周ぶん。押すと受け取り', false)];
  const server = await seeded().serve(), browser = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try { await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await jobs.shift()(browser); })); } finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
