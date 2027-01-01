#!/usr/bin/env node
require('../shared-serve'); // :8899 が無ければ立てる(単独で回したとき。2026-11-11)
// モンヒロビートのオプションの選択肢(data-rhythm-option-choice)の字が、縦の iPhone の幅で切れていないかを見る(2026-11-07)。
//
//   python3 tools/serve.py を起動した状態で  node tools/mode/rhythm-option-choice-fit-check.js
//
// 【なぜ要るか】
// ノーツの形(2026-11-07)の8つの並びと、選んだ形で見本が描き変わることも見る。
// 社長が本番の iPhone で「ノーツの色」の4つ並びが「標準|パステ|ネオン|見分け」と切れているのを見つけた。
// 4つ並びで長い名前は 2×2 に並べる決まり(29-rhythm-screens.jsx の segments)にしたので、
// オプションの全部のタブ・全部の組を開いて、字が箱からはみ出している選択肢が1つも無いことを確かめる。
const { passTitle } = require('../boot/pass-boot');
const { eventStorySeed } = require('../boot/quiet-boot-seed');
const { chromium } = require('playwright');
const PAGE_URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
let failed = 0;
const ok = (name, cond, detail = '') => { console.log(`${cond ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!cond) failed++; };

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.addInitScript(eventStorySeed()); // 期間中のお話・HOME の案内が、押したい所を覆わないように
  await page.addInitScript(() => {
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('mh_breeder_name', 'けんさ'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true);
    put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_rhythm_tutorial_seen_v1', true);
  });
  const clickText = (p) => page.evaluate((s) => { const rx = new RegExp(s); const x = [...document.querySelectorAll('button')].find((e) => rx.test((e.innerText || '').replace(/\s+/g, ' ').trim())); if (!x) return false; x.click(); return true; }, p);
  try {
    await page.goto(PAGE_URL, { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), undefined, { timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true });
    await passTitle(page, { timeout: 30000 });
    await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), undefined, { timeout: 40000 });
    for (let i = 0; i < 8; i++) { if (!(await clickText('受け取る|閉じる|OK|スキップ'))) break; await page.waitForTimeout(300); }
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    for (let k = 0; k < 2; k++) { await page.waitForSelector('[data-rhythm-mode-solo],[data-rhythm-demo-start]', { timeout: 30000 }).catch(() => {}); await page.evaluate(() => document.querySelector('[data-rhythm-mode-solo]')?.click()); }
    await page.waitForSelector('[data-rhythm-song-row]', { timeout: 30000 });
    for (let i = 0; i < 12; i++) { await page.mouse.click(195, 300); await page.waitForTimeout(200); if (!(await clickText('^スキップ$|閉じる|OK|^確認$'))) break; await page.waitForTimeout(400); }
    await clickText('設定'); await page.waitForTimeout(1200);
    const tabs = ['演奏', '表示', '音', '軽さ'];
    const cut = []; let seen = 0; let twoByTwo = 0; let preview = 0; let shapeCols = 0; let shapeRedraw = false;
    // 新しい設定の画面(印 homeRefresh)は「詳しい設定」→ 棚 → 行を1つずつ開く。見る事は前の画面と同じ
    const fresh = await page.evaluate(() => !!document.querySelector('[data-rbto]'));
    const colsOf = (id) => page.evaluate((x) => { const b = document.querySelector(`[data-rhythm-option-choice="${x}"]`); return b ? getComputedStyle(b.parentElement).gridTemplateColumns.split(' ').length : 0; }, id);
    const swatch = () => page.evaluate(() => document.querySelector('[data-rhythm-note-look-preview] [data-rhythm-note-swatch]')?.toDataURL() || '');
    const press = (sel) => page.evaluate((x) => { const b = document.querySelector(x); if (b) b.click(); return !!b; }, sel);
    if (fresh) {
      await press('[data-rbto-more]'); await page.waitForTimeout(300);
      const shelves = await page.evaluate(() => [...document.querySelectorAll('[data-rbto-shelf]')].map((b) => b.dataset.rbtoShelf));
      for (const shelf of shelves) {
        await press(`[data-rbto-shelf="${shelf}"]`); await page.waitForTimeout(250);
        const rows = await page.evaluate(() => [...document.querySelectorAll('[data-rbto-row]:not([data-kind="lamp"])')].map((li) => li.dataset.rbtoRow));
        for (const row of rows) {
          const part = await page.evaluate(async (id) => { const li = () => [...document.querySelectorAll('[data-rbto-row]')].find((x) => x.dataset.rbtoRow === id); li().querySelector('.rbto-name')?.click(); await new Promise((r) => setTimeout(r, 160));
            return [...li().querySelectorAll('[data-rhythm-option-choice]')].filter((b) => b.offsetParent).map((b) => ({ id: b.getAttribute('data-rhythm-option-choice'), text: (b.innerText || '').trim(), cut: b.scrollWidth > b.clientWidth + 1 })); }, row);
          seen += part.length; part.filter((x) => x.cut).forEach((x) => cut.push(`${shelf}:${x.id}(${x.text})`));
          if (part.some((x) => x.id === 'notePalette:CLEAR')) twoByTwo = await colsOf('notePalette:CLEAR');
          if (part.some((x) => x.id === 'noteShape:PAW')) {
            shapeCols = await colsOf('noteShape:PAW'); preview = await page.evaluate(() => document.querySelectorAll('[data-rhythm-note-look-preview] [data-rhythm-note-swatch]').length);
            const before = await swatch(); await press('[data-rhythm-option-choice="noteShape:PAW"]'); await page.waitForTimeout(400); const after = await swatch(); shapeRedraw = !!before && !!after && before !== after;
            await press('[data-rhythm-option-choice="noteShape:STANDARD"]'); await page.waitForTimeout(300);
          }
        }
        await press('.rbto-back'); await page.waitForTimeout(250);
      }
    }
    for (const tab of fresh ? [] : tabs) {
      await clickText(`^${tab}`); await page.waitForTimeout(700);
      // 組(背景・道・ノーツ…)は1度に1つしか開かないので、1つずつ開いて数える(組の無いタブは1回だけ数える)
      const heads = await page.evaluate(() => document.querySelectorAll('[data-rhythm-fx-group-head]').length);
      const found = [];
      for (let i = 0; i < Math.max(1, heads); i++) {
        if (heads) {
          await page.evaluate((k) => { const b = document.querySelectorAll('[data-rhythm-fx-group-head]')[k]; if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); }, i);
          await page.waitForTimeout(400);
        }
        const part = await page.evaluate(() => [...document.querySelectorAll('[data-rhythm-option-choice]')].filter((b) => b.offsetParent)
          .map((b) => ({ id: b.getAttribute('data-rhythm-option-choice'), text: (b.innerText || '').trim(), cut: b.scrollWidth > b.clientWidth + 1 })));
        part.forEach((f) => { if (!found.some((g) => g.id === f.id)) found.push(f); });
        if (heads) {
          const note = await page.evaluate((k) => document.querySelectorAll('[data-rhythm-fx-group-head]')[k]?.getAttribute('data-rhythm-fx-group-head'), i);
          if (note === 'note') {
            twoByTwo = await page.evaluate(() => { const b = document.querySelector('[data-rhythm-option-choice="notePalette:CLEAR"]'); return b ? getComputedStyle(b.parentElement).gridTemplateColumns.split(' ').length : 0; });
            preview = await page.evaluate(() => document.querySelectorAll('[data-rhythm-note-look-preview] [data-rhythm-note-swatch]').length);
            // ノーツの形(2026-11-07・8つ)は 4列×2段。形を選ぶと見本の絵が描き変わる(元の形へ戻しておく)
            shapeCols = await page.evaluate(() => { const b = document.querySelector('[data-rhythm-option-choice="noteShape:PAW"]'); return b ? getComputedStyle(b.parentElement).gridTemplateColumns.split(' ').length : 0; });
            const pic = () => page.evaluate(() => document.querySelector('[data-rhythm-note-look-preview] [data-rhythm-note-swatch]')?.toDataURL() || '');
            const before = await pic();
            await page.evaluate(() => document.querySelector('[data-rhythm-option-choice="noteShape:PAW"]')?.click()); await page.waitForTimeout(400);
            const after = await pic();
            shapeRedraw = !!before && !!after && before !== after;
            await page.evaluate(() => document.querySelector('[data-rhythm-option-choice="noteShape:STANDARD"]')?.click()); await page.waitForTimeout(300);
          }
        }
      }
      seen += found.length;
      found.filter((f) => f.cut).forEach((f) => cut.push(`${tab}:${f.id}(${f.text})`));
    }
    ok('オプションの選択肢を見つけられた(全部のタブ)', seen >= 20, `${seen}個`);
    ok('縦の iPhone の幅(390px)で、字が切れている選択肢が無い', cut.length === 0, cut.slice(0, 6).join(' / '));
    ok('ノーツの色の4つは 2×2 に並ぶ', twoByTwo === 2, `${twoByTwo}列`);
    ok('ノーツの色と形の欄に、各ノーツの見本が並ぶ', preview >= 4, `${preview}枚`);
    ok('ノーツの形の8つは 4列×2段に並ぶ', shapeCols === 4, `${shapeCols}列`);
    ok('ノーツの形を選ぶと、見本の絵がその場で描き変わる', shapeRedraw);
  } catch (e) {
    ok('オプション画面を開けた', false, String(e.message || e).split('\n')[0]);
  }
  await browser.close();
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK');
  process.exit(failed ? 1 : 0);
})();
