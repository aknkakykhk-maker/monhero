// 1つの案を、ふだんの演奏中と、モンスターノーツを取った直後の2枚撮る(撮影台へ送る命令)
const V='@V', T=H.W>H.H?'w':'t', D='/tmp/claude-0/s/845821768027/scratchpad/film/st-'+T+'-'+V;
await H.open({ local: { mh_rhythm_hud_look_v1: V } }); page = H.page; cdp = H.cdp;
await H.start(); await page.waitForFunction(() => window.__mhTestHooks?.rhythmNotes?.(), null, { timeout: 30000, polling: 60 });
await page.evaluate(() => { const i = document.querySelector('[data-rhythm-song-intro]'); i && i.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
await H.until(0); await H.hands();
// 手の印(赤い丸)は写さない
await page.evaluate(() => { for (const e of document.body.children) if (/pointer-events:\s*none/.test(e.getAttribute('style') || '') && !e.id) e.style.visibility = 'hidden'; });
await H.until(17950, 60000); await H.rate(0.0001); await page.waitForTimeout(120); await H.shot(D + '-a.png');
await H.rate(0.85); await H.until(21560, 60000); await H.rate(0.12); await H.until(21660, 60000); await H.rate(0.0001); await page.waitForTimeout(120); await H.shot(D + '-b.png');
return String(await H.songMs());
