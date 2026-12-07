// イベント回想の一覧(プロフィール →「思い出」の扉)を、ジャンル → まとまり → お話 の順に歩く道具(2026-12-07)。
// 2026-11-23 に回想の一覧が「ジャンルの一覧 → そのジャンルの中身」の2ページ立てになり、
// 前の「まとまりの札が最初から並ぶ」作りを前提にした検査が空振りしていた。
// visit(page) は、お話の一覧が開いているときに呼ばれる。真を返したら歩くのをやめる。
const ids = (page, attr) => page.evaluate((a) => [...document.querySelectorAll(`[${a}]`)].map((b) => b.getAttribute(a)), attr);
const click = (page, attr, id) => page.evaluate(([a, v]) => document.querySelector(`[${a}="${v}"]`)?.click(), [attr, id]);
module.exports = async function walkReplay(page, visit) {
  const genres = await ids(page, 'data-event-replay-genre');
  if (!genres.length) { // ジャンルの無い(前の)作り
    for (const g of await ids(page, 'data-event-replay-group')) {
      await click(page, 'data-event-replay-group', g); await page.waitForTimeout(300);
      if (await visit(page)) return true;
      await page.evaluate(() => document.querySelector('[data-event-replay-back]')?.click()); await page.waitForTimeout(200);
    }
    return false;
  }
  for (const gid of genres) {
    await click(page, 'data-event-replay-genre', gid); await page.waitForTimeout(300);
    const groups = await ids(page, 'data-event-replay-group');
    if (groups.length) {
      for (const g of groups) {
        await click(page, 'data-event-replay-group', g); await page.waitForTimeout(300);
        if (await visit(page)) return true;
        await page.evaluate(() => document.querySelector('[data-event-replay-back]')?.click()); await page.waitForTimeout(200);
      }
    } else if (await visit(page)) return true;
    await page.evaluate(() => document.querySelector('[data-event-replay-genre-back]')?.click()); await page.waitForTimeout(250);
  }
  return false;
};
