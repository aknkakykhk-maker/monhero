// 完成した枝で操作する手元の見本。配信サーバー不要。起動ごとに空のブラウザを使う。
// node docs/progress/codex-life-2026-12-26/offline/play.js C 10 390
const assert = require('node:assert/strict');
const { root, local, home } = require('./mail-life');
const { friends } = require('./friends');
const { chromium } = require(root + '/tools/node_modules/playwright');
const args = process.argv.slice(2);
const smoke = args.includes('--check');
const [mode = 'B', n = '10', size = '390'] = args.filter(v => v !== '--check');
const count = Number(n), width = Number(size);
const height = {320:568,390:844,844:390,1000:1240}[width];
if (!['B','C','D'].includes(mode) || ![0,1,10,50].includes(count) || !height) {
  throw new Error('見本 B・C・D、フレンド数 0・1・10・50、幅 320・390・844・1000 を指定してください');
}
async function show(browser, sample) {
  const page = await local(browser, width, height);
  page.setDefaultTimeout(30000);
  const tap = selector => page.locator(selector).first().click();
  if (sample === 'C') {
    await friends(page, count, {incoming:count === 50 ? 50 : 3, delay:100});
  }
  await home(page);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  if (sample === 'C') {
    await tap('[data-home-assistant-life]');
    await tap('[data-assistant-life-icon="visit"]:visible,[data-alu-tab="visit"]');
    await page.waitForSelector('[data-assistant-life-visit-go]');
    if (count) await page.waitForSelector('[data-alf-house]');
    assert.equal(await page.locator('[data-alf-house]').count(), count);
  } else {
    await tap('[aria-label="プロフィールを開く"]');
    await tap('[data-profile-door="assistant"]');
    await page.waitForSelector('[data-assistant-peer-row="kiki-mua"]');
    if (sample === 'D') {
      await tap('[data-assistant-peer-row="kiki-mua"]');
      await page.waitForSelector('[data-assistant-peer-album="kiki-mua"]');
      await page.evaluate(async () => {
        await ASSISTANT_PEER_STORE.load();
        await ASSISTANT_LIFE_GIFT_STORE.load();
      });
      await page.evaluate(() => {
        const key = 'kiki-mua';
        const q = ASSISTANT_PEER_STORE, g = ASSISTANT_LIFE_GIFT_STORE;
        const stories = assistantPeerAllTalks().filter(t => ['mua','kiki'].every(id => assistantPeerMembers(t).includes(id))).slice(0,12);
        q.set({bond:{...q.state.bond,[key]:ASSISTANT_PEER_BOND_LEVELS.at(-1).min}, album:{...q.state.album,[key]:stories.map(t => t.id)}});
        const days = [20,21,22,23,24].map(d => '2026-12-' + d);
        g.set({cheki:{...g.state.cheki,[key]:days,mua:days}});
      });
      await tap('[data-assistant-life-cheki] [aria-expanded="false"]');
      assert.equal(await page.locator('[data-life-album-open]').count(),24);
    }
  }
  console.log('見本', sample, '準備完了。ゲームの外への通信なし。ウィンドウを閉じると終了します。');
  if (!smoke) await page.waitForEvent('close', {timeout:0});
  else await page.context().close();
}
(async () => {
  const browser = await chromium.launch({
    headless:smoke, executablePath:process.env.CHROMIUM || '/usr/bin/chromium',
    args:['--disable-background-networking','--disable-sync','--no-first-run','--host-resolver-rules=MAP * ~NOTFOUND',
      '--proxy-server=127.0.0.1:1','--window-size='+(width+40)+','+(height+130)]
  });
  try { for (const sample of smoke ? ['B','C','D'] : [mode]) await show(browser, sample); }
  finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
