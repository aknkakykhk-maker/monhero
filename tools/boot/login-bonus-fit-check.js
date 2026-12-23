#!/usr/bin/env node
// ログインボーナスの窓(起動時に出る窓と、ギフトボックスから開く一覧)で、下のボタンが最初から画面の中に見えて押せるかを、背の低い画面でも確かめる(2026-12-24)。
//   その日の最初に出る窓なので、多くの人が見る。背の低い縦の画面(iPhone の Safari 390×664 など)で「閉じる」「ギフトを確認」が画面の下に隠れていた。
//   node tools/boot/login-bonus-fit-check.js      SHOT_DIR=<フォルダ> で写真を残す
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { passBoot } = require('./pass-boot'), seed = require('./quiet-boot-seed');
const ROOT = path.resolve(__dirname, '..', '..'), SHOT = process.env.SHOT_DIR || '';
let chromium; try { ({ chromium } = require('playwright')); } catch { console.log('SKIP: playwright が無い'); process.exit(0); }
let ng = 0; const ck = (name, ok, more = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${more ? ` — ${more}` : ''}`); if (!ok) ng += 1; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const serve = () => new Promise((r) => { const s = http.createServer((q, a) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { a.writeHead(404); a.end(); return; } a.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(a); }); s.listen(0, () => r(s)); });
const SIZES = [[390, 664], [375, 667], [320, 568], [390, 844], [844, 390], [667, 375], [568, 320]];
// 窓の中のボタンが全部、送らなくても見えていて、上に何もかぶさっていないか。今日の段と、一覧の最後まで届くかも見る
const look = (sel) => { const w = document.querySelector(sel); if (!w) return null; const H = innerHeight, W = innerWidth;
  const seen = (e) => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.top >= 0 && r.bottom <= H && r.left >= 0 && r.right <= W && !!t && e.contains(t); };
  const bs = [...w.querySelectorAll('button')], days = w.querySelector('[data-login-bonus-days]'), box = days && (days.querySelector('.rfb-daybox') || days), today = w.querySelector('[data-login-bonus-phase="today"]');
  const inBox = (e) => { const a = e.getBoundingClientRect(), b = box.getBoundingClientRect(); return a.top >= b.top - 1 && a.bottom <= b.bottom + 1; };
  const r = { buttons: bs.map((b) => `${b.innerText.trim()}:${seen(b) ? '見える' : '隠れる'}`), ok: bs.length > 0 && bs.every(seen), today: !today || (inBox(today) && seen(today)), title: seen(w.querySelector('h2')) };
  if (box) { box.scrollTop = 1e5; const last = [...w.querySelectorAll('[data-login-bonus-day]')].pop(); r.last = !last || inBox(last); r.boxH = Math.round(box.clientHeight); } return r; };
(async () => {
  const server = await serve(), browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const one = async ([w, h], day) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOT ? 2 : 1 }), page = await ctx.newPage(), errors = [], tag = `${w}×${h}・${day}日目`;
    page.on('pageerror', (e) => errors.push(String(e)));
    try {
      await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
      await page.addInitScript((d) => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', '🐣'); for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1']) put(k, true); put('mh_assistant_selected_v1', 'mua'); put('mh_login_bonus', { currentDay: d, lastGrantedPeriod: '2020-01-01', totalLoginDays: 1 }); }, day);
      await page.addInitScript(seed.eventStorySeed()); await page.addInitScript(seed.updateNoticeSeed());
      await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 });
      await passBoot(page, { timeout: 60000 });
      const P = '[data-login-bonus-popup]';
      // 先に出るほかの窓(お知らせなど)を閉じながら、ログインボーナスの窓を待つ
      for (let i = 0; i < 40 && !(await page.locator(P).count()); i++) { await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(閉じる|OK|確認|あとで読む|スキップ)$/.test(x.innerText.trim())); if (b) b.click(); }); await page.waitForTimeout(300); }
      await page.waitForTimeout(900);
      if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.screenshot({ path: path.join(SHOT, `popup-${w}x${h}-d${day}.png`) }); }
      const a = await page.evaluate(look, P);
      ck(`${tag} 起動時の窓: 題とボタンが最初から見える`, !!a && a.ok && a.title && a.buttons.length >= 2, a ? a.buttons.join('・') : '窓が出ない');
      ck(`${tag} 起動時の窓: 今日の段が見えて、最後の日まで送れる`, !!a && a.today && a.last, a ? `一覧の高さ ${a.boxH}px` : '');
      await page.locator(`${P} button`).filter({ hasText: 'ギフトを確認' }).click({ timeout: 5000 });
      await page.getByRole('button', { name: 'ログインボーナス' }).first().click({ timeout: 10000 }); await page.waitForTimeout(500);
      if (SHOT) await page.screenshot({ path: path.join(SHOT, `list-${w}x${h}-d${day}.png`) });
      const b = await page.evaluate(look, '[data-login-bonus-list]');
      ck(`${tag} ギフトの一覧の窓: 題とボタンが最初から見える`, !!b && b.ok && b.title, b ? b.buttons.join('・') : '窓が出ない');
      ck(`${tag} ギフトの一覧の窓: 今日の段が見えて、最後の日まで送れる`, !!b && b.today && b.last, b ? `一覧の高さ ${b.boxH}px` : '');
      ck(`${tag} エラーが無い`, !errors.length, errors[0] || '');
    } catch (e) { ck(`${tag} 最後まで進めた`, false, String(e).split('\n')[0]); } finally { await ctx.close(); }
  };
  const jobs = [...SIZES.map((s) => [s, 2]), [[320, 568], 7], [[568, 320], 7]];
  const worker = async () => { while (jobs.length) await one(...jobs.shift()); };
  await Promise.all([1, 2, 3].map(worker)); await browser.close(); server.close();
  console.log(ng ? `\n${ng}件 NG` : '\nすべてOK'); process.exit(ng ? 1 : 0);
})();
