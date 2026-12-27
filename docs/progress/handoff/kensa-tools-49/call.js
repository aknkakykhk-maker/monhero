// live.js が読む。呼ぶ窓で みゅあ を選んで「呼ぶ」を押す
module.exports = async (page, log) => {
  await page.evaluate(() => document.querySelector('[data-rhythm-buddy-tab="assistant"]')?.click()); await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelector('[data-rhythm-assist-card="mua"]')?.click()); await page.waitForTimeout(500);
  await page.screenshot({ path: process.env.OUT + '/picked.png' });
  for (let i = 0; i < 12; i++) { const r = await page.evaluate(() => { if ((RHYTHM_MULTI.view().myCpus || []).length) return 'in'; const b = [...document.querySelectorAll('[data-rhythm-buddy-call-all]')].find(x => x.getClientRects().length); if (b) { b.click(); return 'click'; } document.querySelector('[data-rhythm-assist-card="mua"]')?.click(); return 'pick ' + !!document.querySelector('[data-rhythm-buddy-sheet]'); }); if (r === 'in') break; await page.waitForTimeout(900); if (i > 8) log('呼ぶ', r); }
};
