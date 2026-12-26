#!/usr/bin/env node
// ホームの「助手どうしの会話の印」(顔と吹き出し)が、台詞の箱・立ち絵・名札・時計・遠征・イベントの帯・レイド・下の入口のどれとも重ならない事と、吹き出しが顔にかからない事を測る(社長 r1226-009・約1分)
//   縦390×844・縦320×568・横844×390・横568×320 × イベント中/後 × 台詞の開閉 × 印なし・2人・3人(台詞を開いた時は、長い台詞も)
//   node tools/browser/home-peer-sign-spot-check.js     SHOT_DIR=… で止め絵も撮る
'use strict';
process.env.PORT = process.env.PORT || '8953';
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = path.resolve(__dirname, '..', '..'), SHOT = process.env.SHOT_DIR || '', file = path.join(ROOT, 'tools/battle/quick-run-anywhere-browser-check.js');
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
let src = fs.readFileSync(file, 'utf8').replace(/^#!.*\n/, ''); src = src.slice(0, src.indexOf('(async () => {\n  let playwright')).replace('browser.newPage({ viewport })', `browser.newPage({ viewport, deviceScaleFactor: ${SHOT ? 2 : 1} })`);
const SIZES = [[390, 844], [320, 568], [844, 390], [568, 320]], LONG = '今日はどんな勇者モンが育つかなぁ〜 まずはミッションとギフトを見てから、モンヒロビートで1曲あそぶのもいいよね。いってらっしゃい！';
const AT = { event: Date.UTC(2026, 11, 26, 3), after: Date.UTC(2027, 0, 5, 3) }; // いつ回しても同じ日で見る
const TRIP = { v: 1, uncapped: true, started: true, pace: { Normal: 72000 }, pool: { Normal: { laps: 3260, units: 3260 } }, total: { trips: 11, laps: 2100, ms: 1e8 }, prefs: { policy: 'growth', difficulty: 'Normal' }, since: { ms: 1e7 } };
const seeded = (when) => {
  const code = src.replace("put('mh_gold', 1000);", () => `put('mh_gold', 1000); put('mh_beat_shop_vip_letter_seen_v1',true); put('mh_home_assistant_comment_v1',true); put('mh_expedition_tutorial_v1',{ v:1, home:true, opened:true }); put('mh_expedition_v1',${JSON.stringify(TRIP)});`)
    .replace("if (sessionStorage.getItem('__qaSeeded')) return;", () => `window.__mhExpeditionPreview = true; { const D = Date, gap = ${AT[when]} - D.now(); window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + gap); } static now() { return D.now() + gap; } }; } if (sessionStorage.getItem('__qaSeeded')) return;`);
  const m = new Module(file); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(`${code}\nmodule.exports={serve,boot};`, file); return m.exports;
};
const look = (p) => p.evaluate(() => {
  const box = (e) => { const r = e.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; }, seen = (e) => { if (!e || !e.getClientRects().length) return false; const c = getComputedStyle(e); return c.visibility !== 'hidden' && Number(c.opacity) > 0 && !e.closest('[aria-hidden="true"]'); };
  const hit = (a, b) => b.width > 2 && b.height > 2 && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1, bad = [];
  const sign = document.querySelector('[data-home-talk-sign]'), talk = document.querySelector('[data-home-talk-bubble]'), chip = document.querySelector('[data-expedition-chip]');
  const things = [['台詞の箱', talk], ['立ち絵', talk?.querySelector('.mh-talk-art.l')], ['名札', talk?.querySelector('.mh-talk-nm')], ['×', talk?.querySelector('.mh-talk-x')], ['遠征', chip], ['時計', document.querySelector('.mh-hr-ribbon [data-quick-anywhere-slot]')?.previousElementSibling], ['イベントの帯', document.querySelector('.mh-hr-news>.mh-home-band')], ['レイド', document.querySelector('.mh-home-raid-jack-img')], ['レイドの題', document.querySelector('[data-home-raid-jack-title]')?.parentElement], ['下の入口', document.querySelector('.mh-home-dock')], ['助手の顔', document.querySelector('.mh-home-assistant-fold [data-home-assistant-toggle]')], ...[...document.querySelectorAll('.mh-home-dock button')].map((b) => ['入口の札', b])].filter(([, e]) => seen(e));
  if (sign) { const rs = [sign, ...sign.querySelectorAll('.mh-talk-art,svg')].map(box), all = { left: Math.min(...rs.map((r) => r.left)), top: Math.min(...rs.map((r) => r.top)), right: Math.max(...rs.map((r) => r.right)), bottom: Math.max(...rs.map((r) => r.bottom)) };
    for (const [n, e] of things) if (n !== '下の入口' && hit(all, box(e))) bad.push(`印と${n}`); if (all.left < 0 || all.right > innerWidth || all.top < 0) bad.push('印が画面の外');
    const dots = box(sign.querySelector('svg')); if ([...sign.querySelectorAll('.mh-talk-art')].some((e) => hit(dots, box(e)))) bad.push('吹き出しと顔');
    const r = box(sign), h = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); if (!h || !sign.contains(h)) bad.push('印を押せない'); }
  if (talk) for (const [n, e] of things) if (['遠征', '時計', 'レイドの題', '入口の札'].includes(n) && (hit(box(talk), box(e)) || hit(box(talk.querySelector('.mh-talk-x')), box(e)))) bad.push(`箱と${n}`);
  const tx = talk?.querySelector('[data-bubble-text]'), b = talk && box(talk); if (tx) { const r = box(tx); if (r.bottom > b.bottom || r.right > b.right) bad.push('台詞が箱からはみ出す'); }
  if (!chip || chip.dataset.quickAnywhereSpot === 'hidden') bad.push('遠征が消えている');
  return { bad: [...new Set(bad)], sign: !!sign, faces: sign?.querySelectorAll('.mh-talk-art').length || 0, talk: !!talk, names: things.map(([n]) => n).length, box: b ? `箱${Math.round(b.left)},${Math.round(b.top)},${Math.round(b.right)},${Math.round(b.bottom)}` : '' };
});
const wait = (p, whos) => p.evaluate((w) => { ASSISTANT_PEER_STORE.set({ homeWait: w.length ? [{ talk: { id: 'qa', lines: w.map((who) => ({ who, t: 'テスト' })) } }] : [] }); }, whos);
const talkTo = (p, on) => p.evaluate((v) => HOME_ASSISTANT_COMMENT_STORE.setOn(v), on);
const run = (when, sizes) => async (browser) => {
  const { page, fatal } = await seeded(when).boot(browser, false, undefined, 'Normal'); await page.waitForSelector('[data-expedition-chip]', { timeout: 40000 }); await page.waitForTimeout(1500);
  for (const [w, h] of sizes) { await page.setViewportSize({ width: w, height: h });
    for (const on of [true, false]) { await talkTo(page, on);
      for (const whos of [[], ['kiki', 'mua'], ['kiki', 'mua', 'atsu']]) for (const long of on ? [false, true] : [false]) {
        await wait(page, whos); await page.waitForTimeout(300); if (long) await page.evaluate((t) => { const e = document.querySelector('[data-bubble-text]'); if (e) e.textContent = t; }, LONG); await page.waitForTimeout(long ? 2900 : 1500);
        const s = await look(page), name = `${w}×${h}・${when === 'event' ? 'イベント中' : 'イベント後'}・台詞${on ? '開' : '閉'}・印${whos.length || 'なし'}${long ? '・長い' : ''}`;
        check(name, !s.bad.length && s.talk === on && s.faces === whos.length, `${s.bad.join('・')} ${s.box}${s.faces === whos.length ? '' : ` 印の人数${s.faces}`}`);
        if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.screenshot({ path: path.join(SHOT, `${name}.png`) }); }
        if (long) { await talkTo(page, false); await page.waitForTimeout(100); await talkTo(page, true); }
      } } }
  check(`${when}: エラーが出ない`, !fatal.length, fatal.join(' / ')); await page.close();
};
(async () => {
  const jobs = ['event', 'after'].flatMap((k) => [run(k, SIZES.slice(0, 2)), run(k, SIZES.slice(2))]), server = await seeded('event').serve(), browser = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try { await Promise.all(jobs.map((j) => j(browser))); } finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
