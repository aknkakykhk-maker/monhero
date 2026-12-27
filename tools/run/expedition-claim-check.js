#!/usr/bin/env node
// 遠征の受け取り(45-expedition-ui.jsx・60-app.jsx の claimExpedition)を、本物のゲームで見る(社長 r1223-972〜974)。約40秒
//   1. 「全部受け取る」は、画面で今選んでいる方針・難易度で受け取る(前の方針ではない)
//   2. 絆が余る時は、受け取らずに「絆を分ける」の画面へ移り、余りを見せる。そのまま受け取る事もできる
//   3. 自動限界突破で使う数を、受け取る前と旅の記録に出す。出した数と、本当に減った数が同じ
//   node tools/run/expedition-claim-check.js     SHOT_DIR=… で止め絵も撮る(縦390・縦320・横844)
'use strict';
process.env.PORT = process.env.PORT || '8947';
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = path.resolve(__dirname, '..', '..'), SHOT = process.env.SHOT_DIR || '', file = path.join(ROOT, 'tools/battle/quick-run-anywhere-browser-check.js');
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
let src = fs.readFileSync(file, 'utf8').replace(/^#!.*\n/, ''); src = src.slice(0, src.indexOf('(async () => {\n  let playwright')).replace('browser.newPage({ viewport })', 'browser.newPage({ viewport, deviceScaleFactor: 2 })')
  .replace("heroRosterEntry: 'Suezo'", "heroRosterEntry: 'masu:q0'").replace("allies: [{ rosterEntry: null, slot: null }, { rosterEntry: null, slot: null }, { rosterEntry: null, slot: null }]", "allies: [{ rosterEntry: 'masu:q1', slot: null }, { rosterEntry: 'masu:q2', slot: null }, { rosterEntry: 'masu:q3', slot: null }]");
const load = (code) => { const m = new Module(file); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(`${code}\nmodule.exports={serve,boot};`, file); return m.exports; };
const HOUR = 3600000, SIZES = [[390, 844], [320, 568], [844, 390]];
// 端末の保存。masu … どのマスモンにも同じに足す物 / prefs … 前に受け取った時の選び方
const seeded = ({ masu = {}, prefs = {}, xp = 50000000, gold = 1000 }) => {
  const mons = [['Mocchi', 'もちまる', 90000], ['Suezo', 'スエ', 52000], ['Golem', 'ガンタ', 41000], ['Tiger', 'シロ', 30000], ['Ham', 'ハムキチ', 20000], ['Pixie', 'ルル', 16000]].map(([baseId, name, bondXp], i) => ({ id: `q${i}`, baseId, name, bondXp, rebirthCount: 40, levelCap: 400, createdAt: 1, statPoints: { hp: 1e6, atk: 1e5, def: 1e5, guts: 200 }, ...masu }));
  const trip = { v: 1, started: true, pace: { Normal: 72000 }, pool: { Normal: { laps: 246.2, units: 276 }, Hell: { laps: 186, units: 276 } }, total: { trips: 11, laps: 2100, ms: 28 * HOUR }, prefs: { policy: 'growth', difficulty: 'Normal', ...prefs }, since: { ms: 3 * HOUR, songs: 24, songLaps: 96, kinds: { beat: 1.5 * HOUR, success: 52 * 60000, battle: 24 * 60000, other: 14 * 60000 }, best: null } };
  return load(src.replace("put('mh_gold', 1000);", () => `put('mh_gold', ${gold}); window.__mhExpeditionPreview = true; put('mh_masu_mons',${JSON.stringify(mons)}); put('mh_masu_migrated',true); put('mh_breeder_xp',${xp}); put('mh_owned_items',{rainbow_psyche:5000}); put('mh_beat_shop_vip_letter_seen_v1',true); put('mh_monster_roster',${JSON.stringify(mons.map((m) => `masu:${m.id}`))}); put('mh_expedition_v1',${JSON.stringify(trip)});`));
};
const num = (s) => Number(String(s).replace(/[^0-9]/g, ''));
(async () => {
  const browser = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), server = await seeded({}).serve();
  const shot = async (page, name) => { if (!SHOT) return; fs.mkdirSync(SHOT, { recursive: true }); for (const [w, h] of SIZES) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(450); await page.screenshot({ path: path.join(SHOT, `${name}-${w}x${h}.png`) }); } await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(250); };
  const read = (page) => page.evaluate(() => { const j = (k) => JSON.parse(localStorage.getItem(k) || 'null'), m = j('mh_masu_mons'), x = j('mh_expedition_v1'); return { gold: j('mh_gold'), psyche: j('mh_owned_items').rainbow_psyche, xp: j('mh_breeder_xp'), bond: m.reduce((s, a) => s + a.bondXp, 0), breaks: m.reduce((s, a) => s + a.rebirthCount, 0), laps: Math.floor(x.pool.Normal?.laps || 0), policy: x.prefs.policy, trips: x.total.trips }; });
  const shown = (page) => page.evaluate(() => [...document.querySelectorAll('.xpd .rw b')].map((e) => Number(e.textContent.replace(/[^0-9]/g, ''))));
  const spent = (page) => page.evaluate(() => { const e = document.querySelector('.xpd [data-expedition-break]'); return e ? e.textContent : ''; });
  const open = async (opt) => { const r = await seeded(opt).boot(browser, false, undefined, 'Normal'), { page } = r; await page.waitForSelector('[data-expedition-chip]', { timeout: 40000 }); await page.waitForTimeout(1200); await page.evaluate(() => document.querySelector('[data-expedition-chip]').click()); await page.waitForSelector('[data-expedition="get"]', { timeout: 8000 }); await page.waitForTimeout(400); return r; };
  const press = (page, sel) => page.evaluate((s) => { const b = document.querySelector(s); if (!b || b.disabled) return false; b.click(); return true; }, sel);
  const toRecord = async (page) => { await page.waitForSelector('[data-expedition-return]', { timeout: 8000 }); await page.evaluate(() => document.querySelector('[data-expedition-return]').click()); await page.waitForSelector('[data-expedition-return="end"]', { timeout: 8000 }); await page.evaluate(() => document.querySelector('[data-expedition-return] button').click()); await page.waitForSelector('[data-expedition="record"]', { timeout: 5000 }); await page.waitForTimeout(400); };
  try {
    await Promise.all([(async () => {
      const { page, fatal } = await open({ prefs: { policy: 'diamond' } });
      await page.evaluate(() => [...document.querySelectorAll('[data-expedition-policy] button')].find((b) => b.textContent === '育成').click()); await page.waitForTimeout(200);
      await page.fill('[data-expedition-count]', '10'); await page.evaluate(() => document.activeElement.blur()); await page.waitForTimeout(150);
      await page.evaluate(() => [...document.querySelectorAll('.xpd button')].find((b) => b.textContent.trim() === '全部').click()); await page.waitForTimeout(200);
      const a = await read(page), want = await shown(page), word = await page.evaluate(() => document.querySelector('[data-expedition-same]').textContent.trim()); await shot(page, '受け取り');
      await press(page, '[data-expedition-same]'); await page.waitForSelector('[data-expedition-return]', { timeout: 8000 }); const b = await read(page);
      check('「全部受け取る」: 前がダイヤでも、画面の「育成」で受け取る', word === '全部受け取る' && want[0] > 0 && b.xp - a.xp === want[0] && b.gold - a.gold === want[1] && b.bond - a.bond === want[2] && b.psyche - a.psyche === want[3] && b.laps === 0 && b.policy === 'growth', JSON.stringify([word, want, a, b]));
      check('全部受け取る: エラーが出ない', fatal.length === 0, fatal.join(' / '));
    })(), (async () => {
      const { page, fatal } = await open({ xp: 1000, masu: { bondXp: 9e9, autoRepeatBreakthroughMode: 'off' } }), a = await read(page);
      await press(page, '[data-expedition-same]'); await page.waitForTimeout(900); const mid = await read(page), at = await page.evaluate(() => [document.querySelector('.xpd')?.dataset.expedition, document.querySelector('.xpd').innerText]);
      check('絆が余る時: 受け取らずに「絆を分ける」へ移り、余りが見える', at[0] === 'alloc' && /みんな上限。[\d,]+ は入りません/.test(at[1]) && mid.laps === a.laps && mid.gold === a.gold && mid.trips === a.trips, JSON.stringify([at[0], a.laps, mid.laps])); await shot(page, '絆が余る');
      await press(page, '[data-expedition-claim]'); await page.waitForSelector('[data-expedition-return]', { timeout: 8000 }); const b = await read(page);
      check('絆が余る時: そのまま受け取る事もできる', b.laps === 0 && b.gold > a.gold && b.xp > a.xp && b.bond === a.bond && b.trips === a.trips + 1, JSON.stringify([a, b])); check('絆が余る時: エラーが出ない', fatal.length === 0, fatal.join(' / '));
    })(), (async () => {
      const { page, fatal } = await open({ gold: 5000000, masu: { bondXp: 9e9, rebirthCount: 0, levelCap: 100, autoRepeatBreakthroughMode: 'follow' } }), a = await read(page), want = await shown(page), line = await spent(page); await shot(page, '限界突破-受け取り');
      const [, n, gold, psyche] = line.match(/自動限界突破 ([\d,]+)回ダイヤ −([\d,]+)・プシュケー −([\d,]+)/) || [];
      await press(page, '[data-expedition-next]'); await page.waitForSelector('[data-expedition-alloc]', { timeout: 5000 }); check('自動限界突破: 絆を分ける画面にも、同じ数が出る', !!line && await spent(page) === line, line); await shot(page, '限界突破-分ける');
      await press(page, '[data-expedition-claim]'); await toRecord(page); const b = await read(page), after = await spent(page); await shot(page, '限界突破-記録');
      check('自動限界突破: 出した数と、本当に使った数・回数が同じ', num(n) > 0 && b.breaks - a.breaks === num(n) && a.gold + want[1] - b.gold === num(gold) && a.psyche + want[3] - b.psyche === num(psyche) && num(gold) > 0, JSON.stringify([line, want, a, b])); check('自動限界突破: 旅の記録にも同じ数が出る', after === line, after);
      // ミッション(2026-12-26 r1223-948・978): 受け取った周で、クイックと戦った数は全部・勝った数は1日10勝まで。旅の記録に出した数と、保存した数が同じ
      const m = await page.evaluate(() => { const x = JSON.parse(localStorage.getItem('mh_missions') || '{}'), e = document.querySelector('[data-expedition-mission]'), r = e && e.getBoundingClientRect(); return { d: x.daily || {}, w: x.weekly || {}, m: x.monthly || {}, days: x.weeklyExpeditionDays || [], text: e ? e.textContent : '', inside: !!r && r.left >= 0 && r.right <= innerWidth && e.scrollWidth <= e.clientWidth + 1 }; }), laps = a.laps;
      check('ミッション: 受け取った周が、クイック・戦った数に全部・勝った数に10まで入る', laps > 1 && [m.d, m.w, m.m].every((c) => c.quickClears === laps && c.battles === laps * 10 && c.wins === 10) && m.m.quickRuns === laps && m.days.length === 1, JSON.stringify([laps, m.d.quickClears, m.d.battles, m.d.wins, m.m.quickRuns, m.days]));
      check('ミッション: 旅の記録の数が、保存した数と同じで、はみ出さない', m.text.replace(/,/g, '') === `ミッションクイック +${laps}・勝った数 +10` && m.inside, m.text);
      await page.evaluate(() => [...document.querySelectorAll('.xpd button')].pop().click()); check('自動限界突破: エラーが出ない', fatal.length === 0, fatal.join(' / '));
    })(), (async () => {
      // 受け取る周の数が空・0 のまま「絆を分ける」を押しても、1周ぶんで進まない(ほかの数の欄と同じ・r1226-063)
      const { page, fatal } = await open({}), a = await read(page), at = () => page.evaluate(() => document.querySelector('.xpd')?.dataset.expedition), note = () => page.evaluate(() => (document.querySelector('.xpd').innerText.match(/1周以上を入れてください/) || [''])[0]);
      const input = page.locator('[data-expedition-count]'), next = page.locator('[data-expedition-next]');
      for (const typed of ['0', '']) {
        await input.focus(); await input.fill(typed); await page.waitForTimeout(150);
        check(`周の数が「${typed}」のあいだ: ごほうびも0・知らせが出る`, (await shown(page)).every((v) => v === 0) && await note() !== '', JSON.stringify(await shown(page))); if (typed === '0') await shot(page, '周の数が0');
        if (typed === '0') for (const [w, h] of [[320, 568], [360, 640], [390, 844], [844, 390], [568, 320]]) { // 知らせの行が増えても、下の2つのボタンが切れず、押せる
          await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(350);
          const r = await page.evaluate(() => ['same', 'next'].map((k) => { const e = document.querySelector(`[data-expedition-${k}]`), q = e.getBoundingClientRect(), hit = (y) => e.contains(document.elementFromPoint(q.x + q.width / 2, y)); let box = innerHeight; for (let n = e.parentElement; n; n = n.parentElement) if (getComputedStyle(n).overflowY !== 'visible') box = Math.min(box, n.getBoundingClientRect().bottom); return { k, room: Math.round(box - q.bottom), ok: hit(q.top + 4) && hit(q.bottom - 4) }; }));
          check(`周の数が0・${w}×${h}: 下の2つのボタンが影まで見えて、上から下まで押せる`, await note() !== '' && r.every((b) => b.ok && b.room >= 6), JSON.stringify(r));
        }
        if (typed === '0') { await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(250); } await input.focus(); await input.fill(typed);
        await next.click({ force: true }); await next.click({ force: true }).catch(() => {}); await page.waitForTimeout(300);
        check(`周の数が「${typed}」のまま続けて2回押しても進まない`, await at() === 'get' && (await read(page)).laps === a.laps); check('欄が1に戻ったら、知らせはすぐ消える', Number(await input.inputValue()) >= 1 && await note() === '', await input.inputValue()); await page.waitForTimeout(600);
      }
      await next.click(); await page.waitForTimeout(500); check('1に戻った後にもう1度押すと、進む', await at() === 'alloc', await at()); check('周の数が0: エラーが出ない', fatal.length === 0, fatal.join(' / '));
    })(), (async () => {
      const { page } = await open({ masu: { autoRepeatBreakthroughMode: 'off' } }); check('自動限界突破が切の時は、行を出さない', await spent(page) === '');
    })()]);
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
