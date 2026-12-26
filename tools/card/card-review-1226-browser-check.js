// MFバトルカード: 2026-12-26 の点検の見た目(本物の画面を HOME から開いて測る)
//   ① 横 844×390: 新しいデッキを組む画面で、絞り込みの「技など全部」が、左の列を動かさなくても見えて押せる(前は全部隠れていた)
//   ② 縦 320×568・390×844・横 844×390: 練習試合のあいだ、みゅあの吹き出しとドラの説明の窓が重ならない
//
//   node tools/card/card-review-1226-browser-check.js [--shots <出力フォルダ>]   (先に node tools/build.js)
const http = require('http'); const path = require('path'); const fs = require('fs');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..', '..');
const quiet = require(path.join(root, 'tools/boot/quiet-boot-seed'));
const at = process.argv.indexOf('--shots'); const OUT = at < 0 ? '' : path.resolve(process.argv[at + 1]);
const SIZES = [[844, 390], [390, 844], [320, 568]];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
let ng = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) ng += 1; };
const seed = `(()=>{if(sessionStorage.getItem('__s'))return;sessionStorage.setItem('__s','1');const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
put('mh_breeder_name','テスト');put('mh_breeder_icon','Mocchi');put('mh_onboarded',true);put('mh_tutorial_seen_v1',true);put('mh_battle_tutorial_seen_v1',true);put('mh_battle_tutorial_guide_shown_v1',true);put('mh_rhythm_tutorial_seen_v1',true);
put('mh_inherited_unique_level_compensation_v1',true);put('mh_inherited_unique_level_compensation_pending_v1',false);put('mh_card_starter_v1',{kit:'powerful',at:1});put('mh_card_tutorial_v1',{done:true,rewarded:100,at:1});put('mh_time_of_day_v1',{mood:'off',clock:'off',format:'24h'});put('mh_card_first_glow_v1',true);
put('mh_card_collection_v1',{'C-001':1,'C-003':1,'C-005':1,'C-006':1,'026':3,'027':3,'029':3,'033':3,'059':3,'061':3,'106':3});localStorage.setItem('mh_debug_unlocked_v1','1');})()`;

const openTop = async (page) => {
  await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), null, { timeout: 60000 });
  for (let i = 0; i < 120; i++) {
    const done = await page.evaluate(() => {
      if (document.querySelector('[data-card-top="top"]')) return true;
      const pd = (b) => b && b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      pd([...document.querySelectorAll('button')].find((b) => b.textContent.includes('TAP TO START'))); pd(document.querySelector('button[aria-label="トップ画面へ進む"]'));
      const c = [...document.querySelectorAll('button')].find((x) => /^(確認|受け取る|閉じる|OK|スキップ)$/.test((x.innerText || '').trim())); if (c) { c.click(); return false; }
      const h = document.querySelector('[data-home-card-battle]'); if (h && !document.querySelector('[role="dialog"]')) h.click(); return false;
    });
    if (done) return;
    await page.waitForTimeout(400);
  }
  throw new Error('カードのトップまで進めませんでした');
};

