import sys
root=sys.argv[1]
s=open(root+'/tools/success/success-screen-browser-check.js').read()
a="  await isolate(page);\n};"
assert a in s
s=s.replace(a,"""  await isolate(page);
  const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.exposeFunction('__frames', (a) => { global.__F.push(...a); });
  await page.addInitScript(() => { let last = 0, buf = []; const tick = (t) => { if (last && document.querySelector('.msx[data-msx-view]:not([data-msx-view="home"])')) buf.push(t - last); last = t; if (buf.length >= 30) { window.__frames(buf); buf = []; } requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
};
global.__F = [];
process.on('exit', () => { const f = global.__F.slice().sort((x, y) => x - y); if (!f.length) { console.log('PERF none'); return; } const q = (p) => f[Math.min(f.length - 1, Math.floor(f.length * p))]; console.log(`PERF コマ${f.length} 中央値${q(0.5).toFixed(0)}ms 95%${q(0.95).toFixed(0)}ms 50ms超${f.filter((x) => x > 50).length} 100ms超${f.filter((x) => x > 100).length} fps${(1000 * f.length / f.reduce((a, b) => a + b, 0)).toFixed(1)}`); });""")
a="const SIZES = [[390, 844, '縦390'], [844, 390, '横844'], [320, 568, '幅320']];"
assert a in s; s=s.replace(a,"const SIZES = [[390, 844, '縦390']];")
open(root+'/tools/success/_perf-msx.js','w').write(s)
s=open(root+'/tools/success/_perf-msx.js').read()
a="        // 円盤石から生まれる演出"
assert a in s
s=s.replace(a,"""        { const end = Date.now() + 90000; let turns = 0; while (Date.now() < end) {
          await page.evaluate(() => { const vis = [...document.querySelectorAll('button')].filter((b) => !b.disabled && b.offsetParent !== null && !/中断|戻る|メニュー|記録|詳しく|持ち物/.test(b.innerText));
            const pick = [/次へ|閉じる|短縮/, /育成をはじめる|OK|決定|これにする|このまま/, /^(する|選ぶ)/, /ほめる|褒める/, /トレーニング/].map((r) => vis.find((b) => r.test(b.innerText))).find(Boolean) || document.querySelector('.msx .v-ft button.go:not([disabled])') || vis.find((b) => b.classList.contains('go'));
            if (pick) pick.click(); });
          await page.waitForTimeout(600); }
          const tx = await page.evaluate(() => (document.querySelector('.msx') || document.body).innerText.replace(/\\s+/g, ' ').slice(0, 90)); console.log('PERFAT ' + tx); process.exit(0); }
""" + a,1)
open(root+'/tools/success/_perf-msx.js','w').write(s)
