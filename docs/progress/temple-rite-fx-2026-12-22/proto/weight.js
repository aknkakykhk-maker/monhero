// 重さの目安: いまのオーラと新しいオーラを15体ずつ出し、交互に3回ずつ測る(ブラウザ全体のCPU時間。約1分)
//   先に、リポジトリの根を配るサーバーを :8931 に立てる
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), s = await b.newBrowserCDPSession(), R = { old: [], new: [] };
  const cpu = async () => (await s.send('SystemInfo.getProcessInfo')).processInfo.reduce((a, p) => a + p.cpuTime, 0);
  for (let i = 0; i < 6; i++) {
    const m = i % 2 ? 'new' : 'old', p = await b.newPage({ viewport: { width: 780, height: 700 }, deviceScaleFactor: 2 });
    await p.goto('http://localhost:8931/docs/progress/temple-rite-fx-2026-12-22/proto/aura.html?m=' + m); await p.evaluate(() => window.ready);
    if (m === 'new') await p.evaluate(() => { let last = 0; const f = (t) => { if (t - last > 48) { last = t; for (const c of list) SoulAuraProto.draw(c.x, c.width, c.b, t, c.dataset.s * .21, c.dataset.k !== 'card'); } requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await p.waitForTimeout(1200); const a = await cpu(), t = Date.now(); await p.waitForTimeout(6000); R[m].push(+((await cpu() - a) / ((Date.now() - t) / 1000) * 100).toFixed(1)); await p.close();
  }
  console.log('CPU %(1コア=100) いま', R.old, '新しい', R.new); await b.close();
})();
