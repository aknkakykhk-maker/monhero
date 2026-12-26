// 実時間の通信速度に依存しないよう、1人目の投稿中に次の宛先を除外し、4人目で日付を進める。
const { start } = require('./mail-test');
const { launch } = require('./mail-life');
const assert = require('node:assert/strict');

(async () => {
  const browser = await launch();
  try {
    const {db, page, tap} = await start(browser, 320, 568, 10, {delay: 100});
    await tap('[data-assistant-life-visit-open="write"]');
    const recipients = page.locator('[data-alf-mail-to]:checked');
    await recipients.first().waitFor();
    const ids = await recipients.evaluateAll(xs => xs.map(x => x.getAttribute('data-alf-mail-to')));
    assert.equal(ids.length, 10);
    db.blocked.add(ids[2]);
    await page.route('**/assistant_life_friend_visits', async route => {
      if (route.request().method() === 'POST') {
        const host = route.request().postDataJSON().host_id;
        if (host === ids[0]) await page.evaluate(id => {
          ALF_STORE.set({settings: {...ALF_STORE.state.settings, noteOff: [id]}});
        }, ids[1]);
        if (host === ids[3]) await page.clock.setFixedTime(new Date('2026-12-27T04:00:01+09:00'));
      }
      return route.fallback();
    });
    await page.locator('[data-alf-mail-send]').evaluate(button => { button.click(); button.click(); });
    await page.getByText(/朝4時を過ぎ/).waitFor({timeout: 10000});
    assert.deepEqual(db.posts.map(x => x.host_id), [ids[0], ids[3]]);
    assert(db.posts.every(r => r.day === '2026-12-26'));
    assert.equal(db.max, 1);
    console.log('OK　送信中の設定変更・ブロック・連打・朝4時');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
