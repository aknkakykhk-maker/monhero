#!/usr/bin/env node
// 遠征の画面(45-expedition-ui.jsx)を本物のゲームで通して見る。印は切のまま、検査だけ入にする。
//   node tools/run/expedition-screen-check.js            はじめての人・受け取りの流れ・分け方・はみ出し(縦2つ・横1つ)
//   node tools/run/expedition-screen-check.js --trial    力だめし(3周)も通す(約1分半)
//   SHOT_DIR=… で止め絵も撮る
//   ★高いブリーダーLvだと、ホームで「レジェンドブリーダーへの招待状」のお話が始まる事があり、その間は札が隠れる(設計どおり)。検査では見た印(mh_beat_shop_vip_letter_seen_v1)を付けておく。付けない時は、たまにだけ落ちた(2026-12-24)
'use strict';
process.env.PORT = process.env.PORT || '8943';
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = path.resolve(__dirname, '..', '..'), SHOT = process.env.SHOT_DIR || '', file = path.join(ROOT, 'tools/battle/quick-run-anywhere-browser-check.js');
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
let src = fs.readFileSync(file, 'utf8').replace(/^#!.*\n/, ''); src = src.slice(0, src.indexOf('(async () => {\n  let playwright')).replace('browser.newPage({ viewport })', 'browser.newPage({ viewport, deviceScaleFactor: 2 })');
const load = (code) => { const m = new Module(file); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(`${code}\nmodule.exports={serve,boot};`, file); return m.exports; };
const MONS = [['Mocchi', 'もちまる', 90000], ['Suezo', 'スエ', 52000], ['Golem', 'ガンタ', 41000], ['Tiger', 'シロ', 30000], ['Ham', 'ハムキチ', 20000], ['Pixie', 'ルル', 16000], ['Monol', 'モノ', 12000], ['Oboro', 'オボロ', 8000], ['Undine', 'しずく', 2000]]
  .map(([baseId, name, bondXp], i) => ({ id: `q${i}`, baseId, name, bondXp, rebirthCount: 40, levelCap: 400, createdAt: 1, statPoints: { hp: 1e6, atk: 1e5, def: 1e5, guts: 200 } }));
const base = `put('mh_gold', 1000); window.__mhExpeditionPreview = true; put('mh_masu_mons',${JSON.stringify(MONS)}); put('mh_masu_migrated',true); put('mh_breeder_xp',50000000); put('mh_beat_shop_vip_letter_seen_v1',true); put('mh_monster_roster',${JSON.stringify(MONS.slice(0, 8).map((m) => `masu:${m.id}`))});`;
const HOURS = 3600000, full = { v: 1, started: true, pace: { Normal: 72000 }, pool: { Normal: { laps: 246.2, units: 276 }, Hell: { laps: 186, units: 276 } }, total: { trips: 11, laps: 2100, ms: 28 * HOURS }, prefs: { policy: 'growth', difficulty: 'Normal' },
  since: { ms: 3 * HOURS, songs: 24, songLaps: 96, kinds: { beat: 1.5 * HOURS, success: 52 * 60000, battle: 24 * 60000, other: 14 * 60000 }, best: { name: 'Monster Hero', score: 983210 } } };
const seeded = (extra) => load(src.replace("put('mh_gold', 1000);", base + extra).replace("heroRosterEntry: 'Suezo'", "heroRosterEntry: 'masu:q0'").replace("allies: [{ rosterEntry: null, slot: null }, { rosterEntry: null, slot: null }, { rosterEntry: null, slot: null }]", "allies: [{ rosterEntry: 'masu:q1', slot: null }, { rosterEntry: 'masu:q2', slot: null }, { rosterEntry: 'masu:q3', slot: null }]"));
const SIZES = [[390, 844, '縦'], [320, 568, '小'], [844, 390, '横']];
(async () => {
  const first = seeded(''), rich = seeded(`put('mh_expedition_v1',${JSON.stringify(full)});`), server = await first.serve(), browser = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const shot = async (page, name) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.screenshot({ path: path.join(SHOT, `${name}.jpg`), type: 'jpeg', quality: 85 }); } };
  const tap = (page, sel) => page.evaluate((s) => { const b = document.querySelector(s); if (!b || b.disabled) return false; b.click(); return true; }, sel);
  const text = (page, t) => page.evaluate((s) => { const b = [...document.querySelectorAll('.xpd button')].find((x) => x.textContent.trim() === s); if (!b || b.disabled) return false; b.click(); return true; }, t);
  const fit = (page) => page.evaluate(() => [...document.querySelectorAll('.xpd *')].filter((e) => !e.children.length && e.textContent.trim() && !e.closest('style')).filter((e) => { const r = e.getBoundingClientRect(), scroll = e.closest('.list,.rec,.side'), cut = getComputedStyle(e).textOverflow === 'ellipsis'; const box = e.closest('.row,.g4>div,.sc'), b = box && box.getBoundingClientRect(), next = e.closest('.row') && e.closest('.min-w-0')?.nextElementSibling; return r.width > 0 && ((!cut && next && r.right > next.getBoundingClientRect().left + 1) || (b && r.right > b.right + 1) || (!cut && e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1) || r.right > innerWidth + 1 || r.left < -1 || (r.bottom > innerHeight + 1 && !(scroll && scroll.scrollHeight > scroll.clientHeight))); }).map((e) => e.textContent.slice(0, 16)));
  const now2 = (page) => page.evaluate(() => ({ t: window.__mhExpeditionProbe.trial(), xpd: document.querySelector('.xpd')?.getAttribute('data-expedition') || null, text: document.body.innerText.slice(0, 200).replace(/\s+/g, ' ') }));
  const each = async (page, name) => { for (const [w, h, k] of SIZES) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(500); const bad = await fit(page); check(`${name}(${k}): 字が枠と画面に収まる`, bad.length === 0, bad.join(' / ')); const main = await page.evaluate(() => { const b = [...document.querySelectorAll('.xpd .mhg-plate.wide:not(.thin)')].pop(); if (!b) return true; const r = b.getBoundingClientRect(); const s = b.closest('.side'); return r.bottom <= (s ? s.getBoundingClientRect().bottom + 5 : innerHeight + 1) && r.height >= 44; }); check(`${name}(${k}): 主なボタンが最初から見える`, main); await shot(page, `${name}-${k}`); } await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(300); };
  try {
    await Promise.all([(async () => {
      const { page, fatal } = await first.boot(browser, false, undefined, 'Normal'); await page.waitForSelector('[data-expedition-chip="new"]', { timeout: 20000 }); await page.waitForTimeout(1500); await shot(page, '1-ホーム-はじめて');
      await tap(page, '[data-expedition-chip]'); await page.waitForSelector('[data-expedition="first"]', { timeout: 8000 }); await each(page, '2-力だめしの案内');
      if (process.argv.includes('--trial')) {
        await tap(page, '[data-expedition-trial-start]'); await page.waitForSelector('[data-expedition-trial]', { timeout: 15000 }); await page.waitForTimeout(6000); await shot(page, '3-力だめし-縦');
        await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(1200); await shot(page, '3-力だめし-横'); await page.setViewportSize({ width: 390, height: 844 });
        const done = await page.waitForSelector('[data-expedition="speed"]', { timeout: 120000 }).then(() => true).catch(() => false), pace = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_expedition_v1') || '{}').pace || {}), rows = await page.evaluate(() => localStorage.getItem('mh_quick_loop_time_v1'));
        check('力だめし: 3周で速さが決まり、その画面が出る', done && pace.Normal >= 30000 && pace.Normal <= 140000, JSON.stringify(pace) + (done ? '' : rows + JSON.stringify(await now2(page)))); if (done) await each(page, '4-速さ'); await tap(page, '[data-expedition-go]');
      } else await tap(page, '[data-expedition-later]');
      await page.waitForSelector('[data-expedition-depart]', { timeout: 8000 }); await page.waitForTimeout(1700); await shot(page, '5-出発'); await page.waitForSelector('[data-expedition-depart]', { state: 'detached', timeout: 9000 });
      check('出発のあとホームへ戻り、札が数に替わる', await page.waitForSelector('[data-expedition-chip]:not([data-expedition-chip="new"])', { timeout: 12000 }).then(() => true).catch(() => false), await page.evaluate(() => { const e = document.querySelector('[data-expedition-chip]'); return e ? `${e.getAttribute('data-expedition-chip')} ${e.getAttribute('data-quick-anywhere-spot')} ${e.style.visibility}` : `札なし ${!!document.querySelector('main.mh-home-scene')} ${document.body.innerText.slice(0, 120).replace(/\s+/g, ' ')}`; })); await shot(page, '5-出発の後'); check('はじめての人: エラーが出ない', fatal.length === 0, fatal.join(' / '));
    })(), (async () => {
      if (!process.argv.includes('--trial')) return;
      // 負けた後の周で戦いの画面から離れたら、力だめしは終わり、編成の控えも残らない
      const { page, fatal } = await first.boot(browser, false, undefined, 'Normal'); await page.waitForSelector('[data-expedition-chip]', { timeout: 20000 }); await tap(page, '[data-expedition-chip]'); await page.waitForSelector('[data-expedition-difficulty]', { timeout: 8000 });
      await tap(page, '[data-expedition-difficulty]'); await page.waitForTimeout(400); await page.evaluate(() => [...document.querySelectorAll('[data-expedition-difficulties] button')].find((b) => /^Hell/.test(b.textContent)).click()); await page.waitForTimeout(300); await tap(page, '[data-expedition-trial-start]');
      const now = () => page.evaluate(() => window.__mhExpeditionProbe.trial()), began = await page.waitForFunction(() => { const t = window.__mhExpeditionProbe.trial(); return t.on && t.laps === 1 && document.querySelector('[data-expedition-trial="1"]') && document.querySelector('[data-battle-auto-button]'); }, null, { timeout: 60000 }).then(() => true).catch(() => false);
      await page.waitForTimeout(2500); const mid = await now(); const left = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /ビート/.test(`${x.getAttribute('aria-label') || ''}${x.textContent}`)); if (!b) return false; b.click(); return true; });
      await page.waitForFunction(() => !window.__mhExpeditionProbe.trial().on, null, { timeout: 10000 }).catch(() => {}); await page.waitForTimeout(3000); const end = await now();
      check('力だめし: 途中で離れたら終わり、周回も編成の控えも残らない', began && mid.on && mid.template === 'Hell' && left && !end.on && !end.stage && end.template !== 'Hell' && !(await page.$('[data-expedition-trial]')), JSON.stringify({ began, mid, left, end })); check('途中で離れる: エラーが出ない', fatal.length === 0, fatal.join(' / '));
    })(), (async () => {
      const { page, fatal } = await rich.boot(browser, true, undefined, 'Normal'); await page.waitForSelector('[data-expedition-chip="246"]', { timeout: 20000 }); await page.waitForTimeout(1500);
      check('裏の周回は自動で始まらない', await page.evaluate(() => !document.querySelector('[data-quick-anywhere]'))); await shot(page, '6-ホーム-たまった');
      await tap(page, '[data-expedition-chip]'); await page.waitForSelector('[data-expedition="get"]', { timeout: 8000 }); await page.waitForTimeout(600); await each(page, '7-受け取り');
      const typed = []; for (const v of ['0', '', '99999', '12.9', '３０', '100']) { await page.fill('[data-expedition-count]', v); await page.waitForTimeout(60); await page.evaluate(() => document.activeElement.blur()); await page.waitForTimeout(80); typed.push(await page.inputValue('[data-expedition-count]')); }
      check('周の数を打ち込める(0・空は1、多すぎる数はたまった分まで、小数は切り捨て)', typed.join() === '1,1,246,12,30,100', typed.join()); await page.evaluate(() => [...document.querySelectorAll('.xpd button')].find((b) => b.textContent.trim() === '全部').click()); await page.waitForTimeout(150); check('「全部」でたまった分に戻る', await page.inputValue('[data-expedition-count]') === '246');
      await tap(page, '[data-expedition-difficulty]'); await page.waitForTimeout(500); await shot(page, '8-難易度'); await page.evaluate(() => [...document.querySelectorAll('[data-expedition-difficulties] button')].find((b) => /^閉じる$/.test(b.textContent.trim())).click()); await page.waitForTimeout(300);
      const before = await page.evaluate(() => [JSON.parse(localStorage.getItem('mh_gold')), JSON.parse(localStorage.getItem('mh_masu_mons')).map((m) => m.bondXp)]);
      await tap(page, '[data-expedition-next]'); await page.waitForSelector('[data-expedition-alloc="auto"]', { timeout: 5000 }); await each(page, '9-分ける-おまかせ'); await text(page, '自由'); await page.waitForTimeout(300);
      const press = (label, n) => page.evaluate(([l, c]) => { let k = 0; for (let i = 0; i < c; i++) { const b = document.querySelector(`.xpd button[aria-label="${l}"]`); if (b && !b.disabled) { b.click(); k++; } } return k; }, [label, n]);
      await press('もちまるを減らす', 1); await page.waitForTimeout(200); check('分け終わるまで受け取れない', !(await tap(page, '[data-expedition-claim]')));
      for (let i = 0; i < 3; i++) { await press('スエを減らす', 1); await page.waitForTimeout(60); await press('ガンタを減らす', 1); await page.waitForTimeout(60); } for (let i = 0; i < 8; i++) { await press('しずくを増やす', 1); await page.waitForTimeout(60); } await each(page, '10-分ける-自由');
      await tap(page, '[data-expedition-claim]'); await page.waitForSelector('[data-expedition-return]', { timeout: 8000 }); await page.waitForTimeout(2300); await shot(page, '11-演出'); await page.waitForSelector('[data-expedition-return="end"]', { timeout: 6000 }); await page.waitForTimeout(200); await shot(page, '12-演出-終わり');
      const after = await page.evaluate(() => [JSON.parse(localStorage.getItem('mh_gold')), JSON.parse(localStorage.getItem('mh_masu_mons')).map((m) => m.bondXp), JSON.parse(localStorage.getItem('mh_expedition_v1'))]);
      check('受け取ると、ダイヤと編成の外の子の絆が増え、たまった分が空になる', after[0] > before[0] && after[1][8] > before[1][8] && !(after[2].pool.Normal?.laps >= 1) && after[2].total.trips === 12, JSON.stringify([after[0] - before[0], after[1][8] - before[1][8], after[2].pool]));
      await page.evaluate(() => document.querySelector('[data-expedition-return] button').click()); await page.waitForSelector('[data-expedition="record"]', { timeout: 5000 }); await each(page, '13-旅の記録');
      // もらった物が記録の板の下にもぐらない・「閉じる」が押せる・遊んだ所の絵が正方形で名前が出る(2026-12-26 社長の写真。高さ720で3つ目と4つ目が隠れていた)
      for (const [w, h] of [[390, 720], [390, 664], [320, 568], [844, 390], [568, 320]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(400);
        const bad = await page.evaluate(() => { const top = (e, y) => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, y(r)); return !!t && e.contains(t); }, out = [], goods = [...document.querySelectorAll('.xpd .g4>div')], close = [...document.querySelectorAll('.xpd .mhg-plate')].pop(), kinds = [...document.querySelectorAll('[data-expedition-kind]')];
          for (const e of goods) { const b = e.querySelector('b'); if (!top(e, (r) => r.top + 3) || !top(e, (r) => r.bottom - 3)) out.push(`${e.getAttribute('aria-label')}が隠れる`); if (b.scrollWidth > b.clientWidth) out.push(`${b.textContent}が切れる`); }
          if (goods.length !== 4) out.push(`もらった物 ${goods.length}`); if (!top(close, (r) => r.top + r.height / 2)) out.push('閉じるが押せない'); if (kinds.length !== 4 || kinds.some((e) => { const r = e.querySelector('i').getBoundingClientRect(); return Math.abs(r.width - r.height) > 1 || r.width < 30 || !e.textContent.trim(); })) out.push('遊んだ所の絵'); return out; });
        check(`旅の記録(${w}×${h}): もらった物が全部見え、「閉じる」が押せる`, bad.length === 0, bad.join(' / ')); }
      await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(300);
      await tap(page, '[data-expedition-fold]'); await page.waitForTimeout(400); await shot(page, '14-旅の記録-たたむ'); await text(page, '閉じる'); await page.waitForTimeout(500); check('閉じるとホームへ戻る', await page.evaluate(() => !document.querySelector('.xpd') && !!document.querySelector('[data-expedition-chip]')));
      check('受け取り: エラーが出ない', fatal.length === 0, fatal.join(' / '));
    })()]);
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
