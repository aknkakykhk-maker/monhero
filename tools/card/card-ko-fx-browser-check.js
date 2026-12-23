// MFバトルカードの対戦で「大技で倒れる」場面の重なりを確かめる(新しい見た目。2026-12-22 総点検「カードの演出」)。
//
//   node tools/card/card-ko-fx-browser-check.js                        縦・小さい縦・横で確かめる
//   node tools/card/card-ko-fx-browser-check.js --shoot <フォルダ>     0.1秒ごとのコマを1枚に並べた写真も書き出す(<大きさ>.png)。--sizes tate,s320,yoko,s568
//
// 見るもの(盤だけを画面いっぱいに出し、技 → 守らない の2手を流す。保存・通信には触れない)
//   ① 技が当たるまで、受けた子は倒れた姿・0 にならない(当たる前に灰色の0になっていた)
//   ② 技の帯(大技のカットイン)が出ている間、後ろに説明の箱・台詞の字が見えていない
//   ③ 「◯◯ ダウン！」は、技の帯が消えてから出る。出ている間、字の上に「6 → 0」の札や説明の字が重ならない
//   ④ 倒れた後は、0・KO の姿になる
//   ⑤ 技の帯が、技の当たる所(受けた子の絵の真ん中)を隠さない
const http = require('http'); const path = require('path'); const fs = require('fs'); const os = require('os'); const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'); const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i < 0 ? d : argv[i + 1]; };
const SIZES = { tate: [390, 844], s320: [320, 568], yoko: [844, 390], s568: [568, 320] }; const SHOOT = opt('--shoot', '');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
let failed = 0; const check = (n, ok, why = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${ok || !why ? '' : ` … ${why}`}`); if (!ok) failed += 1; };
(async () => {
  let playwright; try { playwright = require('playwright'); } catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
  const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => server.listen(0, r)); const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    await Promise.all(opt('--sizes', 'tate,s320,yoko,s568').split(',').map(async (size) => {
      const [width, height] = SIZES[size]; const page = await (await browser.newContext({ viewport: { width, height } })).newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
      await page.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await page.addInitScript(() => localStorage.setItem('mh_home_refresh_preview_proto', '1'));
      await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => typeof CardBattleBoard === 'function' && typeof cardMotionDemo === 'function' && typeof CARD_BATTLE_DATA === 'object' && document.body.innerText.includes('TAP TO START'), null, { timeout: 90000 });
      await page.evaluate(async () => {
        const db = CARD_BATTLE_DATA, demo = cardMotionDemo(db); let st = demo.st; const W = window.__ko = { handler: null };
        const { p, m } = demo.steps[0].target; W.id = `${p}-${m}`; st = JSON.parse(JSON.stringify(st)); st.players[p].mons[m].life = 6; // 6 の「かみつき」で、ちょうど倒れる
        [...document.body.children].forEach((e) => { if (!/^(SCRIPT|STYLE)$/.test(e.tagName)) e.style.display = 'none'; });
        const host = document.createElement('div'); host.id = '__bd'; host.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;background:#120d2a'; document.body.appendChild(host);
        const game = { key: 'ko', st, settings: { cutin: 'ON' }, watch: { top: { name: 'エー' }, bottom: { name: 'ビー' }, attach: (h) => { W.handler = h; return () => {}; } } };
        ReactDOM.createRoot(host).render(React.createElement(CardBattleBoard, { db, game, onFinish: () => {} }));
        for (let i = 0; i < 40 && !W.handler; i++) await new Promise((r) => setTimeout(r, 100));
        await new Promise((r) => setTimeout(r, 1200));
        st = cardApplyAction(db, st, cardMotionDemoAction(db, st, demo.steps[0])); W.handler.onState(st, false); await new Promise((r) => setTimeout(r, 1500));
        W.next = cardApplyAction(db, st, { type: 'pass' });
      });
      const frames = []; let cdp = null;
      if (SHOOT) { cdp = await page.context().newCDPSession(page); cdp.on('Page.screencastFrame', (f) => { frames.push([f.metadata.timestamp, f.data]); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); }); await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90 }); }
      const r = await page.evaluate(async () => {
        const W = window.__ko, host = document.getElementById('__bd'), rows = []; const seen = (e) => { for (let x = e; x && x !== host; x = x.parentElement) { const c = getComputedStyle(x); if (c.visibility === 'hidden' || c.display === 'none' || Number(c.opacity) < 0.05) return false; } const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
        const cross = (a, b) => { const x = a.getBoundingClientRect(), y = b.getBoundingClientRect(); return Math.min(x.right, y.right) - Math.max(x.left, y.left) > 2 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 2; };
        const T0 = Date.now(), t0 = performance.now(); W.handler.onState(W.next, false);
        while (performance.now() - t0 < 2900) { await new Promise((q) => requestAnimationFrame(q)); const art = host.querySelector(`[data-card-art="${W.id}"]`), slot = art && art.closest('[data-card-mon]') || (art && art.parentElement); const cut = host.querySelector('[data-card-cutin]'), band = host.querySelector('[data-card-down-band] button'); const words = [...host.querySelectorAll('[data-card-log],[data-card-bubble],[data-card-turn-summary-chip]')].filter(seen);
          const bandText = band ? [...band.querySelectorAll('span')] : [];
          rows.push({ t: Math.round(performance.now() - t0), ko: !!(art && art.querySelector('[data-card-pose="ko"]')), num: !!host.querySelector('[data-card-dmg-num]'), cut: !!cut, hide: !!(cut && art && (() => { const c = cut.getBoundingClientRect(), a = art.getBoundingClientRect(), x = a.left + a.width / 2, y = a.top + a.height / 2; return x > c.left && x < c.right && y > c.top && y < c.bottom; })()), band: !!band, behind: cut ? words.filter((e) => cross(e, cut)).map((e) => [...e.attributes].find((a) => a.name.startsWith('data-card')).name) : [], over: bandText.length ? [...words, ...[...host.querySelectorAll('[data-card-hit-result],[data-card-dmg-num],[data-card-status]')].filter(seen)].filter((e) => bandText.some((b) => cross(b, e))).map((e) => e.textContent.slice(0, 20)) : [] }); }
        return { rows, T0: T0 / 1000 };
      });
      if (SHOOT) {
        await cdp.send('Page.stopScreencast'); fs.mkdirSync(path.resolve(SHOOT), { recursive: true }); const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ko-'));
        const at = Array.from({ length: 24 }, (_, i) => i * 0.1 + 0.05); at.forEach((t, i) => { const f = frames.filter(([x]) => x <= r.T0 + t).pop() || frames[0]; fs.writeFileSync(path.join(dir, `${String(i).padStart(2, '0')}.jpg`), Buffer.from(f[1], 'base64')); });
        execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', path.join(dir, '%02d.jpg'), '-vf', `scale=${width > height ? 420 : 240}:-2,tile=${width > height ? '4x6' : '8x3'}:padding=4`, '-frames:v', '1', path.join(path.resolve(SHOOT), `${size}.png`)]); fs.rmSync(dir, { recursive: true, force: true });
      }
      const row = r.rows, first = (f) => (row.find(f) || {}).t; const ko = first((x) => x.ko), num = first((x) => x.num), cutEnd = Math.max(0, ...row.filter((x) => x.cut).map((x) => x.t)), band = first((x) => x.band);
      console.log(`   ${size}: 当たる時刻(数字) ${num}ms・倒れた姿 ${ko}ms・技の帯 〜${cutEnd}ms・ダウンの帯 ${band}〜${Math.max(0, ...row.filter((x) => x.band).map((x) => x.t))}ms`);
      check(`${size} ① 当たる前に、倒れた姿にならない`, num > 100 && ko >= num - 40, `倒れた姿 ${ko}ms / 当たる ${num}ms`);
      const behind = row.filter((x) => x.behind.length); check(`${size} ② 技の帯の後ろに、説明や台詞の字が見えていない`, cutEnd > 0 && !behind.length, cutEnd ? `${behind.length}コマ ${[...new Set(behind.flatMap((x) => x.behind))].join('・')}` : '技の帯が出ない');
      const over = row.filter((x) => x.over.length); check(`${size} ③ ダウンの帯は技の帯の後に出て、字に何も重ならない`, Number.isFinite(band) && band >= cutEnd && !over.length, `帯 ${band}ms / 技の帯の終わり ${cutEnd}ms / 重なり ${over.length}コマ ${[...new Set(over.flatMap((x) => x.over))].join('・')}`);
      check(`${size} ⑤ 技の帯が、技の当たる所を隠さない`, !row.some((x) => x.hide), `${row.filter((x) => x.hide).length}コマ`);
      check(`${size} ④ 最後は倒れた姿・実行時のエラーなし`, row[row.length - 1].ko && !errors.length, errors.slice(0, 2).join(' / ')); await page.context().close();
    }));
  } catch (e) { check('検査が最後まで回る', false, String((e && e.stack) || e).slice(0, 500)); } finally { await browser.close(); server.close(); }
  if (failed) { console.log(`NG: ${failed} 件`); process.exit(1); } console.log('OK: 大技で倒れる場面の重なり');
})();
