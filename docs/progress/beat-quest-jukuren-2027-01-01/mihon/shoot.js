// 見本を撮る: node docs/progress/beat-quest-jukuren-2027-01-01/mihon/shoot.js <出す所> [390x844,320x568,844x390] [--only 1,2,2t,3,4a,4b,4,42,5,6(4a・4b は伸びる途中)] [--all ②の30個を全部見せる長い絵]
// 本体のビートクエストの題の画面まで開き、その上に見本(jukuren.jsx)を重ねる。保存と通信は撮るブラウザの中だけ
'use strict';
const path = require('path'), http = require('http'), fs = require('fs'), R = path.resolve(__dirname, '../../../..');
const { passTitle } = require(R + '/tools/boot/pass-boot'), { chromium } = require('playwright'), babel = require(R + '/tools/node_modules/@babel/core');
const args = process.argv.slice(2), OUT = path.resolve(args[0]), SIZES = (args[1] && !args[1].startsWith('--') ? args[1] : '390x844').split(',').map((s) => s.split('x').map(Number)), ALL = args.includes('--all'), ONLY = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : ['2'];
const MORE = require('./kinds-20.js');
const NAME = { 1: '1-status', 2: '2-katana', '2t': '2-katana-shiren-mae', '2g': '2-tekkou', '2b': '2-suzu', '2y': '2-yumi', 3: '3-waza-set', 4: '4-kekka', '4a': '4-kekka-a', '4b': '4-kekka-b', 42: '4-agatta', 5: '5-shiren', 6: '6-ichiran' }, OPT = { '2t': { lv: 33, done: 0, into: 1858 }, '4a': { t: 0 }, '4b': { t: 'full' }, 4: { t: 1 }, '2g': { kind: 'gauntlet', sp: 'Mocchi' }, '2b': { kind: 'bell', sp: 'Mocchi' }, '2y': { kind: 'bow', sp: 'Snegurochka' } };
for (const [k, x] of Object.entries(MORE)) { NAME['2' + k] = '2-' + k; OPT['2' + k] = { kind: k, sp: x.sp }; } // 残り20種類: --only 2spear,2axe …
const g5 = fs.readFileSync(R + '/tools/mode/beat-quest-gear5-shots.js', 'utf8'), fn = (n) => { const a = g5.indexOf(`const ${n} = `) + `const ${n} = `.length; return eval('(' + g5.slice(a, g5.indexOf('\n};', a) + 2) + ')'); };
const INIT = fn('INIT'), SEED = fn('SEED'), ARMS = fn('SEED_ARMS');
const JSX = babel.transformSync(fs.readFileSync(__dirname + '/jukuren.jsx', 'utf8'), { presets: [[require(R + '/tools/node_modules/@babel/preset-react'), { runtime: 'classic' }]], babelrc: false, configFile: false, sourceType: 'script' }).code;
const T = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml' };
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, s) => { const f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
  await new Promise((o) => srv.listen(0, o)); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [w, h] of SIZES) {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), p = await c.newPage();
    p.on('pageerror', (e) => console.log('ERR', String(e).slice(0, 300))); await p.route(/supabase\.co/, (r) => r.abort());
    await p.addInitScript(() => { window.__mhBeatQuestFull = true; window.__mhBeatQuestAll31 = true; }); await p.addInitScript(INIT); await p.addInitScript(SEED); await p.addInitScript(ARMS, 'full');
    const over = async () => { for (let i = 0; i < 20; i++) { const ok = await p.evaluate(() => { const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-beat-quest-gear],[data-rhythm-mode-select]'); const x = [...document.querySelectorAll('button')].find((v) => !mine(v) && v.offsetParent !== null && /^(確認|受け取る|閉じる|OK|あとで|わかった|次へ|はい)/.test(v.innerText.trim())); if (x) x.click(); return !!x; }); if (!ok) break; await p.waitForTimeout(350); } };
    const click = async (s) => { await p.waitForSelector(s, { timeout: 20000, state: 'attached' }); await p.evaluate((v) => document.querySelector(v).click(), s); await p.waitForTimeout(350); };
    try {
      await p.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await p.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await passTitle(p, { timeout: 30000 });
      await p.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 }); await over();
      await click('[data-home-fac="rhythm"]'); await p.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await over(); await click('[data-rhythm-mode-hub]'); await p.waitForTimeout(3000); // ビートクエストの題の画面まで。見本はその上に重ねる
      console.log('globals', await p.evaluate(() => [typeof BeatQuestKitGo, typeof React, typeof ReactDOM, typeof BEAT_QUEST_STORE].join(' ')));
      await p.addScriptTag({ content: fs.readFileSync(__dirname + '/kinds-20.js', 'utf8') }); await p.addScriptTag({ content: fs.readFileSync(__dirname + '/kinds.js', 'utf8') }); await p.addScriptTag({ content: JSX });
      if (ALL) { await p.evaluate(() => { window.__jkTop = 1; }); }
      for (const id of ONLY) {
        await p.evaluate(([id, opt]) => { document.getElementById('jk-host')?.remove(); window.__jkMount(parseInt(id, 10), opt); }, [id, OPT[id] || {}]); await p.waitForTimeout(2200);
        const bad = await p.evaluate(() => [...document.querySelectorAll('#jk-host *, .mh-msheet *')].filter((e) => !e.closest('style,svg') && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).flatMap((e) => { const f = parseFloat(getComputedStyle(e).fontSize), r = e.getBoundingClientRect(), o = []; if (!r.width) return o; if (f < 11) o.push(`小さい字 ${f} ${e.textContent.slice(0, 12)}`); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') o.push(`はみ出し ${e.textContent.slice(0, 16)}`); if (r.right > innerWidth + 1 || r.left < -1) o.push(`外 ${e.textContent.slice(0, 16)}`); return o; }));
        const heads = await p.evaluate(() => [...document.querySelectorAll('#jk-host .say')].flatMap((e) => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), out = []; let y = null; while (w.nextNode()) { const n = w.currentNode; for (let i = 0; i < n.length; i++) { if (!n.data[i].trim() || n.data[i] === '\u200B') continue; const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); if (!b.width) continue; if (y !== null && b.top > y + 6 && /[をがのにではもと、。・：）」%→ーっゃゅょ]/.test(n.data[i]) && !/^もう/.test(n.data.slice(i))) out.push(e.textContent.slice(0, 14) + '…/' + n.data.slice(i, i + 6)); if (y === null || b.top > y + 6) y = b.top; } } return out; })); if (heads.length) console.log('行の頭がおかしい', JSON.stringify(heads));
        const pics = await p.evaluate(() => [...document.querySelectorAll('#jk-host img')].filter((x) => x.complete && !x.naturalWidth).map((x) => x.src.split('/').pop()));
        console.log(`${NAME[id]} ${w}x${h}`, bad.length ? JSON.stringify([...new Set(bad)].slice(0, 12)) : '字の崩れなし', pics.length ? '絵が無い ' + pics : '');
        if (ALL) { const n = await p.evaluate(() => { const r = document.querySelector('.jk .road'); return r.scrollHeight + r.offsetTop; }); await p.setViewportSize({ width: w, height: n }); await p.waitForTimeout(700); }
        await p.screenshot({ path: `${OUT}/${NAME[id]}-${w}x${h}${ALL ? '-all' : ''}.png` }); if (ALL) await p.setViewportSize({ width: w, height: h });
      }
    } catch (e) { await p.screenshot({ path: `${OUT}/FAIL-${w}.png` }).catch(() => {}); console.log('FAIL', String(e).slice(0, 400)); }
    await c.close();
  }
  await b.close(); srv.close();
})();
