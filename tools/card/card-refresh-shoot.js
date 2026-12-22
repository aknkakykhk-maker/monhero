// 全画面の一新 G組(MFバトルカード)の前後の写真。画面の大きさごとに別のブラウザの窓で、同時に撮る。
//
//   node tools/card/card-refresh-shoot.js <出力フォルダ> [--off(今の本番の見た目)] [--only top,decks,edit,mode,foe,pick,result,dex,rules,record,options,ranking,reg,cup,pvp,board,plus] [--sizes tate,s320,yoko] [--css <足すCSS>] [--x2] [--still(動きと乱数を止める。前の版と画素で比べる時)]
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
const EVAL = opt('--eval', '') ? fs.readFileSync(opt('--eval', ''), 'utf8') : ''; // 撮った所で画面の中の値を測る式(1つ)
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
localStorage.setItem('mh_debug_unlocked_v1','1');put('mh_card_starter_v1',{kit:'powerful',at:1});put('mh_card_tutorial_v1',true);put('mh_time_of_day_v1',{mood:'off',clock:'off',format:'24h'});put('mh_card_first_glow_v1',true);put('mh_card_share_guide_seen_v1',true);put('mh_card_collection_v1',${JSON.stringify(col)});put('mh_card_decks_v1',${JSON.stringify({ active: 'd1', decks })});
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
      const img = await page.evaluate(() => { const seen = new Map(); document.querySelectorAll('[data-mh-screen] img,[data-mh-screen] canvas').forEach((i) => { const r = i.getBoundingClientRect(); if (r.width && r.bottom > 0 && r.top < innerHeight) seen.set(i.src || i, (i.naturalWidth || i.width) * (i.naturalHeight || i.height) * 4); });
        document.querySelectorAll('.rg-door .view,[data-card-foe-intro],[data-card-result-talk]').forEach((e) => { if (getComputedStyle(e).backgroundImage.includes('home/card-scene')) seen.set('scene', 301 * 104 * 4); }); return [...seen.values()].reduce((x, y) => x + y, 0) / 1048576; });
      out[name] = { 'CPU ms': (b.TaskDuration - a.TaskDuration) * 1000, ...(argv.includes('--why') ? { 'うち決まり引き ms': (b.RecalcStyleDuration - a.RecalcStyleDuration) * 1000, 'うち並べる ms': (b.LayoutDuration - a.LayoutDuration) * 1000, 'うち JS ms': (b.ScriptDuration - a.ScriptDuration) * 1000 } : {}), 'JS MB': c.JSHeapUsedSize / 1048576, '絵 MB': img, '層': layers.length };
    };
    if (argv.includes('--menu')) { // トップから開く画面(図鑑・ルール・記録・オプション・ランキング)
      for (const [n, q] of [['dex', 'dex'], ['rules', 'rules'], ['record', 'record'], ['options', 'options'], ['ranking', 'ranking']]) { await take(n, `document.querySelector('[data-card-${q}-open]').click()`); await page.evaluate(() => document.querySelector('.mh-screen-head button').click()); await page.waitForSelector('[data-card-top="top"]'); await page.waitForTimeout(400); }
      await ctx.close(); return out;
    }
    if (argv.includes('--battle')) { // 対戦へ進む道(対戦を選ぶ・相手・デッキ・対戦中)
      await take('mode', () => document.querySelector('[data-card-top="top"] [data-card-top-cards] button').click()); await take('foe', () => document.querySelector('[data-card-mode-assistant]').click()); await take('pick', () => document.querySelector('[data-card-start]').click());
      await page.evaluate(() => [...document.querySelectorAll('[data-card-deck-pick] button')].filter((x) => !x.disabled).pop().click()); for (let i = 0; i < 40 && !(await page.$('[data-card-battle]')); i++) { await page.evaluate(() => document.querySelector('[data-card-vs]')?.click()); await page.waitForTimeout(400); } await page.waitForTimeout(2500);
      await take('board'); await ctx.close(); return out;
    }
    await take('top'); await take('decks', () => document.querySelector('[data-card-decks]').click()); await take('edit', () => document.querySelector('[data-card-deck-open="d1"]').click());
    await ctx.close(); return out;
  };
  const all = { off: [], on: [] };
  for (let i = 0; i < (argv.includes('--battle') || argv.includes('--menu') ? 3 : 5); i++) for (const k of (i % 2 ? ['on', 'off'] : ['off', 'on'])) all[k].push(await run(k === 'off'));
  const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
  for (const v of Object.keys(all.on[0])) for (const m of Object.keys(all.on[0][v])) { const [p, n] = ['off', 'on'].map((k) => med(all[k].map((r) => r[v][m]))); console.log(`${v} ${m}: 本番 ${p.toFixed(1)} → 新しい ${n.toFixed(1)}${n > p * 1.03 ? '  ★重い' : ''}`); }
};
// 見本の順位表(外の表へは1つもつながない)。中身は card-hscroll-browser-check.js と同じ形
const fakeTables = async (ctx) => {
  const names = ['ソラシド', 'えるびん', 'りりう', '♪みゅあ♪', 'いちか', 'ながいなまえのブリーダーさん', 'ドラ', 'たろう', 'はなこ', 'じろう', 'ABCDEFGHIJKLMNOPQRST']; const at = '2026-12-20T00:00:00Z'; const who = (n, i) => ({ breeder_id: `b-${i}`, user_name: n, icon: ['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Ham'][i % 5], profile_frame: null });
  const day = new Date(Date.now() + 5 * 3600000); day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7)); const week = day.toISOString().slice(0, 10);
  const T = { card_ranks: names.map((n, i) => ({ ...who(n, i), rank: 48 - i * 3, xp_total: 4385 - i * 300, updated_at: at })), card_battle_pvp_ratings: names.map((n, i) => ({ ...who(n, i), rating: 2500 - i * 60, wins: 99 - i * 5, loses: 12 + i })),
    card_battle_ranks: names.map((n, i) => { const w = (k, v) => Object.fromEntries(['easy', 'normal', 'hard', 'expert', 'master'].map((l) => [`${k}_${l}`, v - i * 7])); return { ...who(n, i), week_key: week, ...w('wins', 320), ...w('week_wins', 90), best_streak: 60 - i * 4, current_streak: 0, dex_count: 450 - i * 9, dex_total: 514, updated_at: at }; }) };
  await ctx.route(/supabase\.co\//, (r) => { const url = r.request().url(); const t = (url.match(/\/rest\/v1\/(?:rpc\/)?([a-z0-9_]+)/) || [])[1] || ''; const key = /^card_battle_ranks/.test(t) ? 'card_battle_ranks' : t;
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r.request().method() !== 'GET' || /breeder_id=eq\./.test(url) || /select=breeder_id,user_name&/.test(url) ? [] : T[key] || []) }); });
  await ctx.addInitScript(() => { window.__mhSupabaseStubbed = true; });
};
const openTop = async (page, goal = '[data-card-top="top"]') => {
  await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), null, { timeout: 60000 });
  for (let i = 0; i < 80; i++) {
    const s = await page.evaluate((q) => {
      if (document.querySelector(q)) return 'done';
      const pd = (b) => b && b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      pd([...document.querySelectorAll('button')].find((b) => b.textContent.includes('TAP TO START'))); pd(document.querySelector('button[aria-label="トップ画面へ進む"]'));
      const c = [...document.querySelectorAll('button')].find((x) => /^(確認|受け取る|閉じる|OK|スキップ)$/.test((x.innerText || '').trim())); if (c) { c.click(); return ''; }
      const h = document.querySelector('[data-home-card-battle]'); if (h && !document.querySelector('[role="dialog"]')) h.click(); return '';
    }, goal);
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
    await fakeTables(page.context());
    await page.addInitScript(seed); await page.addInitScript(quiet.quietBootSeed ? quiet.quietBootSeed() : quiet.eventStorySeed()); await page.addInitScript(quiet.updateNoticeSeed());
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
    const fire = (fn) => page.evaluate(fn);
    await openTop(page);
    if (size === 'rot') { await page.evaluate(() => { applyForcedRotation(true); }); await page.waitForTimeout(500); }
    if (CSS) await page.addStyleTag({ content: CSS });
    const shot = async (name) => {
      await page.waitForTimeout(1500);
      await page.evaluate(() => Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 4000); }))));
      // 対戦中: 卓・手札・ボタンの位置を書き出す(入と切で同じか比べるため)
      if (name === 'board') fs.writeFileSync(path.join(OUT, `board-${size}.json`), JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('[data-card-battle] [data-card-head],[data-card-battle] [data-card-head]>*,[data-card-floor],[data-card-side],[data-card-battle] [data-card-deck-of],[data-card-battle] [data-card-guts-of],[data-card-battle] button')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return [(e.innerText || '').replace(/\s+/g, '').slice(0, 8), ...[r.x, r.y, r.width, r.height].map(Math.round)]; }))));
      await page.screenshot({ path: path.join(OUT, `${name}-${size}.png`) });
      if (EVAL) console.log(`${name}-${size} 測った値: ${JSON.stringify(await page.evaluate(EVAL))}`);
      if (OFF || size === 'rot') return;
      const bad = await fire(() => { const out = [];
        const root = document.querySelector('[data-card-top],[data-mh-screen]'); if (!root) return ['画面なし'];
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
    if (ONLY.includes('edit')) { await page.evaluate(() => { const b = document.querySelector('[data-card-deck-row="d1"]'); if (b && b.tagName === 'BUTTON') b.click(); }); await page.waitForTimeout(200); await page.evaluate(() => document.querySelector('[data-card-deck-open="d1"]').click()); await page.waitForSelector('[data-card-deck-edit]'); await shot('edit'); }
    // トップから先の画面。1つずつトップへ戻してから開く(戻るボタンも一緒に確かめることになる)
    const click = async (sel, wait) => { await page.evaluate((q) => { const b = document.querySelector(q); if (!b) throw new Error(`見つからない: ${q}`); b.click(); }, sel); if (wait) await page.waitForSelector(wait, { timeout: 20000 }); await page.waitForTimeout(250); };
    const toTop = async () => { for (let i = 0; i < 9 && !(await page.$('[data-card-top="top"]')); i++) { await page.evaluate(() => { const b = document.querySelector('.mh-screen-head button'); if (b) b.click(); }); await page.waitForTimeout(400); const ask = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /保存せずに戻る|やめる|抜ける/.test(x.innerText || '')); if (b) b.click(); return !!b; }); if (ask) await page.waitForTimeout(300); } await page.waitForSelector('[data-card-top="top"]', { timeout: 5000 }); };
    const toMode = async () => { await toTop(); await click('[data-card-top="top"] [data-card-top-cards] button', '[data-card-top="mode"]'); };
    const toPick = async () => { await toMode(); await click('[data-card-mode-assistant]', '[data-card-top="foe"]'); await click('[data-card-start]', '.mh-screen-shell[data-card-deck-pick]'); };
    const go = {
      plus: async () => { await toTop(); await click('[data-card-decks]', '[data-card-deck-list]'); if (await page.$('button[data-card-deck-row="d3"]')) await click('[data-card-deck-row="d3"]'); await click('[data-card-deck-open="d3"]', '[data-card-deck-edit]'); },
      mode: toMode,
      foe: async () => { await toMode(); await click('[data-card-mode-assistant]', '[data-card-top="foe"]'); },
      pick: toPick,
      result: async () => { if (!(await page.$('[data-card-battle]'))) await go.board(); await click('[data-card-quit]'); await page.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => /投了/.test(x.innerText || '') && !x.hasAttribute('data-card-quit')).pop(); if (!b) throw new Error('投了の確かめが無い'); b.click(); }); await page.waitForSelector('[data-card-top="result"]', { timeout: 20000 }); await page.waitForTimeout(3000); },
      win: async () => { // デバッグ設定の見本(勝ち)。保存はされない
        await toTop(); await page.evaluate(() => document.querySelector('[data-card-top="top"] header button').click()); await page.waitForTimeout(1200);
        await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click'); await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click'); await page.locator('[data-mh-help]').waitFor({ timeout: 15000 });
        await page.locator('footer button[aria-label=""]').dispatchEvent('click'); await page.getByText('DEBUG MENU').first().waitFor({ timeout: 15000 }); await page.locator('summary').filter({ hasText: '⚔️ バトル' }).first().dispatchEvent('click');
        await page.locator('[data-debug-card-battle]').dispatchEvent('click'); await click('[data-card-result-demo="in"]', '[data-card-top="result"]'); await page.waitForTimeout(3000); },
      dex: async () => { await toTop(); await click('[data-card-dex-open]', '[data-card-dex]'); },
      rules: async () => { await toTop(); await click('[data-card-rules-open]', '[data-card-rules]'); },
      record: async () => { await toTop(); await click('[data-card-record-open]', '[data-card-record-view]'); },
      options: async () => { await toTop(); await click('[data-card-options-open]', '[data-card-options]'); },
      ranking: async () => { await toTop(); await click('[data-card-ranking-open]', '[data-card-ranking]'); },
      reg: async () => { await toMode(); await click('[data-card-mode-tactics]', '[data-card-reg]'); },
      // ★starter は最後に撮る(受け取るまでトップへ戻れない)。過去の対戦(投了を1回して、1行できてから開く。横は左の列のボタン)・はじめのスターター選び(このブラウザの中の印だけ外す)
      replays: async () => { await go.result(); await go.record(); await page.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => /過去の対戦/.test(x.innerText || '') && x.getClientRects().length)[0]; if (!b) throw new Error('過去の対戦のボタンが無い'); b.click(); }); await page.waitForSelector('[data-card-replay-list]'); },
      starter: async () => { await page.evaluate(() => localStorage.removeItem('mh_card_starter_v1')); await page.reload({ waitUntil: 'load' }); await openTop(page, '[data-card-top="starter"]'); if (size === 'rot') await page.evaluate(() => applyForcedRotation(true)); await page.evaluate(() => document.querySelectorAll('[data-card-kit]')[1].click()); },
      // デッキ登録の「戦い方」・細かく決める画面・1体の手・登録
      reg2: async () => { await go.reg(); await click('[data-card-reg-next]', '[data-card-reg-step="style"]'); await click('[data-card-reg-style]'); },
      reg4: async () => { await go.reg2(); await click('[data-card-reg-next]', '[data-card-reg-step="confirm"]'); },
      reg3: async () => { await go.reg2(); await click('[data-card-reg-style="custom"]', '[data-card-reg-step="custom"]'); },
      reg3b: async () => { await go.reg3(); await page.evaluate(() => { document.querySelector('[data-card-reg]>.mh-scroll').scrollTop = 9999; }); },
      tactics: async () => { await go.reg(); await click('[data-card-reg-list]', '[data-card-tactics]'); },
      tacticssr: async () => { await go.tactics(); for (let i = 0; i < 12; i++) { const y = await page.evaluate(() => { const e = [...document.querySelectorAll('[data-card-tactics] button')].find((x) => /^SR/.test((x.innerText || '').trim())); if (e) { e.scrollIntoView({ block: 'center' }); return true; } const s = document.querySelector('[data-card-tactics]>.mh-scroll'); if (s) s.scrollTop += 900; return false; }); await page.waitForTimeout(300); if (y) break; } },
      regcombo: async () => { await go.reg3(); await page.evaluate(() => { const b = document.querySelector('[data-card-reg-row-remove]'); if (b) b.click(); }); await page.waitForTimeout(300); await click('[data-card-reg-add="breeder"]', '[data-card-reg-combos]'); },
      regpick: async () => { await go.regcombo(); await click('[data-card-reg-custom]'); await page.waitForTimeout(500); },
      regpair: async () => { await go.regmon(); await click('[data-card-reg-mon-sheet] .tcr', '[data-card-tactic-detail]'); },
      regmon: async () => { await go.reg3(); await click('[data-card-reg-mon="0"]', '[data-card-reg-mon-sheet]'); },
      cup: async () => { await toMode(); await click('[data-card-mode-cup]', '[data-card-cup]'); },
      share: async () => { await go.foe(); await click('[data-card-foe-tab="breeder"]'); await page.waitForTimeout(800); },
      pvp: async () => { await toMode(); await click('[data-card-mode-multi]', '[data-card-pvp]'); },
      board: async () => { await toPick(); if (await page.$('[data-card-deck-pick-mode="hand"]')) await click('[data-card-deck-pick-mode="hand"]'); await page.evaluate(() => { const b = [...document.querySelectorAll('.mh-screen-shell[data-card-deck-pick] button')].filter((x) => !x.disabled).pop(); b.click(); }); for (let i = 0; i < 40 && !(await page.$('[data-card-battle]')); i++) { await page.evaluate(() => document.querySelector('[data-card-vs]')?.click()); await page.waitForTimeout(500); } await page.waitForTimeout(2500); },
    };
    // 対戦中のどの番か・使える札が何枚か(新しい見た目では本体の印 data-rg-phase を読む。今の見た目では同じ決まりで数える)
    const phase = () => page.evaluate(() => { const b = document.querySelector('[data-card-battle]'); if (!b) return ''; const t = document.querySelector('[data-card-footer]')?.innerText || '';
      const p = b.dataset.rgPhase || (/これで守る|守らない/.test(t) ? 'guard' : document.querySelector('[data-card-side-active="foe"]') ? 'foe' : document.querySelector('[data-card-side-active="me"]') ? 'me' : 'setup');
      const on = [...document.querySelectorAll('[data-card-hand-card]')].filter((c) => !(c.querySelector('[data-card-why]') || c.dataset.rgOn === '0' || /opacity|brightness/.test(c.className))).length; return `${p}|${on}|${t.replace(/\s+/g, ' ').slice(0, 40)}`; });
    const until = async (want, ms = 45000) => { const end = Date.now() + ms; let last = ''; while (Date.now() < end) { const p = await phase(); last = p; if (p.split('|')[0] === want && (want !== 'guard' || Number(p.split('|')[1]) > 0)) { await page.waitForTimeout(want === 'foe' ? 80 : 900); if ((await phase()).split('|')[0] === want) return; continue; } if (!p) throw new Error('対戦が終わった'); if (!/^foe/.test(p) || want === 'me') if (false) throw new Error('対戦が終わった'); await page.evaluate((w) => { const b = [...document.querySelectorAll('[data-card-footer] button')].filter((x) => !x.disabled); const hit = b.find((x) => /ガッツにしない|攻撃終わり|守らない|受ける|これで守る/.test(x.innerText)); if (hit && !(w === 'me' && /攻撃終わり/.test(hit.innerText))) hit.click(); }, want); await page.waitForTimeout(want === 'foe' ? 120 : 400); } throw new Error(`${want} の番にならない(${last})`); };
    go.me = async () => { if (!(await page.$('[data-card-battle]'))) await go.board(); await until('me'); await page.waitForTimeout(1800); await phase(); };
    go.toguts = async () => { await go.me(); await page.evaluate(() => { const b = [...document.querySelectorAll('[data-card-footer] button')].find((x) => /攻撃終わり/.test(x.innerText)); if (b) b.click(); }); await page.waitForTimeout(400); }; // 自分のガッツの段(「← 攻撃に戻る」と並ぶボタンの字)
    // 立ち絵の体の真ん中: 対戦の場の6つの枠へ、ずれの大きい子の絵を順に入れて見る(絵の道だけを画面の中で替える。対戦の中身は変えない)
    go.center = async () => { await go.board(); await page.waitForTimeout(1500); console.log(`center-${size} ${await page.evaluate(() => { const db = CARD_BATTLE_DATA; const names = ['ライガー', 'ディノ', 'ハムライガー', 'バロン', 'ウンディーネ', 'オリヒメ']; let out = 0;
      const slots = [1, 0].flatMap((p) => [0, 1, 2].map((m) => [p, document.querySelector(`[data-card-art="${p}-${m}"]`)])); const res = [];
      slots.forEach(([p, el], i) => { const m = Object.values(db.monsters).find((x) => x.name === names[i]); const img = [...el.querySelectorAll('img')].find((x) => x.className.includes('object-contain')) || el.querySelector('img'); if (!m || !img) { res.push('?'); return; } const src = cardMonArt(m); img.src = src; img.style.transform = cardFieldArtTransform(src, p === 1) || (p === 1 ? 'scaleX(-1)' : ''); const s = el.parentElement.getBoundingClientRect(); res.push(`${names[i]} 枠${Math.round(s.width)}`); }); return res.join(' / '); })}`); };
    go.setap = async () => { await go.me(); for (const on of ['1', '0']) { const c = page.locator(`[data-card-hand-card][data-rg-on="${on}"]`).first(); if (await c.count()) await c.tap({ timeout: 5000, force: true }); await page.waitForTimeout(500); } }; // 手札の、使える札と使えない札を1枚ずつ押す(音の確かめ)
    go.guard = async () => { for (let k = 0; k < 4; k++) { if (!(await page.$('[data-card-battle]'))) await go.board(); try { await until('guard', 60000); return; } catch (e) { if (await page.$('[data-card-battle]')) throw e; await page.waitForTimeout(3500); } } throw new Error('守れる場面にならない'); }; // 先に負けたら、次の対戦で撮る
    go.foe2 = async () => { if (!(await page.$('[data-card-battle]'))) await go.board(); const end = Date.now() + 70000; // 撮る前も後も相手の番だった1枚だけを残す
      while (Date.now() < end) { if ((await phase()).startsWith('foe')) { const buf = await page.screenshot(); if ((await phase()).startsWith('foe')) { fs.writeFileSync(path.join(OUT, `foe2-${size}.png`), buf); return; } }
        else await page.evaluate(() => { const hit = [...document.querySelectorAll('[data-card-footer] button')].filter((x) => !x.disabled).find((x) => /ガッツにしない|攻撃終わり|守らない/.test(x.innerText)); if (hit) hit.click(); }); await page.waitForTimeout(90); } throw new Error('相手の番を撮れない'); };
    // 本当に押せる範囲を、真ん中から上下左右へ1pxずつ当てて測る(見た目の大きさではない)
    go.touch = async () => { if (!(await page.$('[data-card-battle]'))) await go.board(); await until('me'); await page.waitForTimeout(1500); await phase();
      console.log(`${size} 押せる範囲: ${await page.evaluate(() => { const q = { 自分のモンスター: '[data-card-mon="0-0"]', 相手のモンスター: '[data-card-mon="1-0"]', 手札: '[data-card-hand-card]', 下のボタン: '[data-card-footer] button', 記録: '[data-card-head] [data-card-log-open]', 投了: '[data-card-quit]', 自分の捨て札: '[data-card-me-head] [data-card-guts-of]+button', 相手の捨て札: '[data-card-guts-of]+button' };
        return Object.entries(q).map(([k, sel]) => { const e = document.querySelector(sel); if (!e) return `${k} 無し`; const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; const hit = (a, b) => { const t = document.elementFromPoint(a, b); return !!t && (t === e || e.contains(t)); }; const go = (dx, dy) => { let n = 0; while (n < 400 && hit(x + dx * (n + 1), y + dy * (n + 1))) n += 1; return n; };
          return `${k} ${go(-1, 0) + go(1, 0) + 1}×${go(0, -1) + go(0, 1) + 1}`; }).join(' / '); })}`); };
    go.ko = async () => { if (!(await page.$('[data-card-battle]'))) await go.board(); const end = Date.now() + 90000; // だれかが倒れて、自分の番か守りの番になるまで進める
      while (Date.now() < end) { const p = (await phase()).split('|')[0]; if (await page.$('[data-card-flip="ko"]') && (p === 'me' || p === 'guard')) { await page.waitForTimeout(700); return; } await page.evaluate(() => { const hit = [...document.querySelectorAll('[data-card-footer] button')].filter((x) => !x.disabled).find((x) => /ガッツにしない|攻撃終わり|守らない/.test(x.innerText)); if (hit) hit.click(); }); await page.waitForTimeout(150); } throw new Error('だれも倒れなかった'); };
    go.replay = async () => { await go.result(); await click('[data-card-result-replay]', '[data-card-battle]'); await page.waitForTimeout(1500); };
    go.tutor = async () => { await go.rules(); await click('[data-card-tutorial-again]', '[data-card-battle]'); await page.waitForTimeout(2500); };
    // 台詞・実況(相手の技の説明)・「したこと」の札が同時に出た場面を探して撮り、重なり(縦px)と、まんなかからのはみ出しを測る
    go.three = async () => { const seen = { n: 0, over: 0, cut: 0 }; let best = null; const end = Date.now() + 80000;
      while (Date.now() < end && !(best && seen.n >= 12)) {
        if (!(await page.$('[data-card-battle]'))) { await page.waitForTimeout(3000); await go.board(); }
        const m = await page.evaluate(() => { const v = (q) => { const e = document.querySelector(q); if (!e || getComputedStyle(e).visibility === 'hidden') return null; const r = e.getBoundingClientRect(); return r.height ? r : null; };
          const st = v('[data-card-stage]'), a = v('[data-card-bubble]'), c = v('[data-card-turn-summary-chip]'); let b = v('[data-card-log]:not([data-card-log-empty])');
          if (b) { const g = document.createRange(); g.selectNodeContents(document.querySelector('[data-card-log]')); const r = g.getBoundingClientRect(); b = { top: Math.min(b.top, r.top), bottom: Math.max(b.bottom, r.bottom), height: b.height }; } /* 箱が縮んで、中の字だけがはみ出している時も数える */ const all = [a, b, c].filter(Boolean);
          const over = Math.max(0, ...all.flatMap((x, i) => all.slice(i + 1).map((y) => Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top)))); const cut = st ? Math.max(0, ...all.map((x) => Math.max(st.top - x.top, x.bottom - st.bottom))) : 0;
          const hit = [...document.querySelectorAll('[data-card-footer] button')].filter((x) => !x.disabled).find((x) => /ガッツにしない|攻撃終わり|守らない/.test(x.innerText));
          return { two: !!c && all.length >= 2, three: all.length === 3, text: !!v('[data-card-live-foe-text]'), over: Math.round(over), cut: Math.round(cut), stage: st ? Math.round(st.height) : 0, fit: document.querySelector('[data-card-stage]')?.dataset.cardStageFit, go: !!hit }; });
        if (m.two) { seen.n += 1; seen.over = Math.max(seen.over, m.over); seen.cut = Math.max(seen.cut, m.cut); const score = (m.over > 2 ? 100 : 0) + (m.three ? 10 : 0) + (m.text ? 5 : 0) + m.over / 100; if (!best || score > best.score) { best = { score, m, buf: await page.screenshot() }; } }
        else await page.evaluate(() => { const hit = [...document.querySelectorAll('[data-card-footer] button')].filter((x) => !x.disabled).find((x) => /ガッツにしない|攻撃終わり|守らない/.test(x.innerText)); if (hit) hit.click(); });
        if (m.two && seen.n % 4 === 0) await page.evaluate(() => { const hit = [...document.querySelectorAll('[data-card-footer] button')].filter((x) => !x.disabled).find((x) => /攻撃終わり/.test(x.innerText)); if (hit) hit.click(); });
        await page.waitForTimeout(140);
      }
      if (!best) throw new Error('札の出る場面が無かった'); fs.writeFileSync(path.join(OUT, `three-${size}.png`), best.buf); console.log(`three-${size}: ${seen.n}場面 いちばん大きい重なり ${seen.over}px・はみ出し ${seen.cut}px / 撮った場面 ${JSON.stringify(best.m)}`); };
    // 顔つきの大きい台詞・相手の技の説明・「したこと」の札を、自分の番に3つとも必ず出して、重なりとはみ出しを測る。
    //   画面の中の状態(84 の bubble・action・turnSummary)へ直に入れる。st の5つ後ろが bubble、その後ろに並ぶ順番は +10 が action・+13 が turnSummary(84 の useState の並び。変わったら NG で分かる)
    go.cutline = async () => { await go.me(); let worst = 0, n = 0;
      for (const [no, line] of [['028', 'よっしゃ！ この調子でいこ！'], ['087', 'まだまだこれからだよ！ 次はもっとすごいの見せちゃうからね、覚悟しててよ！'], ['030', 'よっしゃ！']]) for (const cut of [true, false]) {
        const put = await page.evaluate(([no, text, cut]) => { const el = document.querySelector('[data-card-stage]'); let f = el[Object.keys(el).find((k) => k.startsWith('__reactFiber'))]; while (f && !(typeof f.type === 'function' && f.memoizedState && f.memoizedState.next)) f = f.return;
          const hs = []; for (let h = f.memoizedState; h; h = h.next) hs.push(h); const b = hs.findIndex((h) => h.queue && h.memoizedState && Array.isArray(h.memoizedState.players) && 'turn' in h.memoizedState) + 5; if (b < 5) return '対戦の状態が無い'; const k = Date.now();
          if (!hs[b + 10].queue || !hs[b + 13].queue) return '状態の並びが変わった';
          hs[b + 10].queue.dispatch({ key: `a-${k}`, cards: [no], who: 'ゴーレム', side: 'foe' }); hs[b + 13].queue.dispatch({ key: `s-${k}`, turn: 1, lines: ['ゴーレムの「クロー投げ」', 'モッチーに5ダメージ', '番を終えた'] }); hs[b].queue.dispatch({ text, key: `t-${k}`, face: 'normal', cut }); return ''; }, [no, line, cut]);
        if (put) throw new Error(put);
        await page.waitForTimeout(500); const m = await page.evaluate(() => { const box = (q) => { const e = document.querySelector(q); if (!e || getComputedStyle(e).visibility === 'hidden' || !e.getClientRects().length) return null; const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(), b = e.getBoundingClientRect(); return { top: Math.min(b.top, r.top), bottom: Math.max(b.bottom, r.bottom) }; };
          const st = document.querySelector('[data-card-stage]').getBoundingClientRect(); const all = [box('[data-card-bubble]'), box('[data-card-log]:not([data-card-log-empty])'), box('[data-card-turn-summary-chip]')]; const on = all.filter(Boolean);
          return { on: all.map((x) => (x ? 1 : 0)).join(''), over: Math.round(Math.max(0, ...on.flatMap((x, i) => on.slice(i + 1).map((y) => Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top))), ...on.map((x) => x.bottom - st.bottom))), fit: document.querySelector('[data-card-stage]').dataset.cardStageFit, text: !!document.querySelector('[data-card-live-foe-text]'), stage: Math.round(st.height) }; });
        n += 1; worst = Math.max(worst, m.over); await page.screenshot({ path: path.join(OUT, `cutline-${no}-${cut ? 'big' : 'small'}-${size}.png`) }); console.log(`cutline-${size} ${no} ${cut ? '大きい台詞' : '小さい台詞'} ${JSON.stringify(m)}`); }
      if (!n || worst > 1) process.exitCode = 1; console.log(`${n && worst <= 1 ? 'OK' : 'NG'}: cutline-${size} ${n}場面 いちばん大きい重なり・はみ出し ${worst}px`); };
    go.won = async () => { await go.win(); for (let i = 0; i < 4 && await page.$('[data-player-rank-up-fx]'); i++) { await page.evaluate(() => document.querySelector('[data-player-rank-up-fx]')?.click()); await page.waitForTimeout(500); } };
    for (const n of ONLY) if (go[n]) { try { await go[n](); if (n !== 'touch' && n !== 'foe2' && n !== 'three' && n !== 'cutline') await shot(n); } catch (e) { console.log(`NG: ${n}-${size} まで進めない ${String(e.message).slice(0, 160)}`); process.exitCode = 1; break; } }
    if (errs.length) console.log(`${size} エラー: ${[...new Set(errs)].slice(0, 3).join(' / ')}`);
  };
  if (argv.includes('--weight')) { await weight(browser, server, ONLY); await browser.close(); server.close(); return; }
  const r = await Promise.allSettled(opt('--sizes', 'tate,s320,yoko').split(',').map(one));
  r.forEach((x) => { if (x.status === 'rejected') { console.log('NG:', x.reason.message.slice(0, 300)); process.exitCode = 1; } });
  await browser.close(); server.close();
})();
