// 名簿の確認中に止める。照合中だった宛先も再開時には対象に残る。
const { start } = require('./mail-test');
const { launch } = require('./mail-life');
const assert = require('node:assert/strict');
(async () => {
  const browser = await launch();
  try {
    const { db, page, tap } = await start(browser, 390, 844, 1);
    await tap('[data-assistant-life-visit-open="write"]');
    await page.locator('[data-alf-mail-send]').waitFor();
    let stopped = false;
    await page.route(/friend_links/, async route => {
      if (!stopped && new URL(route.request().url()).searchParams.get('or')?.includes('and(')) {
        stopped = true;
        await page.getByText('ここで止める').click();
      }
      await route.fallback();
    });
    await tap('[data-alf-mail-send]');
    await page.locator('[data-alf-mail-status="未送信"]').waitFor();
    await page.locator('[data-alf-mail-retry]').waitFor();
    assert(stopped);
    assert.equal(db.posts.length, 0);
    await tap('[data-alf-mail-retry]');
    await page.locator('[data-alf-mail-status="送信済み"]').waitFor();
    assert.equal(db.posts.length, 1);
    console.log('OK　手動停止・再開');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
