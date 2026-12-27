// 「特別な治療」を、端末の保存を本当にいっぱいにして押し、保存の全部の鍵を前後で比べる(#11154)。
// life-cure-browser-check.js の「try { await Promise.all([run(」の行の前へ差し込み、写しの tools/assistant の下で回す
  { const page = await open(390, 844); const dump = () => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])));
    const diff = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => k !== 'zz' && a[k] !== b[k]);
    await page.evaluate(() => { for (let n = 1 << 22; n >= 1; n >>= 1) { try { for (;;) localStorage.setItem('zz', (localStorage.getItem('zz') || '') + 'x'.repeat(n)); } catch (_) {} } });
    for (const cut of [0, 1, 3, 8, 20, 60]) { await page.evaluate(n => { const z = localStorage.getItem('zz'); localStorage.setItem('zz', z.slice(n)); }, cut); const c = await dump(); await page.locator(BTN).evaluate(x => x.click()).catch(() => {}); await page.waitForTimeout(800); const s = await state(page); console.log(`${cut}文字空け: 違い`, diff(c, await dump()).join(' / ') || 'なし', JSON.stringify(s)); if (cured(s, 1)) break; }
    await browser.close(); server.close(); process.exit(0); }
