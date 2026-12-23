#!/usr/bin/env node
'use strict';
// 戦術カードの見た目を、今(印は切)と新しい枠(印は入)で撮る。組み立て済みのゲームを開き、同じカード・同じ並びで比べる。
//   node tools/card/tactic-art/shoot.js <出力フォルダ> [--art <仮のアイコンのフォルダ(split.py --write --out で作った物)>] [--sizes tate,s320,yoko,s568] [--only list,all,rows,detail,spot,family] [--x2] [--off(今の見た目も撮る)]
//   --card-w 80 … カード1枚の幅を決めて並べる(--only all と使う。パックなど、画面ごとに違う幅で字が切れないか見る)
//   --art を付けると、まだ届いていない絵の代わりにそのフォルダの絵を出す(ゲームのファイルは書き換えない)
//   枠の部品は src/parts/97-card-tactics-look.jsx を読み直して差し替えるので、色や大きさの調整は組み立て直さずに撮れる
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../../..');
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i < 0 ? d : argv[i + 1]; };
const OUT = path.resolve(argv[0] || '.'), ART = opt('--art', ''), DPR = argv.includes('--x3') ? 3 : argv.includes('--x2') ? 2 : 1;
const SIZES = { tate: [390, 844], s320: [320, 568], yoko: [844, 390], wide: [1240, 900], s568: [568, 320], rot: [390, 844], rot320: [320, 568] }; // rot = 端末は縦のまま、縦横ボタンで回した横
const sizes = opt('--sizes', 'tate,s320').split(','), only = opt('--only', 'list,rows,detail,spot,family').split(',');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const cache = {};
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  const m = ART && u.match(/images\/card-tactics\/((?:l\/)?[\w-]+\.webp)$/);
  const f = m ? path.join(ART, m[1]) : path.join(ROOT, u);
  if (!(m || f.startsWith(ROOT)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  if (f.endsWith('.js') && /game/.test(f)) { const s = cache[f] || (cache[f] = fresh(fs.readFileSync(f, 'utf8'))); r.end(!ART ? s : s.replace(/(CARD_TACTIC_ICON_READY\s*=\s*)false/, '$1true').replace(/(CARD_TACTIC_ICON_SHEET\s*=\s*)''/, "$1'images/card-tactics/icons.webp'").replace(/(CARD_TACTIC_ICON_BIG\s*=\s*)''/, "$1'images/card-tactics/l/'")); return; }
  fs.createReadStream(f).pipe(r);
});
// 見た目の部品だけは、組み立て直さずに今の src を読む(この部品の分だけ Babel を通して、組み立て済みの切れ端の同じ所へ入れる)
const LOOK_SRC = fs.readFileSync(opt('--look', path.join(ROOT, 'monster-hero/src/parts/97-card-tactics-look.jsx')), 'utf8'); // --look <前の版の部品>: 見た目が変わっていないかを同じ条件で比べる
const fresh = (s) => { const a = s.indexOf('const CARD_TACTIC_LOOK_CAT'), b = s.indexOf('const CARD_TACTIC_CAT_STYLE'); return a < 0 || b < a ? s : `${s.slice(0, a)}${require('@babel/core').transformSync(LOOK_SRC, { presets: [[require('@babel/preset-react'), { runtime: 'classic' }]], configFile: false, babelrc: false }).code}\n${s.slice(b)}`; };
// 種類4つ × N/R/SR
const PICK = ['ko', 'foeLife.40', 'foeBig', 'tAttack', 'tFocus', 'tReckless', 'bEff.回復する', 'bEff.倒れた子を戻す', 'ace', 'kind.ちから', 'guardFirst.はね返す守り', 'stance.何回でも攻める'];
const ROWS = [['foeBig', 'guardFirst.回避'], ['foeLife.30', 'cost.大技(4以上)'], ['myLife.50', 'bEff.回復する'], ['myGuts.5', 'stance.何回でも攻める'], ['breederUnused', 'bEff.カードを引く'], ['any', 'ace']];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise((r) => server.listen(0, r));
  const browser = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = []; let bad = 0; const took = {};
  const run = async (size, on) => {
    const [width, height] = SIZES[size];
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: DPR, serviceWorkers: 'block', hasTouch: true });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error' && argv.includes('--log')) console.log('画面の記録:', m.text().slice(0, 300)); });
    page.on('pageerror', (e) => errors.push(`${size} ${on ? '新' : '今'}: ${e}`));
    await page.route(/supabase\.co/, (x) => x.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript((v) => { localStorage.setItem('mh_breeder_name', '"検査"'); localStorage.setItem('mh_onboarded', 'true'); if (v) localStorage.setItem('mh_home_refresh_preview_proto', '1'); }, on);
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof CardTacticsScreen === 'function' && typeof ReactDOM !== 'undefined', null, { timeout: 90000 });
    await page.evaluate(({ css, on, cols, cw }) => {
      if (on) { const t = document.createElement('style'); t.id = 'mh-card-tactic-look'; t.textContent = CARD_TACTIC_LOOK_CSS + css; document.head.appendChild(t); }
      window.__cols = cols; window.__cw = cw; window.__show = (el, pad = true) => {
        document.getElementById('__t')?.remove(); if (window.__r) window.__r.unmount();
        const d = document.createElement('div'); d.id = '__t'; d.setAttribute('data-mh-screen', '');
        d.style.cssText = `position:fixed;inset:0;z-index:99999;overflow:auto;color:#fff;background:${on ? '#14271f' : '#0f172a'};padding:${pad ? 10 : 0}px`;
        (document.querySelector('[data-mh-view-rotation]') || document.body).appendChild(d); window.__r = ReactDOM.createRoot(d); window.__r.render(el);
      };
    }, { css: opt('--css', ''), on, cols: Number(opt('--cols', 0)), cw: Number(opt('--card-w', 0)) });
    if (size.startsWith('rot')) { for (let i = 0; i < 80 && !(await page.$('[data-mh-view-rotation]')); i++) { await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('TAP TO START')) || document.querySelector('button[aria-label="トップ画面へ進む"]'); if (b) { b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.click(); } }); await page.waitForTimeout(400); } await page.evaluate(() => applyForcedRotation(true)); await page.waitForSelector('[data-mh-view-rotation="true"]', { state: 'attached', timeout: 10000 }); }
    const shot = async (name) => {
      await page.evaluate(() => document.fonts.ready); if (name !== 'spot') await page.waitForTimeout(700); // 字と絵が出そろってから撮る(SR の場面は動いているので待たない)
      await page.evaluate(() => Promise.all([...document.querySelectorAll('#__t img')].filter((i) => i.getBoundingClientRect().top < innerHeight).map((i) => i.decode().catch(() => {}))));
      await page.screenshot({ path: path.join(OUT, `${name}-${size}-${on ? 'new' : 'now'}.png`) });
      const cut = await page.evaluate(() => [...document.querySelectorAll('#__t .tcc-body,#__t .tcc-top,#__t .tcr b')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.top < innerHeight && (e.classList.contains('tcc-body') ? e.scrollHeight - 1 > e.clientHeight && [...e.children].some((c) => c.getBoundingClientRect().bottom > r.bottom + 1) : e.scrollWidth > e.clientWidth + 1 || r.height > 58); }).map((e) => e.textContent.slice(0, 40)));
      // 言葉の途中の折れ: jaWrap が入れた切れ目(幅0の空白)のあいだの言葉が、2行にまたがっていないか
      const split = await page.evaluate(() => { const out = []; document.querySelectorAll('#__t .tcc-line,#__t .tcc-desc,#__t .tcr b,#__t .tcd-side b,#__t .tcd-side p').forEach((e) => { if (!e.getClientRects().length) return; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const re = /[^\u200b\s]+/g; let m; while ((m = re.exec(n.data))) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); if (new Set([...r.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top))).size > 1) out.push(m[0]); } } }); return out; });
      const over = await page.evaluate(() => [...document.querySelectorAll('#__t .tcc-in')].filter((e) => { const b = e.getBoundingClientRect().bottom; return [...e.querySelectorAll('.tcc-line,.tcc-desc')].some((c) => { if (!c.getClientRects().length || c.closest('.tcd-side')) return false; const g = document.createRange(); g.selectNodeContents(c); const q = g.getBoundingClientRect(); const box = e.getBoundingClientRect(); return c.getBoundingClientRect().bottom > b - 1 || q.right > box.right - (e.parentElement.dataset.c === 'cond' ? box.width * 0.05 : 0) + 0.5; }); }).map((e) => (e.querySelector('.tcc-name') || e).textContent));
      // くぼみと主役が、カードの外へはみ出していないか(ふちを絵にした一覧では、形の切り抜きが隠してくれない)
      const out = await page.evaluate(() => [...document.querySelectorAll('#__t .tcg .tci')].map((e) => {
        const c = e.closest('.tcc'), b = c.getBoundingClientRect(), t = e.getBoundingClientRect(), p = getComputedStyle(e, '::before'), w = parseFloat(p.width), x = t.left + parseFloat(p.left) - w / 2;
        if (!b.width || getComputedStyle(e.closest('.tcc-in')).clipPath !== 'none' || getComputedStyle(e.parentElement).overflowX !== 'visible') return null; // 切り抜いている札は、はみ出さない
        const boxes = [[x, x + w], ...[...e.children].map((i) => { const q = i.getBoundingClientRect(); return [q.left, q.right]; })];
        const far = Math.max(...boxes.map(([l, r]) => Math.max(b.left - l, r - b.right)));
        return far > 0.5 ? `${c.dataset.c} ${c.dataset.r} ${Math.round(b.width)}x${Math.round(b.height)} ${far.toFixed(1)}px` : null;
      }).filter(Boolean));
      if (out.length && !size.startsWith('rot')) { console.log(`くぼみか絵がカードの外へはみ出した ${name} ${size}:`, out.length, [...new Set(out)].slice(0, 3).join(' / ')); bad += out.length; }
      if (over.length && !size.startsWith('rot')) { console.log(`カードの下か右で字が切れた ${name} ${size}:`, over.length, over.slice(0, 6).join(' / ')); bad += over.length; }
      if (size.startsWith('rot')) return; // 回した横は縦横が入れ替わって測れないので、写真を目で見る
      bad += split.length + cut.length;
      if (split.length) console.log(`言葉の途中で折れた ${name} ${size}:`, split.length, [...new Set(split)].slice(0, 12).join(' / '));
      if (cut.length) console.log(`字があふれた ${name} ${size}:`, cut.length, cut.slice(0, 5));
    };
    // 本物の「持っている戦術カード」の画面。146枚ほど持っている端末にして開く
    const openScreen = () => page.evaluate(async () => {
      const own = {}; CARD_TACTIC_CARDS.forEach((c, i) => { if (c.start || i % 5 < 3) own[c.id] = 1 + (i % 4); });
      localStorage.setItem('mh_card_tactics_v1', JSON.stringify({ ...cardNormalizeTactics(null), own }));
      __show(React.createElement(CardTacticsScreen, { db: CARD_BATTLE_DATA, decks: { v: 1, active: '', decks: [] }, onBack() {}, listOnly: true }), false);
      for (let i = 0; i < 300 && !document.querySelector("#__t [data-card-tactic]"); i++) await new Promise((r) => setTimeout(r, 50));
    });
    if (argv.includes('--weight-screen')) { // 本物の画面を開く・送る・種類を切り替える重さ(裏の題の画面の分を引く)
      const cdp = await ctx.newCDPSession(page); await cdp.send('Performance.enable'); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
      // 裏の題の画面は動き続けていて数字がぶれるので、隠して止める(一覧だけの重さにする)
      await page.evaluate(() => { [...document.body.children].forEach((e) => { if (e.id !== '__t') e.style.display = 'none'; }); });
      await page.waitForTimeout(1500); const i0 = await m(); await page.waitForTimeout(2000); const i1 = await m(); const idle = (i1.TaskDuration - i0.TaskDuration) * 1000 / (i1.Timestamp - i0.Timestamp);
      const cost = async (fn) => { const a = await m(); await fn(); const b = await m(); return Math.round((b.TaskDuration - a.TaskDuration) * 1000 - idle * (b.Timestamp - a.Timestamp)); };
      const pass = () => page.evaluate(async () => { const t = document.querySelector('#__t [data-card-tactic]').closest('.mh-scroll'); t.scrollTop = 0; for (let y = 0; y < t.scrollHeight; y += 160) { t.scrollTop = y; await new Promise((r) => setTimeout(r, 30)); } });
      const tr = async (name, fn) => { // --trace: 処理の種類ごとの合計
        if (!argv.includes('--trace')) return fn();
        const evs = []; const got = (x) => evs.push(...x.value); cdp.on('Tracing.dataCollected', got); await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline', transferMode: 'ReportEvents' });
        await fn(); const end = new Promise((r) => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); await end; cdp.off('Tracing.dataCollected', got);
        const main = (evs.find((x) => x.name === 'Commit') || {}).tid; const sum = {}; evs.filter((x) => x.ph === 'X' && x.tid === main).forEach((x) => { const k = sum[x.name] = sum[x.name] || [0, 0]; k[0] += x.dur / 1000; k[1]++; });
        console.log(`  ${on ? '新' : '今'} ${name}:`, Object.entries(sum).sort((x, y) => y[1][0] - x[1][0]).slice(0, 14).map(([k, [t, n]]) => `${k} ${t.toFixed(0)}/${n}`).join(' | '));
      };
      const out = { 何もしない: Math.round(idle), 開く: await cost(() => tr('開く', async () => { await openScreen(); await page.waitForTimeout(2500); })), 送る初回: await cost(() => tr('初回', pass)), 送る2回目: await cost(() => tr('2回目', pass)) };
      if (on && !argv.includes('--quick')) for (const c of ['base', 'breeder', 'monster']) { const k = { base: 1, breeder: 2, monster: 3 }[c]; out[`${c}へ替える`] = await cost(async () => { await page.evaluate((k) => document.querySelectorAll('#__t [data-card-tactic-cats] [role=tab]')[k].click(), k); await page.waitForTimeout(1200); }); out[`${c}を送る`] = await cost(pass); }
      (took[on ? '新' : '今'] = took[on ? '新' : '今'] || []).push(out);
      await cdp.send('HeapProfiler.collectGarbage'); const e = await m();
      console.log(`${size} ${on ? '新' : '今'} 本物の画面(CPU 4分の1・ms):`, Object.entries(out).map(([k, v]) => `${k} ${v}`).join(' / '), `/ JS ${(e.JSHeapUsedSize / 1048576).toFixed(1)}MB / 部品 ${await page.evaluate(() => document.querySelectorAll('#__t *').length)}`);
      await ctx.close(); return;
    }
    if (only.includes('screen')) { await openScreen(); await shot('screen'); await page.evaluate(() => { const t = document.querySelector('#__t [data-card-tactic]').closest('.mh-scroll'); t.scrollTop = 1500; }); await shot('screen-down'); if (on) { await page.evaluate(() => document.querySelectorAll('#__t [data-card-tactic-cats] [role=tab]')[3].click()); await shot('screen-mon'); } }
    if (only.includes('kinds') && on) for (const cat of ['cond', 'base', 'breeder', 'monster']) { // 種類ごとの一覧(段違いは1枚ずつ。--sizes wide で撮る)
      const h = await page.evaluate((cat) => { const c = React.createElement, seen = new Set(); const cs = CARD_TACTIC_CARDS.filter((x) => { const k = CARD_TACTIC_ICONS[x.id] ? x.id : x.g; if (x.cat !== cat || seen.has(k)) return false; seen.add(k); return true; });
        __show(c('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(10,minmax(0,1fr))', gap: 7 } }, cs.map((x) => c(CardTacticFace, { key: x.id, card: x, small: true })))); return Math.ceil(cs.length / 10); }, cat);
      await page.setViewportSize({ width, height: h * 172 + 20 }); await shot(`kinds-${cat}`); await page.setViewportSize({ width, height });
    }
    if (only.includes('regkit') && on) { // デッキ登録で使う部品の見本(戦い方のアイコン・もし/なら)
      await page.evaluate(() => { const c = React.createElement; const st = [['attack', 'どんどん攻める'], ['guard', '守りを固める'], ['save', 'ためて大技'], ['disrupt', '相手を崩す'], ['custom', '自分で細かく決める']];
        __show(c('div', { style: { display: 'grid', gap: 8 } }, st.map(([id, n]) => c('div', { key: id, style: { display: 'flex', alignItems: 'center', gap: 10, fontWeight: 900, fontSize: 15 } }, c(CardTacticStyleIcon, { id, size: 44 }), n)),
          CARD_REG_COMBOS.map((x, i) => c('div', { key: i }, c('small', { style: { fontSize: 11, fontWeight: 700 } }, x.name), c(CardTacticPair, { db: CARD_BATTLE_DATA, row: { c: x.c, a: x.a } }))))); });
      await shot('regkit');
    }
    if (only.includes('slots')) { // デッキ登録の「基本カード」の3枠(1枚目は入り・ほかは鍵。カードランク1で開いている数だけ入れる)
      await page.evaluate(() => { const rand = cardAiSeededRand('slots'); const D = { ...cardAiBuildDeck(CARD_BATTLE_DATA, 'mua', 'normal', rand), id: 'dA', name: 'デッキA' }; const col = {}; [...D.monsters, ...D.cards].forEach((n) => { col[n] = 9; }); const own = {}; CARD_TACTIC_CARDS.forEach((c) => { own[c.id] = 1; });
        const fr = cardTacticNormalizeFrames({}); fr.base = ['tGuard', null, null]; localStorage.setItem('mh_card_tactics_v1', JSON.stringify({ ...cardNormalizeTactics(null), own, frames: fr, xp: 99999 }));
        __show(React.createElement(CardDeckRegister, { db: CARD_BATTLE_DATA, decks: { v: 1, active: 'dA', decks: [D] }, collection: col, onBack() {} }), false); });
      const T = (q) => page.locator(`#__t ${q}`); await T('[data-card-reg-deck="dA"]').click(); await T('[data-card-reg-next]').click(); await T('[data-card-reg-style="custom"]').click(); await T('[data-card-reg-base-slot="0"]').waitFor(); await T('[data-card-reg-base-slot="0"]').scrollIntoViewIfNeeded(); await shot('slots');
    }
    if (only.includes('windows')) { // セットで選ぶ窓・かけらで選ぶ窓・パックの中身
      const put = (n) => page.evaluate((n) => { const own = {}; CARD_TACTIC_CARDS.forEach((c, i) => { if (c.start || i % 5 < 3) own[c.id] = 1 + (i % 4); }); const t = { ...cardNormalizeTactics(null), own }; const c = React.createElement, f = () => {};
        __show(n === 'picker' ? c(CardTacticPicker, { db: CARD_BATTLE_DATA, tactics: t, cat: 'cond', title: '条件カードを選ぶ', onPick: f, onClose: f }) : n === 'contents' ? c(CardTacticPackContents, { t, onClose: f })
          : c('div', { className: 'fixed inset-0 flex flex-col bg-slate-950 p-3' }, c(ScreenHead, { title: 'かけら10個で1枚選ぶ', onBack: f }), c(CardTacticCatList, { scroll: true, cards: CARD_TACTIC_CARDS.filter((x) => !own[x.id]), countOf: (cs) => `あと${cs.length}枚`, face: (x) => c(CardTacticFace, { key: x.id, card: x, small: true, onClick: f }) })), false); }, n);
      for (const n of on ? ['picker', 'missing', 'contents'] : ['picker', 'contents']) { await put(n); await shot(n); }
    }
    if (argv.includes('--weight')) { // 246枚の一覧を開いて下まで送る重さ
      const cdp = await ctx.newCDPSession(page); await cdp.send('Performance.enable'); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
      const a = await m();
      await page.evaluate(() => { const c = React.createElement; __show(c('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 6 } }, CARD_TACTIC_CARDS.map((x) => c(CardTacticFace, { key: x.id, card: x, small: true })))); });
      await page.waitForTimeout(3500); const b = await m();
      const img = await page.evaluate(() => new Set([...document.querySelectorAll('#__t .tci-none')].filter((i) => { const r = i.getBoundingClientRect(); return i.style.backgroundImage && r.bottom > 0 && r.top < innerHeight; }).map((i) => i.style.backgroundImage)).size * 240 * 192 * 4 / 1048576);
const pass = (step = 260) => page.evaluate(async (step) => { const t = document.getElementById('__t'); for (let y = 0; y < t.scrollHeight; y += step) { t.scrollTop = y; await new Promise((r) => setTimeout(r, 30)); } }, step);
      await pass();
      const d = await m(); await cdp.send('HeapProfiler.collectGarbage'); const i0 = await m(); await page.waitForTimeout(3000); const i1 = await m(); const idle = (i1.TaskDuration - i0.TaskDuration) * 1000 / (i1.Timestamp - i0.Timestamp);
      const len = await page.evaluate(() => document.getElementById('__t').scrollHeight); const net = (x, y) => ((y.TaskDuration - x.TaskDuration) * 1000 - idle * (y.Timestamp - x.Timestamp)).toFixed(0);
      const e0 = await m(); await pass(); const e = await m();
 await page.evaluate(() => { document.getElementById('__t').scrollTop = 0; }); await page.waitForTimeout(900); const g = await m();
      if (argv.includes('--trace')) { // 送る時に何に時間を使っているか(種類ごとの合計)
        const evs = []; cdp.on('Tracing.dataCollected', (x) => evs.push(...x.value)); await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline', transferMode: 'ReportEvents' });
        await pass(80); const end = new Promise((r) => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); await end;
        const main = (evs.find((x) => x.name === 'Commit') || {}).tid; const sum = {}; evs.filter((x) => x.ph === 'X' && x.tid === main).forEach((x) => { const k = sum[x.name] = sum[x.name] || [0, 0]; k[0] += x.dur / 1000; k[1]++; });
        console.log(on ? '新' : '今', Object.entries(sum).sort((x, y) => y[1][0] - x[1][0]).slice(0, 16).map(([k, [t, n]]) => `${k} ${t.toFixed(0)}ms/${n}`).join(' | '));
      }
      else await pass(80);
      const h = await m();
      console.log(`一覧の長さ ${len}px・何もしない時 ${idle.toFixed(0)}ms/秒・差し引き: 初回 ${net(b, d)} 2回目 ${net(e0, e)} ゆっくり ${net(g, h)}`);
      console.log(`${size} ${on ? '新' : '今'}${opt('--css', '') && ' + ' + opt('--css', '')}: 様式 ${((d.RecalcStyleDuration - b.RecalcStyleDuration) * 1000).toFixed(0)} 配置 ${((d.LayoutDuration - b.LayoutDuration) * 1000).toFixed(0)} / 開く ${((b.TaskDuration - a.TaskDuration) * 1000).toFixed(0)}ms / 下まで送る ${((d.TaskDuration - b.TaskDuration) * 1000).toFixed(0)}ms・2回目 ${((e.TaskDuration - e0.TaskDuration) * 1000).toFixed(0)}ms / ゆっくり ${((h.TaskDuration - g.TaskDuration) * 1000).toFixed(0)}ms(CPU 4分の1)/ JS ${(e.JSHeapUsedSize / 1048576).toFixed(1)}MB / 見えている絵 ${img.toFixed(1)}MB`);
      await ctx.close(); return;
    }
    if (only.includes('list')) { await page.evaluate((ids) => { const c = React.createElement; __show(c('div', { style: { display: 'grid', gridTemplateColumns: `repeat(${(innerWidth > innerHeight || document.querySelector('[data-mh-view-rotation="true"]')) ? 6 : 3},minmax(0,1fr))`, gap: 6 } }, ids.map((id) => c(CardTacticFace, { key: id, card: cardTacticOf(id), small: true, onClick() {} })))); }, PICK); await shot('list'); }
    // 一覧の部品(幅を1回だけ測る作り)で、カードの幅を変えて全部を見る
    if (only.includes('grid')) for (let k = 0; k < 246; k += 24) { await page.evaluate(([k, w]) => { const c = React.createElement; __show(c('div', { style: { width: w * 3 + 12 } }, c(CardTacticGrid, { cards: CARD_TACTIC_CARDS.slice(k, k + 24), face: (x) => c(CardTacticFace, { key: x.id, card: x, small: true }) }))); }, [k, Number(opt('--card-w', 115))]); await page.setViewportSize({ width, height: 1560 }); await page.waitForTimeout(150); await shot(`grid${String(k).padStart(3, '0')}`); await page.setViewportSize({ width, height }); }
    if (only.includes('all')) for (let k = 0; k < 246; k += 24) { await page.evaluate((k) => { const c = React.createElement; __show(c('div', { style: { display: 'grid', gridTemplateColumns: window.__cw ? `repeat(auto-fill,${window.__cw}px)` : `repeat(${window.__cols || ((innerWidth > innerHeight || document.querySelector('[data-mh-view-rotation="true"]')) ? 8 : 3)},minmax(0,1fr))`, gap: 6 } }, CARD_TACTIC_CARDS.slice(k, k + 24).map((x) => c(CardTacticFace, { key: x.id, card: x, small: true })))); }, k); await page.setViewportSize({ width, height: 1560 }); await page.waitForTimeout(150); await shot(`all${String(k).padStart(3, '0')}`); await page.setViewportSize({ width, height }); }
    if (only.includes('rows')) { await page.evaluate((rows) => { const c = React.createElement; const f = () => {}; __show(c('div', { style: { display: 'grid', gap: 5 } }, rows.map(([a, b], i) => c(CardTacticRow, { key: i, db: CARD_BATTLE_DATA, row: { c: a, a: b, on: i !== 4 }, i, n: rows.length, onChange: f, onMove: f, onRemove: f, onPickC: f, onPickA: f })))); }, ROWS); await shot('rows'); }
    if (only.includes('detail')) for (const [n, id] of [['detail', 'foeBig'], ['detail2', 'gutsN.0'], ['detail-base', 'tGuard'], ['detail-breeder', 'bEff.倒れた子を戻す'], ['detail-monster', 'spe.まゆと羽化'], ['detail-heart', 'stance.ライフの多い子が先に']]) { await page.evaluate((id) => __show(React.createElement(CardTacticDetail, { card: cardTacticOf(id), onClose() {} })), id); await shot(n); }
    if (only.includes('family')) { await page.evaluate(() => { const c = React.createElement; const mf = (no) => c('img', { key: no, src: CARD_IMG(no, 'l'), style: { width: '100%', aspectRatio: '5/7', objectFit: 'cover', borderRadius: 5 } }); const t = (id) => c('div', { key: id, style: { aspectRatio: '5/7' } }, c(CardTacticFront, { card: cardTacticOf(id) })); __show(c('div', { style: { display: 'grid', gridTemplateColumns: `repeat(${(innerWidth > innerHeight || document.querySelector('[data-mh-view-rotation="true"]')) ? 6 : 3},minmax(0,1fr))`, gap: 8 } }, mf('001'), t('foeBig'), t('ace'), mf('905'), t('tAttack'), mf('147'), t('kind.ちから'), mf('217'), t('guardFirst.はね返す守り'))); }); await shot('family'); }
    if (only.includes('spot')) {
      await page.evaluate(() => { const ids = ['ko', 'myGuts.4', 'foeBig', 'bEff.回復する', 'kind.ちから', 'tFocus', 'guardFirst.回避', 'bEff.カードを引く']; __show(React.createElement(CardTacticPackOpen, { packs: [ids.map((id) => ({ id, r: cardTacticOf(id).r, dup: false }))], onDone() {} }), false); });
      await page.locator('[data-card-tactic-pack]').click({ force: true });
      await page.waitForSelector('[data-card-tactic-open-card="2"]'); await page.waitForTimeout(1300);
      for (const i of [0, 1, 3, 4, 5, 6, 7]) { await page.evaluate((i) => document.querySelector(`[data-card-tactic-open-card="${i}"]`).click(), i); await page.waitForTimeout(60); }
      await page.waitForTimeout(800); await shot('open');
      await page.evaluate(() => document.querySelector('[data-card-tactic-open-card="2"]').click());
      await page.waitForSelector('[data-card-tactic-spot]', { timeout: 9000 }); await page.waitForTimeout(700); await shot('spot');
    }
    await ctx.close();
  };
  // 重さを測る時は、今と新を1つずつ交互に(同時に走らせると互いに邪魔をする)。--times 回くり返して中央値も出す
  if (argv.some((a) => a.startsWith('--weight'))) { for (let i = 0; i < Number(opt('--times', 1)); i++) for (const z of sizes) for (const v of argv.includes('--off') ? (i % 2 ? [true, false] : [false, true]) : [true]) await run(z, v); }
  else await Promise.all(sizes.flatMap((s) => (argv.includes('--off') ? [run(s, false)] : []).concat(run(s, true))));
  for (const [k, rows] of Object.entries(took)) if (rows.length > 1) console.log(`中央値 ${k}:`, Object.keys(rows[0]).map((n) => `${n} ${rows.map((r) => r[n]).sort((a, b) => a - b)[rows.length >> 1]}`).join(' / '));
  await browser.close(); server.close();
  console.log(errors.length ? `実行時エラー ${errors.length}件\n${errors.slice(0, 5).join('\n')}` : 'OK 実行時エラーなし', OUT);
  process.exit(errors.length || bad ? 1 : 0);
})().catch((e) => { console.error(String(e).slice(0, 900)); process.exit(1); });
