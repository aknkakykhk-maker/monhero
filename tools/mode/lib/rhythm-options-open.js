'use strict';
// モンヒロビートの設定の画面を、前の画面(4つのタブ)でも新しい画面(印 homeRefresh・8つの石と棚)でも同じ書き方で開くための部品。
// 検査が「画面の開き方」で落ちないようにする。見る中身は、それぞれの検査が決める。

// 「実際の画面で合わせる」を押す。前の画面は「タイミング調整」の行にそのまま出ている。
// 新しい画面は、石の「タイミング」を選び、右上の数字を押すと出る。押せたら true
async function openCalibrator(page) {
  const has = () => page.evaluate(() => !!document.querySelector('[data-rhythm-calibrator-open]'));
  if (!(await has()) && await page.evaluate(() => { const b = document.querySelector('[data-rbto-stone="timing"]'); if (!b) return false; b.click(); return true; })) {
    await page.waitForTimeout(200);
    await page.evaluate(() => document.querySelector('[data-rbto] .rbto-value')?.click());
    await page.waitForSelector('[data-rhythm-calibrator-open]', { timeout: 5000 }).catch(() => {});
  }
  return page.evaluate(() => { const b = document.querySelector('[data-rhythm-calibrator-open]'); if (!b) return false; b.click(); return true; });
}

module.exports = { openCalibrator };
