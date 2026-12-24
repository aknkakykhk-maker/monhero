#!/usr/bin/env node
// 遠征の受け取りの画面(横)で、下の2つのボタンが切れず、ごほうびの名前が言葉の途中で折れないか(2026-12-25 iPhone の見回り)。
//   node tools/run/expedition-landscape-fit-check.js      (約30秒。SHOT_DIR=… で止め絵も撮る)
// 切り欠きのある iPhone の余白(左右47・下21)は、ふつうの検査のブラウザでは 0 になって見逃す。画面の余白の変数(--mh-sa-*)を直に入れて見る。
// 列に収まらない小さい横(667×375・568×320)では、ボタンが列の下に留まり、上の中身だけが送られる
'use strict';
process.env.PORT = process.env.PORT || '8946';
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = process.env.MH_ROOT || path.resolve(__dirname, '..', '..'), SHOT = process.env.SHOT_DIR || '', file = path.join(ROOT, 'tools/battle/quick-run-anywhere-browser-check.js');
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
let src = fs.readFileSync(file, 'utf8').replace(/^#!.*\n/, ''); src = src.slice(0, src.indexOf('(async () => {\n  let playwright')).replace('browser.newPage({ viewport })', 'browser.newPage({ viewport, deviceScaleFactor: 2 })');
const mons = [['Mocchi', 'もちまる', 90000], ['Suezo', 'スエ', 52000], ['Golem', 'ガンタ', 41000]].map(([baseId, name, bondXp], i) => ({ id: `q${i}`, baseId, name, bondXp, rebirthCount: 40, levelCap: 400, createdAt: 1, statPoints: { hp: 1e6, atk: 1e5, def: 1e5, guts: 200 } }));
const pool = (laps) => ({ v: 1, started: true, pace: { Normal: 72000 }, pool: { Normal: { laps, units: laps } }, total: { trips: 11, laps: 2100, ms: 1e8 }, prefs: { policy: 'growth', difficulty: 'Normal' }, since: { ms: 10800000, songs: 24, songLaps: 96, kinds: { beat: 1, success: 1, battle: 1, other: 1 } } });
src = src.replace("put('mh_gold', 1000);", `put('mh_gold', 1000); window.__mhExpeditionPreview = true; put('mh_masu_mons',${JSON.stringify(mons)}); put('mh_masu_migrated',true); put('mh_breeder_xp',50000000); put('mh_beat_shop_vip_letter_seen_v1',true); put('mh_monster_roster',${JSON.stringify(mons.map((m) => `masu:${m.id}`))}); put('mh_expedition_v1',${JSON.stringify(pool(2460.2))});`).replace("heroRosterEntry: 'Suezo'", "heroRosterEntry: 'masu:q0'");
const m = new Module(file); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(`${src}\nmodule.exports={serve,boot};`, file);
const SIZES = [[844, 390, 47, 21, '切り欠きのある iPhone'], [932, 430, 59, 21, '大きい iPhone'], [844, 390, 0, 0, '余白なし'], [667, 375, 0, 0, '小さい iPhone'], [568, 320, 0, 0, 'いちばん小さい横']];
(async () => {
  const server = await m.exports.serve(), browser = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    const { page, fatal } = await m.exports.boot(browser, false, { width: 844, height: 390 }, 'Normal'); await page.waitForSelector('[data-expedition-chip="2460"]', { timeout: 20000 });
    await page.evaluate(() => document.querySelector('[data-expedition-chip]').click()); await page.waitForSelector('[data-expedition="get"]', { timeout: 8000 });
    // 周が10倍たまった時(桁が1つ増える)も、同じ大きさで見る。画面はそのままに、受け取る周だけを替えられないので、保存を替えて開き直す
    for (const laps of [2460, 24600]) {
    if (laps !== 2460) { await page.evaluate((n) => { const v = JSON.parse(localStorage.getItem('mh_expedition_v1')); v.pool.Normal = { laps: n, units: n }; localStorage.setItem('mh_expedition_v1', JSON.stringify(v)); }, laps + 0.2); await page.evaluate(() => [...document.querySelectorAll('.xpd button')].find((e) => /ホームへ戻る/.test(e.textContent + (e.getAttribute('aria-label') || ''))).click()); await page.waitForTimeout(1200); await page.evaluate(() => document.querySelector('[data-expedition-chip]').click()); await page.waitForSelector(`[data-expedition-laps="${laps}"]`, { timeout: 8000 }); }
    for (const [w, h, x, b, size] of SIZES) { const name = `${size}・${laps}周`;
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(([x, b]) => { for (const e of [document.documentElement, document.querySelector('.xpd')]) { e.style.setProperty('--mh-sa-left', `${x}px`); e.style.setProperty('--mh-sa-right', `${x}px`); e.style.setProperty('--mh-sa-bottom', `${b}px`); } }, [x, b]); await page.waitForTimeout(400);
      const r = await page.evaluate(() => {
        const side = document.querySelector('.xpd .side'), s = side.getBoundingClientRect(), bad = [];
        const look = (when) => { for (const sel of ['[data-expedition-same]', '[data-expedition-next]']) { const e = document.querySelector(sel), q = e.getBoundingClientRect(), t = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); if (q.top < s.top || q.bottom > s.bottom + 0.5 || !e.contains(t)) bad.push(`${when}: ${e.textContent.trim()} 下へ ${Math.round(q.bottom - s.bottom)}px`); } };
        side.scrollTop = 0; look('初め'); side.scrollTop = 9999; look('下まで送った後'); const more = side.scrollHeight - side.clientHeight; side.scrollTop = 0;
        const rng = document.createRange(), folds = [];
        for (const e of document.querySelectorAll('.xpd .rw > span:not(.mhg-ico)')) for (const w of ['ブリーダー', '経験値', '(合計)', 'ダイヤ', 'プシュケー']) { const tw = document.createTreeWalker(e, 4); for (let n; (n = tw.nextNode());) { const i = n.data.indexOf(w); if (i < 0) continue; rng.setStart(n, i); rng.setEnd(n, i + w.length); if (new Set([...rng.getClientRects()].map((c) => Math.round(c.top))).size > 1) folds.push(w); } }
        const over = [...document.querySelectorAll('.xpd .rw')].filter((e) => { const p = e.closest('section').getBoundingClientRect(), q = e.lastElementChild.getBoundingClientRect(); return q.right > p.right - 4; }).map((e) => e.textContent);
        const diff = document.querySelector('[data-expedition-difficulty]').getBoundingClientRect(), hid = h => h.bottom > document.querySelector('[data-expedition-next]').getBoundingClientRect().top + 2; if (hid(diff) && innerHeight >= 375) bad.push('難易度の行がボタンに隠れる');
        return { bad, folds, over, more };
      });
      check(`${w}×${h} ${name}: 下の2つのボタンが切れない(送っても留まる)`, r.bad.length === 0, r.bad.join(' / ') || `列の余り ${r.more}px`);
      check(`${w}×${h} ${name}: ごほうびの名前が言葉の途中で折れず、数が枠に収まる`, !r.folds.length && !r.over.length, [...r.folds, ...r.over].join('・'));
      if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.screenshot({ path: path.join(SHOT, `受け取り-${w}-${x}${laps === 2460 ? '' : '-多い'}.png`) }); }
    }
    }
    check('エラーが出ない', fatal.length === 0, fatal.join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
