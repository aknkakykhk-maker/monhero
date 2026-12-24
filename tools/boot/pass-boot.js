// 起動の画面からゲームに入る所を通る、検査の共通の部品(2026-12-23)。
//
//   const { passTitle, passBoot, waitTitle, reachNews } = require('../boot/pass-boot');
//   await passBoot(page);                         // 起動 → HOME(はじめての人は、最初に出る画面)まで
//   await page.getByRole('button', { name: 'TAP TO START' }).click();  await passTitle(page);   // TAP TO START は自分で押すとき
//
// 押し方は2通りあり、どちらでも同じ呼び方で通る(どちらかは、開いたページの window.__mhBootDoor で決まる):
//   今までの形   … TAP TO START → タイトル画面の「トップ画面へ進む」の2回
//   円盤石の扉   … 画面をタップ(1回目・first-tap.js が押す)→ TAP TO START(2回目)。21-boot-door.jsx。印は HOME_REFRESH_PUBLIC_RELEASE。タイトル画面は出ない
// ★押せなければ、どちらの形でも時間切れで失敗する(通ったことにしない)。
require('./first-tap'); // 扉の1回目「画面をタップ」を押す(TAP TO START はその後に出る)
const TITLE = 'button[aria-label="トップ画面へ進む"]';

// ページの中で見る形。'title'=タイトル画面が出ている / 'game'=扉を通ってゲームに入った / ''=まだ
const place = () => {
  if (document.querySelector('button[aria-label="トップ画面へ進む"]')) return 'title';
  return window.__mhBootDoor === true && !document.getElementById('loading') && !document.querySelector('.mhb,[data-boot-door-opening]') && !!document.querySelector('#root > *') ? 'game' : '';
};

// タイトル画面が出るまで待つ。扉の形ではタイトル画面が無いので、扉が開き切るまで待つ
const waitTitle = async (page, opts = {}) => (await page.waitForFunction(place, null, { timeout: opts.timeout || 40000 })).jsonValue();

// TAP TO START のあと、タイトル画面を押してゲームに入る。扉の形では、扉が開き切るまで待つだけ。
//   by:'pointerdown' … Playwright の click でなく、押し始めの合図だけを送る(上に物が重なっていても進めたい検査)
const passTitle = async (page, opts = {}) => {
  const { by, ...click } = opts, where = await waitTitle(page, opts);
  if (where !== 'title') return where;
  if (by === 'pointerdown') await page.locator(TITLE).first().dispatchEvent('pointerdown');
  else await page.getByRole('button', { name: 'トップ画面へ進む' }).click(click);
  return where;
};

const passBoot = async (page, opts = {}) => {
  await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: opts.timeout || 60000 });
  return passTitle(page, opts);
};

// 「更新履歴(お知らせ)」のボタンがある、始まりの画面まで行く(ボタンは押さない)。
//   今までの形 … TAP TO START を押したあとのタイトル画面 / 円盤石の扉 … TAP TO START と同じ画面(押すとゲームに入ってしまうので押さない)
const reachNews = async (page, opts = {}) => {
  const start = page.getByRole('button', { name: 'TAP TO START' });
  await start.waitFor({ timeout: opts.timeout || 40000 });
  if (await page.evaluate(() => window.__mhBootDoor === true)) { await page.locator('.mh-boot-screen.is-door .bd-btn.is-news').waitFor({ timeout: 10000 }); return 'door'; }
  await start.click({ force: true });
  await page.locator(TITLE).first().waitFor({ timeout: opts.timeout || 40000 });
  return 'title';
};

module.exports = { passBoot, passTitle, waitTitle, reachNews };
