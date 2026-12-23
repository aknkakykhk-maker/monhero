#!/usr/bin/env node
// 背の低い画面で、長い窓の下のボタンが最初から見えて押せるか・中身を最後まで送れるかを確かめる(2026-12-24)。
//   見る窓: 神殿「まとめて転生」の確認・プロフィールの「仲良し度のごほうび一覧」。どちらも、画面が低いとボタンが下に隠れていた。
//   node tools/ui/low-window-fit-check.js      SHOT_DIR=<フォルダ> で写真を残す
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { passBoot } = require('../boot/pass-boot'), seed = require('../boot/quiet-boot-seed');
const ROOT = path.resolve(__dirname, '..', '..'), SHOT = process.env.SHOT_DIR || '';
let chromium; try { ({ chromium } = require('playwright')); } catch { console.log('SKIP: playwright が無い'); process.exit(0); }
let ng = 0; const ck = (name, ok, more = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${more ? ` — ${more}` : ''}`); if (!ok) ng += 1; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const serve = () => new Promise((r) => { const s = http.createServer((q, a) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { a.writeHead(404); a.end(); return; } a.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(a); }); s.listen(0, () => r(s)); });
const SIZES = [[390, 664], [375, 667], [320, 568], [844, 390], [667, 375], [568, 320]];
const seen = (e) => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.top >= 0 && r.bottom <= innerHeight && !!t && e.contains(t); };
// names = 下に並ぶボタンの名前 / last = 送った先の、いちばん後ろの中身
const look = ([sel, names, last, src, must]) => { const w = document.querySelector(sel); if (!w) return null; const see = eval(src); // eslint-disable-line no-eval
  const bs = names.map((n) => [...w.querySelectorAll('button')].find((b) => new RegExp(n).test(b.innerText.trim())));
  const r = { buttons: bs.map((b, i) => `${names[i]}:${b && see(b) ? '見える' : '隠れる'}`).join('・'), ok: bs.every((b) => b && see(b)), title: see(w.querySelector('h2,h3')) };
  // must = ボタンと一緒に、送らなくても見えているはずの行(取り消せない操作の、かかる物と失う物)
  r.must = (must || []).every((m) => { const e = [...w.querySelectorAll('span')].find((x) => x.textContent.trim() === m); return !!e && see(e); });
  for (const e of [w, ...w.querySelectorAll('ol,ul')]) e.scrollTop = 1e5; const l = [...w.querySelectorAll(last)].pop(), b = bs[0] && bs[0].getBoundingClientRect(), q = l && l.getBoundingClientRect(); r.last = !!q && !!b && q.bottom <= b.top + 1 && q.bottom > 0; r.still = bs.every((x) => x && see(x)); return r; };
(async () => {
  const server = await serve(), browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), url = `http://localhost:${server.address().port}/monster-hero/index.html`;
  const one = async ([w, h]) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOT ? 2 : 1 }), page = await ctx.newPage(), errors = [], tag = `${w}×${h}`; page.on('pageerror', (e) => errors.push(String(e)));
    try {
      await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
      await page.addInitScript(() => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', '🐣'); for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1']) put(k, true); put('mh_assistant_selected_v1', 'mua');
        put('mh_masu_mons', ['Golem', 'Ham', 'Mocchi', 'Tiger', 'Pixie', 'Suezo', 'Zan', 'Oboro'].map((x, i) => ({ id: `p${i}`, baseId: x, name: `マスモン${i}`, createdAt: 1, bondXp: 1e13, rebirthCount: 10, levelCap: 200 }))); localStorage.setItem('mh_gold', '99999999'); });
      for (const f of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed']) await page.addInitScript(seed[f]());
      const boot = async () => { await page.goto(url, { waitUntil: 'load', timeout: 60000 }); await passBoot(page, { timeout: 60000 }); await page.waitForSelector('main.mh-home-scene', { timeout: 40000 }); await page.waitForTimeout(1200); };
      const press = async (sel) => { await page.waitForSelector(sel, { timeout: 10000, state: 'attached' }); await page.evaluate((x) => document.querySelector(x).click(), sel); await page.waitForTimeout(600); };
      const text = async (re) => { await page.waitForFunction((x) => [...document.querySelectorAll('button')].some((e) => !e.disabled && e.getClientRects().length && (new RegExp(x).test(e.innerText.replace(/\s+/g, ' ').trim()) || new RegExp(x).test(e.getAttribute('aria-label') || ''))), re, { timeout: 10000 }); await page.evaluate((x) => [...document.querySelectorAll('button')].find((e) => !e.disabled && e.getClientRects().length && (new RegExp(x).test(e.innerText.replace(/\s+/g, ' ').trim()) || new RegExp(x).test(e.getAttribute('aria-label') || ''))).click(), re); await page.waitForTimeout(600); };
      const see = async (name, sel, names, last, id, must) => { await page.waitForTimeout(400); if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.screenshot({ path: path.join(SHOT, `${id}-${w}x${h}.png`) }); }
        const r = await page.evaluate(look, [sel, names, last, `(${seen})`, must]); ck(`${tag} ${name}: 題とボタンが最初から見える`, !!r && r.ok && r.title, r ? r.buttons : '窓が出ない'); ck(`${tag} ${name}: 最後まで送れて、送ってもボタンが見える`, !!r && r.last && r.still); if (must) ck(`${tag} ${name}: 「${must.join('」「')}」が、ボタンと一緒に見える`, !!r && r.must); };
      await boot(); await press('.mh-home-player'); await press('[data-profile-door="assistant"]'); await press('[data-assistant-bond-reward-open]');
      await see('仲良し度のごほうび一覧', '[data-assistant-bond-reward-list]', ['閉じる'], '[data-bond-reward-level]', 'bond');
      await boot(); for (const re of ['^神殿$', '^転生', 'まとめて', '^すべて|全て選択|全部選']) await text(re); await press('[data-reincarnate-bulk-open]');
      await see('まとめて転生の確認', '[data-reincarnate-bulk-confirm]', ['転生', 'キャンセル'], 'p', 'bulk', ['失う物', '必要ダイヤ合計']);
      ck(`${tag} エラーが無い`, !errors.length, errors[0] || '');
    } catch (e) { ck(`${tag} 最後まで進めた`, false, String(e).split('\n')[0]); } finally { await ctx.close(); }
  };
  const jobs = SIZES.slice(); await Promise.all([1, 2, 3].map(async () => { while (jobs.length) await one(jobs.shift()); }));
  await browser.close(); server.close(); console.log(ng ? `\n${ng}件 NG` : '\nすべてOK'); process.exit(ng ? 1 : 0);
})();
