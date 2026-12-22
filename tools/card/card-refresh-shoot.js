// 全画面の一新 G組(MFバトルカード)の前後の写真。画面の大きさごとに別のブラウザの窓で、同時に撮る。
//
//   node tools/card/card-refresh-shoot.js <出力フォルダ> [--off(今の本番の見た目)] [--only top,decks,edit] [--sizes tate,s320,yoko] [--css <足すCSS>] [--x2] [--still(動きと乱数を止める。前の版と画素で比べる時)]
//   node tools/card/card-refresh-shoot.js <出力フォルダ> --press --sizes tate,yoko,rot   指で押して、送れる・押せる・戻れるを確かめる
//   node tools/card/card-refresh-shoot.js <出力フォルダ> --weight                        本番と交互に重さを測る
//
// 保存データは助手の実際の組み方(cardAssistantDeckPreview)で作った4つのデッキ。まっさらなブラウザの中だけに入れる。
// 印が入のときは、押す所が画面から出ていないか・44px あるか・10px より小さい字が無いかも書き出す。
const http = require('http'); const path = require('path'); const fs = require('fs'); const vm = require('vm');
const root = path.resolve(__dirname, '..', '..'); const GAME = path.join(root, 'monster-hero');
const quiet = require(path.join(root, 'tools/boot/quiet-boot-seed'));
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i < 0 ? d : argv[i + 1]; };
const OUT = path.resolve(argv[0] || '.'); const OFF = argv.includes('--off'); const DPR = argv.includes('--x2') ? 2 : 1;
const ONLY = opt('--only', 'top,decks,edit').split(',');
const SIZES = { tate: [390, 844], s320: [320, 568], yoko: [844, 390], s568: [568, 320], rot: [390, 844] }; // rot = 端末は縦のまま、縦横ボタンで回した横
const CSS = opt('--css', '') ? fs.readFileSync(opt('--css', ''), 'utf8') : '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

const box = vm.createContext({ console, Date, Math });
vm.runInContext(['data/card-battle-cards.js', 'src/parts/82-card-battle-core.jsx'].map((f) => fs.readFileSync(path.join(GAME, f), 'utf8')).join('\n')
  + ';globalThis.__p=cardAssistantDeckPreview;globalThis.__db=CARD_BATTLE_DATA;', box);
const col = {};
Object.keys(box.__db.cards).forEach((no) => { col[no] = 3; }); Object.keys(box.__db.monsters).forEach((no) => { col[no] = 1; });
const deckOf = (who, id, name) => { const p = box.__p(who, 'normal', 'master') || box.__p(who); return { id, name, monsters: [...p.monsters], cards: [...p.cards] }; };
const decks = [deckOf('mua', 'd1', 'はじまりのデッキ'), deckOf('kiki', 'd2', 'かしこさで押すデッキ'), deckOf('erubin', 'd3', 'まもり'), deckOf('sorashido', 'd4', '大会用のデッキその2')];
decks[2].cards = decks[2].cards.slice(0, 41);
const seed = `(()=>{const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
if(sessionStorage.getItem('__s'))return;sessionStorage.setItem('__s','1');
put('mh_breeder_name','テスト');put('mh_breeder_icon','Mocchi');put('mh_onboarded',true);put('mh_tutorial_seen_v1',true);put('mh_battle_tutorial_seen_v1',true);put('mh_battle_tutorial_guide_shown_v1',true);put('mh_rhythm_tutorial_seen_v1',true);
put('mh_inherited_unique_level_compensation_v1',true);put('mh_inherited_unique_level_compensation_pending_v1',false);put('mh_monster_roster',['Suezo','Golem','Tiger','Ham','Pixie','Monol','Oboro','Mocchi']);
put('mh_card_starter_v1',{kit:'powerful',at:1});put('mh_card_tutorial_v1',true);put('mh_card_first_glow_v1',true);put('mh_card_collection_v1',${JSON.stringify(col)});put('mh_card_decks_v1',${JSON.stringify({ active: 'd1', decks })});
${OFF ? '' : "localStorage.setItem('mh_home_refresh_preview_proto','1');"}})()`;

