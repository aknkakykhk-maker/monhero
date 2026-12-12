// 装備まわりの画面の見本(mock.html)を止め絵にする。
// 使い方: node docs/progress/beat-quest-gear-ui-2026-12-12/shoot.js [画面の名前 …]
const path = require('path');
const { chromium } = require('playwright');
const dir = __dirname;
const SIZES = [[390, 844], [320, 568]];
(async () => {
  const browser = await chromium.launch();
  const only = process.argv.slice(2);
  for (const [w, h] of SIZES) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await page.goto('file://' + path.join(dir, 'mock.html'));
    const names = await page.evaluate(() => window.__SCREENS);
    for (const [i, n] of names.entries()) {
      if (only.length && !only.includes(n)) continue;
      await page.goto('file://' + path.join(dir, 'mock.html') + '?s=' + n);
      await page.waitForLoadState('networkidle');
      // 枠からはみ出す字・小さすぎる字を数える(確かめ表 1・5)
      const bad = await page.evaluate(() => {
        const out = [];
        document.querySelectorAll('#app *').forEach((el) => {
          if (el.closest('svg')) return;
          const own = [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
          if (!own) return;
          const fs = parseFloat(getComputedStyle(el).fontSize);
          if (fs < 10) out.push('小さい字 ' + fs + 'px: ' + el.textContent.trim().slice(0, 12));
          if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).textOverflow !== 'ellipsis' && getComputedStyle(el).display !== 'inline' && !el.classList.contains('chip')) out.push('はみ出し: ' + el.textContent.trim().slice(0, 14));
          const r = el.getBoundingClientRect();
          if (r.right > innerWidth + 1 || r.left < -1) out.push('画面の外: ' + el.textContent.trim().slice(0, 14));
        });
        return out;
      });
      const file = `${String(i + 1).padStart(2, '0')}-${n}-${w}x${h}.png`;
      await page.screenshot({ path: path.join(dir, file) });
      console.log(file + (bad.length ? '  NG ' + bad.join(' / ') : '  OK'));
    }
    await page.close();
  }
  await browser.close();
})();
