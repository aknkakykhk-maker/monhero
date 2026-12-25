// 画面の場面: node ui.js starter|map|gear|switch [look]   look … 撮らずに小さい写真だけ
const { start, film } = require('./bq'); const [what, look] = process.argv.slice(2);
const btns = (s) => s.js(() => [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => (b.innerText || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 22) + '|' + Object.keys(b.dataset).join()));
const S = {
  starter: async (s) => { await s.click('[data-rhythm-hub-story]'); await s.wait(1200); await s.js(() => beatQuestStarterAsk(() => {})); await s.page.waitForSelector('[data-beat-quest-starter]'); await s.wait(1800);
    const card = (x) => () => s.click(`[data-beat-quest-starter-card="${x}"]`);
    if (look) { await s.shot('starter'); console.log(await btns(s)); await card('Tiger')(); await s.wait(700); await s.shot('starter2'); return; }
    await film(s, 'starter', 6.6, { at: { 0.8: card('Mocchi'), 2.4: card('Suezo'), 4.0: card('Tiger') } }); },
  map: async (s) => { await s.freeze(); await s.click('[data-rhythm-hub-story]'); if (look) { await s.thaw(); await s.wait(1500); await s.shot('map'); return; } for (let i = 0; i < 40; i++) { await s.step(33); await new Promise((r) => setTimeout(r, 40)); }
    // 横に流れる地図を、第1話の所から第4話の所まで、ゆっくり流す(指で送るのと同じ動き)
    const info = await s.js(() => { const m = document.querySelector('[data-beat-quest-map]'), e = [...m.querySelectorAll('*')].filter((x) => x.scrollWidth > x.clientWidth + 200 && /auto|scroll/.test(getComputedStyle(x).overflowX)).sort((a, b) => b.scrollWidth - a.scrollWidth)[0]; if (!e) return null; window.__m = e; e.style.scrollSnapType = 'none'; e.style.scrollBehavior = 'auto'; return [e.className, e.scrollLeft, e.scrollWidth, e.clientWidth]; }); console.log('地図', info); const goal = info[1];
    await s.js(() => { window.__m.scrollLeft = 0; }); for (let i = 0; i < 20; i++) await s.step(33);
    await film(s, 'map', 6.5, { each: (_, t) => { const u = Math.max(0, Math.min(1, (t - 0.5) / 4.6)), k = u * u * (3 - 2 * u); return s.js((x) => { window.__m.scrollLeft = x; }, goal * k); } }); },
  gear: async (s) => { await s.click('[data-rhythm-hub-gear]'); await s.wait(2500); const tab = (n) => () => s.clickText(new RegExp(`^${n} Lv`));
    if (look) { await s.shot('gear-1'); await tab('ライガー')(); await s.wait(700); await s.shot('gear-2'); await tab('スエゾー')(); await s.wait(700); await s.shot('gear-3'); await s.click('[data-beat-quest-farm-open]'); await s.wait(1500); await s.shot('gear-farm'); console.log(await btns(s)); await s.clickText(/^(閉じる|戻る|装備へ|もどる)/); await s.wait(700); await s.click('[data-beat-quest-combo-open]'); await s.wait(1500); await s.shot('gear-combo'); return; }
    await film(s, 'gear', 6, { at: { 1.6: tab('ライガー'), 3.4: tab('スエゾー') } }); },
  // +4 → +5 は成功 100%。+5 からは失敗する事がある
  forge: async (s) => { await s.click('[data-rhythm-hub-gear]'); await s.wait(2000); await s.click('[data-beat-quest-farm-open]'); await s.wait(2000);
    await film(s, 'forge', 5, { at: { 0.4: () => s.js(() => { const b = [...document.querySelectorAll('[data-beat-quest-farm-arm]')].find((x) => /ルーンソード/.test(x.getAttribute('aria-label') || x.innerText)); if (b) b.click(); return !!b; }), 1.4: () => s.click('[data-beat-quest-farm-plus]:not([disabled])') } }); },
};
(async () => { const s = await start({ done: Number(process.env.DONE || 3) }); await S[what](s); console.log(what, s.pageErrors); await s.close(); process.exit(0); })().catch((e) => { console.log('ERR', e.stack.slice(0, 600)); process.exit(1); });