// 本番の見た目と新しい見た目を交互に5回ずつ開き直し、同じ操作の重さを中央値で比べる(--weight)
const weight = async (browser, server) => {
  const run = async (off) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true }); const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
    await page.addInitScript(off ? seed.replace("localStorage.setItem('mh_home_refresh_preview_proto','1');", '') : seed); await page.addInitScript(quiet.quietBootSeed ? quiet.quietBootSeed() : quiet.eventStorySeed()); await page.addInitScript(quiet.updateNoticeSeed());
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
    await openTop(page); await cdp.send('Performance.enable'); await cdp.send('LayerTree.enable'); let layers = []; cdp.on('LayerTree.layerTreeDidChange', (e) => { if (e.layers) layers = e.layers; });
    const out = {};
    const take = async (name, act) => {
      const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
      const a = await m(); if (act) await page.evaluate(act); await page.waitForTimeout(1500); const b = await m();
      await cdp.send('HeapProfiler.collectGarbage'); const c = await m();
      const img = await page.evaluate(() => { const seen = new Map(); document.querySelectorAll('[data-card-top] img,[data-card-top] canvas,[data-card-deck-list] img,[data-card-deck-edit] img').forEach((i) => { const r = i.getBoundingClientRect(); if (r.width && r.bottom > 0 && r.top < innerHeight) seen.set(i.src || i, (i.naturalWidth || i.width) * (i.naturalHeight || i.height) * 4); });
        return [...seen.values()].reduce((x, y) => x + y, 0) / 1048576; });
      out[name] = { 'CPU ms': (b.TaskDuration - a.TaskDuration) * 1000, 'JS MB': c.JSHeapUsedSize / 1048576, '絵 MB': img, '層': layers.length };
    };
    await take('top'); await take('decks', () => document.querySelector('[data-card-decks]').click()); await take('edit', () => document.querySelector('[data-card-deck-open="d1"]').click());
    await ctx.close(); return out;
  };
  const all = { off: [], on: [] };
  for (let i = 0; i < 5; i++) for (const k of (i % 2 ? ['on', 'off'] : ['off', 'on'])) all[k].push(await run(k === 'off'));
  const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
  for (const v of ['top', 'decks', 'edit']) for (const m of ['CPU ms', 'JS MB', '絵 MB', '層']) { const [p, n] = ['off', 'on'].map((k) => med(all[k].map((r) => r[v][m]))); console.log(`${v} ${m}: 本番 ${p.toFixed(1)} → 新しい ${n.toFixed(1)}${n > p * 1.03 ? '  ★重い' : ''}`); }
};
const openTop = async (page) => {
  await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), null, { timeout: 60000 });
  for (let i = 0; i < 80; i++) {
    const s = await page.evaluate(() => {
      if (document.querySelector('[data-card-top="top"]')) return 'done';
      const pd = (b) => b && b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      pd([...document.querySelectorAll('button')].find((b) => b.textContent.includes('TAP TO START'))); pd(document.querySelector('button[aria-label="トップ画面へ進む"]'));
      const c = [...document.querySelectorAll('button')].find((x) => /^(確認|受け取る|閉じる|OK|スキップ)$/.test((x.innerText || '').trim())); if (c) { c.click(); return ''; }
      const h = document.querySelector('[data-home-card-battle]'); if (h && !document.querySelector('[role="dialog"]')) h.click(); return '';
    });
    if (s === 'done') return; await page.waitForTimeout(500);
  }
  throw new Error('カードのトップまで進めませんでした');
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = http.createServer((req, res) => {
    const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const one = async (size) => {
    const [width, height] = SIZES[size]; const errs = [];
    const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: DPR, hasTouch: true })).newPage();
    page.on('pageerror', (e) => errs.push(e.message));
    if (argv.includes('--still')) await page.addInitScript(() => { Math.random = () => 0.42; document.addEventListener('DOMContentLoaded', () => { const t = document.createElement('style'); t.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}'; document.head.appendChild(t); }); });
    await page.addInitScript(seed); await page.addInitScript(quiet.quietBootSeed ? quiet.quietBootSeed() : quiet.eventStorySeed()); await page.addInitScript(quiet.updateNoticeSeed());
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
    const fire = (fn) => page.evaluate(fn);
    await openTop(page);
    if (size === 'rot') { await page.evaluate(() => { applyForcedRotation(true); }); await page.waitForTimeout(500); }
    if (CSS) await page.addStyleTag({ content: CSS });
    const shot = async (name) => {
      await page.waitForTimeout(1500);
      await page.evaluate(() => Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 4000); }))));
      await page.screenshot({ path: path.join(OUT, `${name}-${size}.png`) });
      if (OFF || size === 'rot') return;
      const bad = await fire(() => { const out = [];
        const root = document.querySelector('[data-card-top],[data-card-deck-list],[data-card-deck-edit]'); if (!root) return ['画面なし'];
        root.querySelectorAll('button,input').forEach((b) => { const r = b.getBoundingClientRect(); if (!r.width) return; const n = (b.innerText || b.getAttribute('aria-label') || '').replace(/\s+/g, '').slice(0, 12);
          if (r.left < -1 || r.right > innerWidth + 1) out.push(`横に出る:${n}`); if (r.height < 43.5 || r.width < 43.5) out.push(`小さい:${n} ${Math.round(r.width)}×${Math.round(r.height)}`);
          if (b.scrollWidth > b.clientWidth + 1) out.push(`字が切れる:${n}`); });
        root.querySelectorAll('*').forEach((e) => { if ([...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && e.getClientRects().length && parseFloat(getComputedStyle(e).fontSize) < 10) out.push(`10px未満:${e.textContent.trim().slice(0, 10)}`); });
        return [...new Set(out)].slice(0, 12); });
      console.log(`${name}-${size}: ${bad.length ? bad.join(' / ') : 'よし'}`);
    };
    if (argv.includes('--press')) { // 本物の指で押して、送れる・押せる・戻れるを確かめる
      const ok = (n, v) => { console.log(`${v ? 'OK' : 'NG'}: ${size} ${n}`); if (!v) process.exitCode = 1; };
      const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('mh_card_decks_v1')));
      const tap = async (sel) => { await page.locator(sel).first().scrollIntoViewIfNeeded(); await page.locator(sel).first().tap({ timeout: 5000 }); await page.waitForTimeout(350); };
      const back = async (sel) => { await page.locator(`${sel} .mh-screen-head button`).first().tap({ timeout: 5000 }); await page.waitForTimeout(400); };
      const seen = (sel) => page.locator(sel).count().then((n) => n > 0);
      for (const a of ['decks', 'market-open', 'dex-open', 'ranking-open', 'record-open', 'rules-open', 'options-open']) await page.locator(`[data-card-top="top"] [data-card-${a}]`).tap({ trial: true, timeout: 5000 });
      await page.locator('[data-card-top="top"] [data-card-top-cards] button').first().tap({ trial: true, timeout: 5000 }); ok('トップの8つのボタンが押せる', true);
      const before = await saved();
      await tap('[data-card-active-deck]'); ok('卓のデッキを押すとデッキの棚', await seen('[data-card-deck-list]'));
      await tap('[data-card-deck-row="d2"]'); ok('棚のデッキを押すと上に出る(保存は変えない)', await seen('[data-card-deck-stage="d2"]') && JSON.stringify(await saved()) === JSON.stringify(before));
      await tap('[data-card-deck-use="d2"]'); ok('「使う」で替わる', (await saved()).active === 'd2');
      await tap('[data-card-deck-row="d3"]'); ok('50枚でないデッキの「使う」は押せない', await page.locator('[data-card-deck-use="d3"]').isDisabled());
      await tap('[data-card-deck-row="d4"]'); await tap('[data-card-deck-copy="d4"]'); ok('コピーで1つ増える', (await saved()).decks.length === 5);
      await tap('[data-card-deck-del="d4"]'); await page.getByRole('button', { name: '消す', exact: true }).last().tap(); await page.waitForTimeout(500);
      const s4 = await saved(); ok('確かめてから消す', s4.decks.length === 4 && !s4.decks.some((d) => d.id === 'd4') && await seen('[data-card-deck-stage="d2"]'));
      await tap('[data-card-deck-open="d2"]'); ok('「組む」で編集', await seen('[data-card-deck-edit]'));
      const no = await page.evaluate(() => [...document.querySelectorAll('[data-card-deck-minus]')].find((b) => !b.disabled).dataset.cardDeckMinus);
      const n = () => page.locator(`[data-card-deck-in="${no}"]`).innerText().then((t) => parseInt(t, 10));
      const n0 = await n(); await tap(`[data-card-deck-minus="${no}"]`); const n1 = await n(); await tap(`[data-card-deck-plus="${no}"]`); ok('外す・入れる', n1 === n0 - 1 && await n() === n0);
      await tap(`[data-card-deck-minus="${no}"]`); await tap('[data-card-deck-filter="spe"]'); await tap('[data-card-deck-filter="deck"]'); await tap('[data-card-deck-bar]'); ok('名前と3体を開く', await page.locator('[data-card-deck-name]').isVisible());
      await tap('[data-card-deck-save]'); ok('保存して棚へ戻る', await seen('[data-card-deck-list]') && (await saved()).decks.find((d) => d.id === 'd2').cards.length === 49);
      const sc = await page.evaluate(() => { const e = document.querySelector('[data-card-deck-list]>.mh-scroll'); e.scrollTop = 9999; return e.scrollHeight <= e.clientHeight + 1 || e.scrollTop > 0; }); ok('棚を送れる', sc);
      await back('[data-card-deck-list]'); ok('トップへ戻る', await seen('[data-card-top="top"]'));
      if (errs.length) ok(`エラーなし ${errs[0]}`, false);
      return;
    }
    if (ONLY.includes('top')) await shot('top');
    if (ONLY.includes('decks') || ONLY.includes('edit')) { await page.evaluate(() => document.querySelector('[data-card-decks]').click()); await page.waitForSelector('[data-card-deck-list]'); }
    if (ONLY.includes('decks')) await shot('decks');
    if (ONLY.includes('pick')) { await page.evaluate(() => document.querySelector('[data-card-deck-row="d2"]').click()); await shot('pick'); }
    if (ONLY.includes('edit')) { await page.evaluate(() => { const b = document.querySelector('[data-card-deck-row="d1"]'); if (b && b.tagName === 'BUTTON') b.click(); }); await page.waitForTimeout(200); await page.evaluate(() => document.querySelector('[data-card-deck-open="d1"]').click()); await page.waitForSelector('[data-card-deck-edit]'); await shot('edit'); }
    if (errs.length) console.log(`${size} エラー: ${[...new Set(errs)].slice(0, 3).join(' / ')}`);
  };
  if (argv.includes('--weight')) { await weight(browser, server, ONLY); await browser.close(); server.close(); return; }
  const r = await Promise.allSettled(opt('--sizes', 'tate,s320,yoko').split(',').map(one));
  r.forEach((x) => { if (x.status === 'rejected') { console.log('NG:', x.reason.message.slice(0, 300)); process.exitCode = 1; } });
  await browser.close(); server.close();
})();
