// マスモンボックスの詳細(育てた子の詳細の窓)を幅 390 縦・320 縦・横画面で開き、止め絵を撮って並びの崩れを数える
//   node tools/success/monsuc-detail-shot.js                 … 上端の切れ・技の表の切れを確かめる
//   SHOT_DIR=<出力先> node tools/success/monsuc-detail-shot.js … 止め絵も撮る(<幅>x<高さ>.png)
// 2026-12-03 社長「詳細画面めちゃくちゃみづらくなってる」(上のボタンとタブが上端で切れる・技の表が3段目から見えない)
// 2026-12-04 社長「技、アシスト、育成情報を固定にしてもう少し上に上げれない？」: 幅390は iPhone の Safari で見える高さ(664)でも技5段が全部見える・下の段を送っても 技/アシスト/育成情報 のタブが止まっている
//   SHOT_SIZES='[[390,664]]' で撮る大きさを選べる
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
let chromium;
try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
const { quietBootSeed, updateNoticeSeed } = require(path.resolve(__dirname, '..', 'boot', 'quiet-boot-seed'));
const PORT = Number(process.env.SHOT_PORT) || 8979;
const SHOT_DIR = process.env.SHOT_DIR || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
const SIZES = process.env.SHOT_SIZES ? JSON.parse(process.env.SHOT_SIZES) : [[390, 844], [390, 664], [320, 640], [844, 390]];
(async () => {
  const server = await new Promise((r) => { const s = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  try {
    for (const [W, H] of SIZES) {
      const page = await browser.newPage({ viewport: { width: W, height: H } });
      page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
      await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed());
      await page.addInitScript(() => { try {
        localStorage.setItem('mh_unlocked_monsters', JSON.stringify(['Mocchi', 'Snegurochka']));
        localStorage.setItem('mh_monsuc_beta_v1', JSON.stringify({ v: 1, seen: { open: 1, firstend: 1, prep: 1, turn: 1, train: 1, result: 1, rest: 1, shugyo: 1, cup: 1, match: 1, rematch: 1, event: 1, awake: 1, retire: 1 } }));
        localStorage.setItem('mh_monsuc_box_v1', JSON.stringify({ v: 1, cap: 100, memory: [], mons: [{ id: 'shot1', species: 'Snegurochka', nick: 'ユキミ', lv: 12, gen: 1, rank: 'A', power: 4210, gt: 2,
          st: { life: 812, pow: 455, wise: 903, hit: 690, eva: 720, tough: 540 }, techs: [], mast: [], loy: 80, pop: 40, endAt: Date.now(), coach: 'mua', scn: 'hero' },
          { id: 'shot0', species: 'Mocchi', nick: 'モチ', lv: 8, gen: 1, rank: 'B', power: 2100, gt: 1, st: { life: 500, pow: 400, wise: 300, hit: 350, eva: 320, tough: 380 }, techs: [], mast: [], loy: 50, pop: 20, endAt: Date.now() }] }));
      } catch (e) {} });
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
      await page.waitForFunction(() => typeof MonheroSuccessScreen === 'function', undefined, { timeout: 90000 });
      await page.evaluate(() => { const el = Object.assign(document.createElement('div'), { id: 'msx-shot' }); document.body.appendChild(el); window.__msxRoot = ReactDOM.createRoot(el); window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4, startView: 'box' })); });
      const click = async (sel) => { try { await page.waitForSelector(sel, { timeout: 30000 }); } catch (e) { return false; } await page.click(sel); await page.waitForTimeout(400); return true; };
      const ok = (await click('[data-msx-mm-open-list]')) && (await click('[data-msx-r3-boxmon="shot1"]'));
      check(`${W}x${H}: 詳細が開く`, ok && !!(await page.$('[data-msx-detail]')));
      await page.waitForTimeout(600);
      if (SHOT_DIR) { fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, `${W}x${H}.png`) }); }
      const m = await page.evaluate(() => {
        const r = (s) => { const el = document.querySelector(s); if (!el) return null; const b = el.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height) }; };
        const sc = document.querySelector('.msx-md-scroll'); const scr = sc ? sc.getBoundingClientRect() : null;
        const cells = [...document.querySelectorAll('.msx-md-tg .tc, .msx-md-tg .no')];
        const vis = scr ? cells.filter((c) => { const b = c.getBoundingClientRect(); return b.top >= scr.top - 1 && b.bottom <= scr.bottom + 1; }).length : 0;
        return { sheet: r('.msx-md'), title: r('[data-msx-md-title]'), fav: r('[data-msx-mm-fav]'), tabs: r('.msx-md-panel .msx-md-tabs'), scroll: scr ? { t: Math.round(scr.top), b: Math.round(scr.bottom) } : null, cells: cells.length, vis, close: r('[data-msx-detail-close]'), vh: innerHeight };
      });
      check(`${W}x${H}: 題・お気に入り・基礎のタブが上端で切れない`, !!(m.title && m.fav && m.tabs && m.scroll) && m.title.t >= 0 && m.fav.t >= m.scroll.t - 1 && m.tabs.t >= m.scroll.t - 1, JSON.stringify({ title: m.title, fav: m.fav, tabs: m.tabs, scroll: m.scroll }));
      check(`${W}x${H}: 閉じるが画面の中`, !!m.close && m.close.b <= m.vh + 1, JSON.stringify(m.close));
      console.log(`   技の升 ${m.vis}/${m.cells} が送らずに見える`);
      if (W === 390 && H >= 600) check(`${W}x${H}: 技の表が送らずに全部見える`, m.cells > 0 && m.vis === m.cells, `${m.vis}/${m.cells}`);
      const fix = await page.evaluate(async () => {
        const lo = document.querySelector('[data-msx-md-low]'); const tb = document.querySelector('[data-msx-detail-btabs]>.msx-md-tabs');
        if (!lo || !tb) return null;
        const t0 = Math.round(tb.getBoundingClientRect().top);
        const canScroll = getComputedStyle(lo).overflowY !== 'visible' && lo.scrollHeight > lo.clientHeight + 1;
        const sp = Object.assign(document.createElement('div'), { style: 'height:600px' }); lo.appendChild(sp); lo.scrollTop = 300; await new Promise((r) => setTimeout(r, 80));
        const out = { t0, t1: Math.round(tb.getBoundingClientRect().top), lowTop: Math.round(lo.getBoundingClientRect().top), scrolled: lo.scrollTop, canScroll };
        lo.scrollTop = 0; sp.remove(); return out;
      });
      if (H >= 600) check(`${W}x${H}: 下の段を送っても 技/アシスト/育成情報 のタブが止まっている`, !!fix && fix.scrolled > 0 && Math.abs(fix.t1 - fix.t0) <= 1 && fix.t1 >= fix.lowTop - 1, JSON.stringify(fix));
      // 育成情報のタブ: シナリオ・育てた助手が出る(2026-12-04)。助手の無い前の子は「—」
      if (await click('[data-msx-detail-btab="info"]')) {
        if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, `${W}x${H}-info.png`) });
        const kv = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-msx-detail-info] .msx-md-kv')].map((r) => [r.querySelector('b')?.textContent || '', r.querySelector('span')?.textContent || ''])));
        check(`${W}x${H}: 育成情報にシナリオと育てた助手が出る`, /ヒーローズファイナル/.test(kv['シナリオ'] || '') && kv['育てた助手'] === 'みゅあ', JSON.stringify({ s: kv['シナリオ'], a: kv['育てた助手'] }));
        const ov = await page.evaluate(() => { const b = document.querySelector('[data-msx-detail-info]'); if (!b) return null; const w = b.getBoundingClientRect(); return [...b.querySelectorAll('.msx-md-kv span')].some((x) => x.getBoundingClientRect().right > w.right + 1); });
        check(`${W}x${H}: 育成情報の字が枠からはみ出さない`, ov === false);
      } else check(`${W}x${H}: 育成情報のタブがある`, false);
      await page.close();
    }
    check('ページのエラーが出ない', errors.length === 0, errors.slice(0, 2).join(' / '));
  } finally { await browser.close(); server.close(); }
  if (failed) { console.log(`\n${failed}件のNGがあります`); process.exit(1); }
  console.log('\nすべてOK');
})();
