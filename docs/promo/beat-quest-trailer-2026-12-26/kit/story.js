// お話の場面を撮る: node story.js <名前> <お話の id> <行の番号> <秒> [途中で次の行へ送る秒,…]   行の番号 -1 … 1行ずつ小さく写して番号を探す
const { start, film } = require('./bq');
const [name, id, line, sec, nexts = ''] = process.argv.slice(2);
(async () => {
  const s = await start({ done: Number(process.env.DONE || 3) }); await s.click('[data-rhythm-hub-story]'); await s.page.waitForSelector('[data-beat-quest-map]', { timeout: 15000 }); await s.wait(500);
  await s.js((x) => { beatQuestPlayStory(x, null); }, id); await s.page.waitForSelector('[data-event-story]', { timeout: 15000 }); await s.wait(1500);
  const at = () => s.js(() => { const e = document.querySelector('[data-event-story]'); return e ? Number(e.dataset.storyStep) : -1; });
  const next = () => s.js(() => { const b = [...document.querySelectorAll('[data-event-story] button')].filter((x) => !/スキップ|戻|記録|ログ/.test(x.textContent)).pop(); if (b) b.click(); return !!b; });
  if (+line < 0) { let last = -2; for (let i = 0; i < +sec; i++) { const a = await at(); if (a < 0) break; if (a !== last) { await s.wait(700); await s.shot(`${name}-${String(a).padStart(2, '0')}`); console.log(a, (await s.js(() => document.querySelector('[data-event-story]').innerText.replace(/\s+/g, ' '))).slice(0, 110)); last = a; } await next(); await s.wait(220); } await s.close(); process.exit(0); }
  const till = async (n) => { for (let i = 0; i < 200 && (await at()) < n; i++) { await next(); await s.wait(150); } }; await till(+line); await s.wait(+(process.env.LEAD || 300));
  await s.js(() => { const e = document.createElement('style'); e.id = 'hs'; document.head.append(e); for (const b of document.querySelectorAll('[data-event-story] button')) if (/スキップ|ログ|記録/.test(b.textContent)) b.style.visibility = 'hidden'; });
  await film(s, name, +sec, { at: Object.fromEntries(nexts.split(',').filter(Boolean).map((t) => [t, next])) }); console.log('終わりの行', await at(), s.pageErrors); await s.close(); process.exit(0);
})().catch((e) => { console.log('ERR', e.stack.slice(0, 600)); process.exit(1); });