// 窓どうしの重なり(px)と、いまの段
const probe = () => {
  const box = (q) => { const e = document.querySelector(q); if (!e || getComputedStyle(e).visibility === 'hidden') return null; const r = e.getBoundingClientRect(); return r.width ? r : null; };
  const a = box('[data-card-bubble]'), b = box('[data-card-tutor]');
  const battle = document.querySelector('[data-card-battle]');
  return { stage: (document.querySelector('[data-card-tutor]') || { getAttribute: () => '' }).getAttribute('data-card-tutor') || '', mode: battle ? battle.getAttribute('data-card-mode') : '', done: !!document.querySelector('[data-card-top="result"]'),
    bubble: a ? document.querySelector('[data-card-bubble]').innerText.replace(/\s+/g, ' ').slice(0, 30) : '', tutor: !!b, short: a ? [...document.querySelectorAll('[data-card-bubble] span')].some((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow === 'ellipsis') : false,
    pill: (() => { const m = document.querySelector('[data-card-stage]'); if (!a || !m) return 0; const t = [...m.querySelectorAll('*')].filter((e) => !e.closest('[data-card-bubble]') && e.textContent.trim() !== 'VS' /* うしろのうすい飾り */ && [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && e.getClientRects().length); return Math.round(Math.max(0, ...t.map((e) => { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(); return Math.min(a.bottom, q.bottom) - Math.max(a.top, q.top); }))); })(),
    over: a && b ? Math.round(Math.min(Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top), Math.min(a.right, b.right) - Math.max(a.left, b.left))) : 0,
    cut: a ? Math.round(Math.max(0, -a.left, a.right - innerWidth, -a.top, a.bottom - innerHeight)) : 0 };
};

const tutorial = async (page, tag) => {
  await page.evaluate(() => document.querySelector('[data-card-rules-open]').click());
  await page.waitForSelector('[data-card-tutorial-again]');
  await page.evaluate(() => document.querySelector('[data-card-tutorial-again]').click());
  await page.waitForSelector('[data-card-battle]', { timeout: 20000 });
  const seen = {}; const pills = {}; const short = new Set(); const stages = new Set(); let end = false; let shotAt = '';
  const press = (what) => page.evaluate((w) => { // 光っている物だけを押す
    const click = (e) => { if (e && !e.disabled) { e.click(); return true; } return false; };
    if (w === 'next') return click(document.querySelector('[data-card-tutor-next]'));
    if (w === 'button') return click([...document.querySelectorAll('[data-card-footer] button')].find((b) => /animate-pulse/.test(b.className) && !b.disabled));
    return false;
  }, what);
  const hand = (name) => page.locator('[data-card-hand-card]').filter({ hasText: name }).first();
  const t0 = Date.now(); let last = 0;
  while (Date.now() - t0 < 90000 && !end) {
    const p = await page.evaluate(probe);
    if (p.done) { end = true; break; }
    if (p.stage) stages.add(p.stage);
    if (p.short) short.add(p.bubble);
    if (p.bubble) {
      const k = p.bubble; seen[k] = Math.max(seen[k] || 0, p.over);
      if (OUT && !shotAt && /山札、なんか/.test(k)) { await page.waitForTimeout(500); shotAt = k; await page.screenshot({ path: path.join(OUT, `tutor-${tag}.png`) }); }
    }
    if (p.pill > 1 && tag === '320x568') pills[p.bubble] = p.pill;
    if (p.cut > 1) check(`② ${tag}: 吹き出しが画面から出ない`, false, `${p.bubble} ${p.cut}px`);
    if (Date.now() - last > 350 && !p.bubble) {
      last = Date.now();
      if (!await press('next') && !await press('button')) {
        try {
          if (p.stage === 'guard' && p.mode === 'guard') await hand('ステップ').tap({ timeout: 600 });
          else if (p.stage === 'guts' && p.mode === 'guts') { await hand('キック').tap({ timeout: 600 }); await hand('チョップ').tap({ timeout: 600 }); }
          else if (p.stage === 'attack' && p.mode === 'attack') { if (!await page.locator('[data-card-mon].ring-rose-400').count()) await hand('パンチ').tap({ timeout: 600 }); await page.locator('[data-card-mon].ring-rose-400').first().tap({ timeout: 600 }); }
        } catch (_) { /* まだ押せない(演出の途中)。次の回で押す */ }
      }
    }
    await page.waitForTimeout(90);
  }
  check(`② ${tag}: 練習試合を最後まで進められる`, end, `見た段 ${stages.size}`);
  const bad = Object.entries(seen).filter(([, v]) => v > 0);
  if (tag === '320x568') check(`② ${tag}: みゅあの台詞が「…」で切れない`, !short.size, [...short].join(' / '));
  check(`② ${tag}: みゅあの吹き出しが、まんなかの字に重ならない`, !Object.keys(pills).length, JSON.stringify(pills));
  check(`② ${tag}: みゅあの吹き出しとドラの説明の窓が重ならない(台詞 ${Object.keys(seen).length}個)`, Object.keys(seen).length >= 6 && !bad.length, bad.map(([k, v]) => `「${k}」${v}px`).join(' / '));
};

const deckEdit = async (page, tag) => {
  await page.evaluate(() => document.querySelector('[data-card-decks]').click());
  await page.waitForSelector('[data-card-deck-new]');
  await page.evaluate(() => document.querySelector('[data-card-deck-new]').click());
  await page.waitForSelector('[data-card-deck-tile]');
  await page.waitForTimeout(700);
  if (OUT) await page.screenshot({ path: path.join(OUT, `deck-${tag}.png`) });
  const r = await page.evaluate(() => {
    const seen = (e) => { const b = e.getBoundingClientRect(); return [[.5, .1], [.5, .9], [.1, .5], [.9, .5], [.5, .5]].map(([x, y]) => [b.left + b.width * x, b.top + b.height * y]).every(([x, y]) => { const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t)); }); };
    const all = [...document.querySelectorAll('[data-card-deck-chips] button')];
    const save = document.querySelector('[data-card-deck-save]');
    return { all: all.length, hidden: all.filter((e) => !seen(e)).map((e) => e.innerText.trim()), tech: seen(document.querySelector('[data-card-deck-filter="all"]')), save: seen(save) };
  });
  return r;
};

