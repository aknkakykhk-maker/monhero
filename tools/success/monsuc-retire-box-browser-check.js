#!/usr/bin/env node
// 育成完了からボックスを往復しても順位の欄を残し、体数は読み直す。本番には接続しない。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const P = require('./monsuc-play10');

(async () => {
  const browser = await P.chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find(file => fs.existsSync(file)) });
  const server = await P.serve();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await P.isolate(page);
    await page.addInitScript(P.lapSeed, { box: P.boxSeed('box-high'), ctl: 'auto' });
    await page.addInitScript(P.quietBootSeed());
    await page.addInitScript(P.updateNoticeSeed());
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof MonheroSuccessScreen === 'function' && typeof msxLoad === 'function' && typeof MASMON_CALC !== 'undefined', null, { timeout: 100000 });
    await page.evaluate(async () => {
      await msxLoad();
      const id = 'retire-ranking';
      const team = ['Tiger', 'Undine', 'Golem', 'Pixie', 'Suezo', 'Kyubi'].map(species => ({ kind: 'base', species }));
      const s = msxSuc.SUC.newRun({ id, species: 'Mocchi', aid: 'mua', team, aidBondLv: 4, assistFit: true, hpAssist3: true, uketsugu3: true, muaHalf: true, aidSkill3: true, rankBeta3: true, rankBeta4: true, aidSkill2: true });
      Object.assign(s, { turn: 46, over: 'done', pts: 0 });
      localStorage.setItem('mh_monsuc_beta_v1', JSON.stringify({ v: 1, seen: { open: 1, firstend: 1, retire: 1 } }));
      localStorage.setItem(MSX_KEYS.run, JSON.stringify({ v: 1, id, s, nick: 'もちまる', colors: [], from: { base: 'Mocchi' }, items: [], used: 0, phase: 'over', out: null, log: [], startAt: Date.now() }));
      const el = document.body.appendChild(document.createElement('div'));
      ReactDOM.createRoot(el).render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4 }));
    });
    const click = selector => page.locator(selector).click({ timeout: 20000 });
    await click('[data-msx-home-cont]');
    for (const key of ['e0', 'e1']) await click(`[data-msx-r3-${key}]`);
    assert.equal(await page.locator('[data-msx-r3-ap] .ap-pt .lb').innerText(), '残りポイント');
    for (const key of ['auto', 'decide', 'decide']) await click(`[data-msx-r3-${key}]`);
    await page.locator('[data-msx-best3-next], [data-msx-r3-done]').waitFor();
    if (await page.locator('[data-msx-best3-next]').count()) await click('[data-msx-best3-next]');
    const rank = page.locator('[data-msx-r3-done-rank]');
    const before = await rank.innerText({ timeout: 15000 });
    assert.match(before, /登録待ち/);
    await click('[data-msx-r3-done-box]');
    await click('[data-msx-r3-mmlist]');
    await click('[data-msx-r3-mmbye]');
    await click('[data-msx-r3-boxmon="bx1"]');
    await click('[data-msx-mm-bye]');
    await click('[data-msx-mm-bye-yes]');
    await page.locator('[data-msx-r3-boxmon="bx1"]').waitFor({ state: 'detached' });
    for (let i = 0; i < 3 && await page.locator('[data-msx-mm]').count(); i++) await click('.msx .v-hd [data-mh-back]');
    await page.locator('[data-msx-r3-done]').waitFor();
    assert.equal(await rank.count(), 1, 'ボックスから戻ってもランキングの欄を残す');
    assert.equal(await rank.innerText(), before, '通信できないときは登録待ちを残す');
    await page.waitForFunction(() => document.querySelector('[data-msx-r3-done] .bx b')?.textContent === '7');
    assert.deepEqual(errors, []);
    console.log('OK 育成完了からのボックス往復で順位を残し、体数を更新');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
