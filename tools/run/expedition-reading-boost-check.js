#!/usr/bin/env node
// 事件簿・クリスマス特別編を読んでいるあいだ、遠征が3倍たまるか(社長 r1223-587・589)を、時計をずらした本物のゲームで見る。
//   node tools/run/expedition-reading-boost-check.js      約1分
//   ふだん1倍 → 事件簿・特別編で3倍 → 触れずに3分で1倍 → 触れるとまた3倍 → 閉じると1倍 / イベントの後は、イベント回想の特別編も1倍
//   数える間隔だけ15秒から0.5秒に縮めた版を配る。保存は検査用のブラウザの中だけ・外への通信は止める
// run-checks-timeout: 240
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = path.resolve(__dirname, '..', '..'), FILE = path.join(ROOT, 'tools/battle/quick-anywhere-xmas-novel-browser-check.js');
process.env.PORT = process.env.PORT || '8951';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error(`元の文が見つかりません: ${a}`); return s.replace(a, b); };
// 起動の手順は、裏クイックの検査の物を使う(遠征を入にする所だけ替える)
let src = fs.readFileSync(FILE, 'utf8').replace(/^#!.*\n/, '');
src = src.slice(0, src.indexOf('(async () => {\n  let playwright'));
src = swap(src, "await page.addInitScript(require('../boot/quiet-boot-seed').expeditionOffSeed());", `await page.addInitScript(() => { window.__mhExpeditionPreview = true; if (!localStorage.getItem('mh_expedition_v1')) localStorage.setItem('mh_expedition_v1', JSON.stringify({ v: 1, started: true, pool: {}, pace: { Normal: 30000 } })); localStorage.setItem('mh_beat_shop_vip_letter_seen_v1', 'true'); });
  await page.route((u) => !/^(localhost|127\\.0\\.0\\.1)$/.test(u.hostname) && !/supabase\\.co$/.test(u.hostname), (r) => r.abort());
  await page.route(/game-system\\.compiled[^/]*\\.js|\\/compiled\\//, async (r) => { const res = await r.fetch(), body = await res.text(); const next = body.replace(/PLAYTIME_TICK_MS\\s*=\\s*(15000|15e3)/, 'PLAYTIME_TICK_MS=500'); if (next !== body) global.__ticked = true; await r.fulfill({ response: res, body: next }); });`);
src = swap(src, "autoStart: true", 'autoStart: false');
const m = new Module(FILE); m.filename = FILE; m.paths = Module._nodeModulePaths(path.dirname(FILE)); m._compile(`${src}\nmodule.exports={serve,boot};`, FILE);
const { serve, boot } = m.exports;

const LAP = 30000, SPAN = 4000;
const tools = (page) => {
  const read = async () => { await page.evaluate(() => window.__mhExpeditionProbe.flush()); return page.evaluate(() => { const v = JSON.parse(localStorage.getItem('mh_expedition_v1')); return { laps: v.pool.Normal?.laps || 0, ms: v.since.ms }; }); };
  // たまった周 ÷ 本当の時間で進む周
  const rate = async (touch) => { if (touch) await touch(); await page.waitForTimeout(700); const a = await read(); await page.waitForTimeout(SPAN); const b = await read(); return { rate: (b.laps - a.laps) * LAP / (b.ms - a.ms), ms: b.ms - a.ms }; };
  const shift = (ms) => page.evaluate((d) => { window.__clockShift += d; }, ms);
  const say = (r) => `${r.rate.toFixed(2)}倍・${r.ms}ms`;
  return { rate, shift, is: (name, r, want) => check(name, Math.abs(r.rate - want) < 0.02 && r.ms > SPAN * 0.6 && r.ms < SPAN * 1.8, say(r)) };
};
const quiet = async (b) => { for (let i = 0; i < 4 && await b.closePopups(); i++) await b.page.waitForTimeout(300); };

(async () => {
  let pw; try { pw = require('playwright'); } catch { try { pw = require(path.join(ROOT, 'tools/node_modules/playwright')); } catch { console.log('SKIP: playwright が入っていないので確認できません'); return; } }
  const server = await serve(), browser = await pw.chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const during = async () => {
    const b = await boot(browser, '2026-12-25T12:00:00+09:00'), { page } = b, T = tools(page), key = () => page.keyboard.press('Shift');
    T.is('ホームでは1倍', await T.rate(), 1);
    await page.locator('[data-home-xmas-entry],[data-home-event-banner]').first().click(); await page.locator('[data-xmas-novel-open]').waitFor(); await quiet(b);
    T.is('イベントページを開いただけでは1倍', await T.rate(), 1);
    await page.evaluate(() => document.querySelector('[data-xmas-novel-open]').click()); await page.locator('[data-xmas-novel-host]').waitFor({ state: 'attached' });
    T.is('事件簿を開いているあいだは3倍', await T.rate(), 3);
    await T.shift(3 * 60000);
    T.is('事件簿: 触れずに3分たつと1倍', await T.rate(), 1);
    T.is('事件簿: また触れると3倍', await T.rate(key), 3);
    await page.evaluate(() => { xmasNovelPresence.open = false; }); // 閉じた印だけを見る(閉じる操作は quick-anywhere-xmas-novel-browser-check.js)
    T.is('事件簿: 閉じると1倍', await T.rate(key), 1);
    check('エラーが出ない(事件簿)', b.fatal.length === 0, b.fatal.join(' / ')); await b.ctx.close();
  };
  const special = async () => {
    const b = await boot(browser, '2026-12-25T12:00:00+09:00'), { page } = b, T = tools(page), key = () => page.keyboard.press('Shift');
    await page.locator('[data-home-xmas-entry],[data-home-event-banner]').first().click(); await page.locator('[data-xmas-special-entry]').waitFor(); await quiet(b);
    await page.evaluate(() => document.querySelector('[data-xmas-special-entry]').click()); await page.locator('.mh-flower .fl-go').waitFor();
    T.is('特別編を開いているあいだは3倍', await T.rate(key), 3);
    await T.shift(3 * 60000);
    T.is('特別編: 触れずに3分たつと1倍', await T.rate(), 1);
    T.is('特別編: また触れると3倍', await T.rate(key), 3);
    await T.shift(Date.parse('2026-12-31T04:00:00+09:00') - Date.parse('2026-12-25T12:00:00+09:00'));
    T.is('特別編: 開いたままイベントが終わると1倍', await T.rate(key), 1);
    await T.shift(Date.parse('2026-12-25T12:00:00+09:00') - Date.parse('2026-12-31T04:00:00+09:00'));
    await key(); await page.locator('.mh-flower header button').first().click(); await page.locator('[data-xmas-special-entry]').waitFor();
    T.is('特別編: 閉じると1倍', await T.rate(key), 1);
    check('エラーが出ない(特別編)', b.fatal.length === 0, b.fatal.join(' / ')); await b.ctx.close();
  };
  const replay = async () => {
    const b = await boot(browser, '2027-01-05T12:00:00+09:00'), { page } = b, T = tools(page);
    await page.locator('.mh-home-player').click(); await page.getByRole('button', { name: /思い出|イベント回想/ }).first().click();
    await page.locator('[data-event-replay-genre="event"]').click(); await page.locator('[data-event-replay-group="xmas"]').click();
    const row = page.locator('[data-event-replay-open="xmas_special_2026"]');
    if (await row.waitFor({ timeout: 5000 }).then(() => true, () => false)) {
      await row.click(); await page.locator('.mh-flower .fl-go').waitFor();
      T.is('イベントの後: イベント回想の特別編は1倍', await T.rate(() => page.keyboard.press('Shift')), 1);
    } else check('イベントの後: イベント回想に特別編がある', false);
    check('エラーが出ない(イベントの後)', b.fatal.length === 0, b.fatal.join(' / ')); await b.ctx.close();
  };
  try { await Promise.all([during, special, replay].map((run) => run().catch((e) => check('最後まで進む', false, String(e.message || e).slice(0, 400))))); check('数える間隔を縮めた版で見た', global.__ticked === true); } finally { await browser.close(); server.close(); }
})().then(() => { console.log(failed ? `${failed}件のNGがあります` : 'すべてOK'); process.exit(failed ? 1 : 0); }, (e) => { console.error(e); process.exit(1); });