(async () => {
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const server = http.createServer((req, res) => {
    const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const run = async ([width, height]) => {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: OUT ? 2 : 1, hasTouch: true });
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.route(/supabase\.co\//, (r) => r.abort());
    await page.addInitScript(seed); await page.addInitScript(quiet.quietBootSeed ? quiet.quietBootSeed() : quiet.eventStorySeed()); await page.addInitScript(quiet.updateNoticeSeed());
    const tag = `${width}x${height}`;
    try {
      await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
      await openTop(page);
      await tutorial(page, tag);
      if (await page.locator('[data-card-top="result"]').count()) await page.getByRole('button', { name: 'トップへ' }).first().click();
      await page.waitForSelector('[data-card-top="top"]');
      const d = await deckEdit(page, tag);
      console.log(`   ${tag} 新しいデッキ: 見えていない絞り込み ${d.hidden.length}/${d.all}(${d.hidden.join('・')})`);
      check(`① ${tag}: 「保存する」が見えて押せる`, d.save);
      if (width > height) {
        check(`① ${tag}: 「技など全部」が、左の列を動かさなくても見えて押せる`, d.tech);
        check(`① ${tag}: 絞り込みは「防御」まで10個見えている`, d.all - d.hidden.length >= 10, `見えていない: ${d.hidden.join('・')}`);
        const lastChip = page.locator('[data-card-deck-chips] button').last();
        await lastChip.scrollIntoViewIfNeeded(); await lastChip.tap({ timeout: 3000 });
        check(`① ${tag}: 残りの絞り込みも、左の列を送れば押せる`, await lastChip.evaluate((e) => /bg-amber-300/.test(e.className)));
        await page.locator('[data-card-deck-bar="closed"]').tap(); await page.waitForTimeout(300);
        check(`① ${tag}: 名前と3体の欄は、押せば開く`, await page.locator('[data-card-deck-name]').isVisible());
      }
    } catch (e) { if (OUT) await page.screenshot({ path: path.join(OUT, `error-${tag}.png`) }); check(`${tag}: 最後まで測れた`, false, e.message.slice(0, 200)); }
    check(`${tag}: 画面のエラーなし`, !errs.length, errs[0] || '');
    await ctx.close();
  };
  await Promise.all(SIZES.map(run));
  await browser.close(); server.close();
  console.log(ng ? `\n${ng}件のNGがあります` : '\nすべてOK');
  process.exit(ng ? 1 : 0);
})();
