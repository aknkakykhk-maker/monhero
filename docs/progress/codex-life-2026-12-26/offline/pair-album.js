// BとDを一緒に入れた枝用。手元の生成物だけで、保存先は毎回空のブラウザ環境。
const assert = require('node:assert/strict');
const {launch, local, home} = require('./mail-life');
const pair = '[data-assistant-peer-album="kiki-mua"]';
const cheki = '[data-assistant-life-cheki="kiki-mua"]';
const picture = '[data-life-album-open]';
const large = '[data-life-album-large]';
const sizes = [[390,844],[320,568],[844,390],[1000,1240]];
const days = [20,21,22,23,24].map(day => '2026-12-' + day);
const openGame = async (browser, errors) => {
  const p = await local(browser);
  p.setDefaultTimeout(16000);
  p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(days => {
    localStorage.setItem('mh_assistant_life_cheki_v1', JSON.stringify({mua:days,'kiki-mua':days}));
  }, days);
  await home(p);
  assert.equal(await p.evaluate(() => navigator.onLine), false);
  return p;
};
const tap = async (p, selector) => {
  await p.locator(selector).first().click();
  await p.waitForTimeout(350);
};
async function checkProfile(p) {
  const loaded = new Set();
  p.on('request', r => { if (r.url().includes('/images/life-album/')) loaded.add(r.url()); });
  await p.setViewportSize({width:844, height:390});
  await tap(p, '[aria-label="プロフィールを開く"]');
  await tap(p, '[data-profile-door="assistant"]');
  await p.waitForSelector('[data-assistant-peer-map]');
  assert.equal(loaded.size, 0);
  await tap(p, '[data-assistant-peer-row="kiki-mua"]');
  await p.waitForSelector(pair);
  const state = () => p.evaluate(() => ['mh_assistant_peer_bond_v1','mh_assistant_life_cheki_v1','mh_assistant_peer_album_v1','mh_assistant_life_likes_v1','mh_assistant_life_gift_day_v1','mh_owned_items','mh_assistant_life_room_v1'].map(k => localStorage.getItem(k)));
  const previous = await state();
  assert.equal(await p.locator('[data-assistant-peer-photo-open="0"] img').count(), 0);
  assert.equal(await p.locator(cheki + ' ' + picture).count(), 3);
  assert.ok(loaded.size < await p.locator(picture).count());
  await tap(p, cheki + ' ' + picture);
  await p.waitForFunction(() => [...document.querySelectorAll('[data-life-album-large] img')].filter(im => im.naturalWidth).length === 3);
  for (const [width,height] of sizes) {
    await p.setViewportSize({width,height});
    const box = await p.locator(large).boundingBox();
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height);
    assert.ok(await p.locator('[aria-label="写真を閉じる"]').isVisible());
  }
  await tap(p, '[aria-label="写真を閉じる"]');
  assert.deepEqual(await state(), previous);
  await tap(p, pair + ' [data-peer-introduce]');
  assert.match(await p.locator(pair).innerText(), /予約済み.+16:00/);
  assert.ok(await p.locator(pair + ' [data-peer-introduce]').isDisabled());
  await tap(p, '[data-assistant-peer-give-sheet]');
  await checkGift(p);
  await tap(p, '[data-assistant-life-give-cancel]');
  console.log('プロフィールから予約・贈る前の確認、チェキの拡大と保存値 OK');
  // 別の既存プレイ例へ切替。記録を追加する処理を通さず、試験中のメモリ上だけで全場面を表示。
  await p.evaluate(() => {
    const talks = assistantPeerAllTalks().filter(t => ['mua','kiki'].every(id => assistantPeerMembers(t).includes(id))).slice(0,12).map(t => t.id);
    ASSISTANT_PEER_STORE.set({bond:{'kiki-mua':ASSISTANT_PEER_BOND_LEVELS.at(-1).min}, album:{'kiki-mua':talks}});
  });
  await tap(p, cheki + ' [aria-expanded="false"]');
  const photos = p.locator(pair + ' ' + picture);
  assert.equal(await photos.count(), 24);
  for (const photo of await photos.all()) {
    await photo.scrollIntoViewIfNeeded();
    await photo.locator('img').nth(2).waitFor({state:'attached'});
    const images = await photo.locator('img').evaluateAll(async imgs => {
      await Promise.all(imgs.map(im => im.decode()));
      return imgs.map(im => [im.naturalWidth,im.naturalHeight]);
    });
    assert.deepEqual(images[0], [800,600]);
    assert.equal(images.length, 3);
  }
  assert.equal(loaded.size, 24);
  console.log('全24枚の背景と2人の立ち絵 OK');
}
async function checkGift(p) {
  assert.equal(await p.locator('[data-assistant-life-give-weight]').count(),3);
  assert.equal(await p.locator('[data-assistant-life-give-person$=":unknown"]').count(),2);
  assert.equal(await p.locator('[data-assistant-life-give-left]').getAttribute('data-assistant-life-give-left'),'3');
}
async function checkHouse(p) {
  await tap(p, '[data-home-assistant-life]');
  await p.locator('[data-assistant-life-intro]').waitFor({state:'detached'});
  await tap(p, '[data-assistant-life-room="mua"]');
  const more = '[data-assistant-life-room-more][aria-expanded="false"]';
  if (await p.locator(more).count()) await tap(p, more);
  const solo = '[data-assistant-life-cheki="mua"]';
  await tap(p, solo + ' [aria-expanded="false"]');
  assert.equal(await p.locator(solo + ' ' + picture).count(), 5);
  await tap(p, solo + ' ' + picture);
  await p.waitForFunction(() => [...document.querySelectorAll('[data-life-album-large] img')].filter(im => im.naturalWidth).length === 2);
  await tap(p, '[aria-label="写真を閉じる"]');
  await tap(p, '[data-assistant-life-roomview-close]');
  await tap(p, '[data-assistant-life-icon="friends"]');
  await tap(p, '[data-assistant-life-friend-line="kiki-mua"]');
  await tap(p, '[data-assistant-peer-give-sheet]');
  await checkGift(p);
  await tap(p, '[data-assistant-life-give-go]');
  await p.waitForFunction(() => assistantLifeGiftLeft(ASSISTANT_PEER_STORE.state) === 2);
  const likes = await p.evaluate(() => ['mua','kiki'].map(id => assistantLifeGiftShownLike(id,'gift')));
  assert.deepEqual(likes, ['mid','mid']);
  console.log('1人のチェキと家からの贈り物、使用後の回数と好み OK');
}
(async () => {
  const browser = await launch(), errors = [];
  try {
    for (const test of [checkProfile, checkHouse]) {
      const page = await openGame(browser, errors);
      await test(page);
      await page.context().close();
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
