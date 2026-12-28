#!/usr/bin/env node
// お正月のおみくじの紙 21番を、本物の画面で1枚ずつ確かめる(2026-12-28・社長 r1226-391)。
//   node tools/boot/newyear-omikuji-paper-check.js            … 縦390・横844・縦320・背の低い縦の画面6つと横6つ・横667・横568 と、🔄横(端末は縦のまま絵を回す)の2つ
//   SHOT_DIR=<置き場> [SIZES=tate,yoko] [NOS=8,14] [SCALE=2] … 写真も残す
// 見るもの: ①21番とも、その番号の歌・意味・10項目が全部出ている ②字が紙の外へ出ない・切れない③番号が無い・知らない値は、その運勢の1番目
//   ④字の大きさ(歌16以上・項目と意味13以上) ⑤バフの表の6行が、横では送らずに見える。外の網は全部切る
const http = require('http'), path = require('path'), fs = require('fs'), vm = require('vm');
const seeds = require('./quiet-boot-seed'), { passBoot } = require('./pass-boot');
const ROOT = path.resolve(__dirname, '..', '..'), DIR = process.env.SHOT_DIR || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml' };
const SIZES = { tate: [390, 844], yoko: [844, 390], s320: [320, 568], t553: [375, 553], t667: [375, 667], t640: [360, 640], t664: [390, 664], t740: [430, 740], t760: [360, 760], y340: [844, 340], y667s: [667, 331], y812s: [812, 331], y640: [640, 360], y620: [620, 340], y661: [661, 340], y667: [667, 375], y568: [568, 320], rot390: [390, 844], rot320: [320, 568] }; // rot … モンヒロビートの「🔄 横」
const A = fs.readFileSync(path.join(ROOT, 'monster-hero/data/assistants.js'), 'utf8'), src = A.slice(A.indexOf('const NEWYEAR_2027_SHRINE'), A.indexOf('const EVENT_REPLAYS = ['));
const { PAPERS, ITEMS } = vm.runInNewContext(`${src};({PAPERS:NEWYEAR_2027_PAPERS,ITEMS:NEWYEAR_2027_PAPER_ITEMS})`);
const plain = (s) => s.replace(/\{(.+?)\|(.+?)\}/g, '$1');
let bad = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || detail === '' ? '' : ` — ${detail}`}`); if (!ok) bad++; };
(async () => {
  // 文の形: 7つの運勢 × 3枚・10項目・同じ言葉なし
  const all = Object.values(PAPERS), words = all.flatMap((p) => p.items);
  check('21番・10項目ずつ・項目は全部ちがう言葉', all.length === 21 && all.every((p) => p.poem.length === 5 && p.items.length === ITEMS.length) && new Set(words).size === 210);
  check('運勢ごとに3枚(番号は7つおき)', Object.entries(PAPERS).every(([n, p]) => PAPERS[((n - 1) % 7) + 1].fortune === p.fortune));
  const { chromium } = require('playwright');
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  if (DIR) fs.mkdirSync(DIR, { recursive: true });
  const nos = process.env.NOS ? process.env.NOS.split(',').map(Number) : Object.keys(PAPERS).map(Number);
  const one = async (size) => {
    const [w, h] = SIZES[size], ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: Number(process.env.SCALE || 1), serviceWorkers: 'block' });
    await ctx.route((u) => u.hostname !== 'localhost', (r) => r.abort());
    await ctx.addInitScript(() => {
      const off = Date.parse('2027-01-02T09:00:00+09:00') - Date.now(), RD = Date;
      window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } };
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua'); put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Mocchi']);
      ['mh_onboarded', 'mh_intro_done', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_first_battle_done_v1', 'mh_rhythm_tutorial_seen_v1'].forEach((k) => put(k, true));
      put('mh_newyear_2027_v1', { fortune: 'daikichi', at: 1, sent: [] }); // 番号が無い
    });
    await ctx.addInitScript(seeds.eventStorySeed()); await ctx.addInitScript(seeds.oneTimeNoticeSeed()); await ctx.addInitScript(seeds.updateNoticeSeed());
    const page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)));
    try {
      await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'commit' }); await passBoot(page, { timeout: 90000 });
      // この箱に日本語の明朝が無いと、縦書きの送りが無い中国語の書体になって漢字が重なる(本物の端末では起きない)。日本語の書体を先に当てる
      await page.addStyleTag({ content: '.nyo-slip{font-family:"Noto Serif CJK JP","IPAGothic",serif!important}' });
      await page.locator('[data-home-newyear]').first().click({ timeout: 40000 }); await page.locator('[data-newyear-paper-again]').click(); await page.locator('[data-newyear-paper-all]').waitFor(); await page.waitForTimeout(1200);
      const rot = size.startsWith('rot'); if (rot) { await page.evaluate(() => RHYTHM_VIEW_ROTATION.set(90)); await page.waitForTimeout(700); }
      const now = () => page.locator('[data-newyear-paper-no]').getAttribute('data-newyear-paper-no');
      check(`${size} ③番号が無い時は1番目`, (await now()) === '1', await now());
      await page.evaluate(() => setNewyearSaved({ fortune: 'kyo', no: 7, at: 1 })); await page.waitForTimeout(80); check(`${size} ③ほかの運勢の番号は1番目`, (await now()) === '6', await now());
      let scroll = 0; const ng = [];
      for (const no of nos) {
        const p = PAPERS[no]; await page.evaluate(([f, n]) => setNewyearSaved({ fortune: f, no: n, at: 1 }), [p.fortune, no]); await page.waitForTimeout(60);
        const r = await page.evaluate(() => {
          const rot = RHYTHM_VIEW_ROTATION.active(), R = (e) => (rot ? RHYTHM_VIEW_ROTATION.rectOf(e) : e.getBoundingClientRect());
          const box = document.querySelector('.nyo-slip-in'), slip = R(document.querySelector('.nyo-slip')), W = rot ? innerHeight : innerWidth, H = rot ? innerWidth : innerHeight, out = []; box.scrollTop = 0;
          const say = R(document.querySelector('.nyo-say')), B = R(box), long = box.scrollHeight - box.clientHeight;
          if (slip.left < 0 || slip.right > W || slip.top < 0 || slip.bottom > say.top + 1) out.push(`紙が画面の外 ${JSON.stringify([slip.left, slip.top, slip.right, slip.bottom].map(Math.round))}`);
          if (box.scrollWidth > box.clientWidth + 1) out.push(`横にあふれる ${box.scrollWidth - box.clientWidth}`);
          if (W > H && long > 1) out.push(`縦にあふれる ${long}`);
          const parts = [...box.querySelectorAll('.nyo-no,.nyo-luck,.nyo-shrine,.nyo-poem li,.nyo-poem p,.nyo-lots li')].map((e) => ({ e, r: R(e) }));
          for (const { e, r } of parts) { if (r.left < B.left - 1 || r.right > B.right + 1 || r.top < B.top - 1 || r.bottom > B.bottom + Math.max(0, long) + 1) out.push(`外: ${e.textContent.slice(0, 10)}`); if (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2) out.push(`切れ: ${e.textContent.slice(0, 10)}`); }
          // 重なり(番号・運勢・神社・歌・意味・項目)
          const big = ['.nyo-no', '.nyo-luck', '.nyo-shrine', '.nyo-poem ol', '.nyo-poem p', '.nyo-lots'].map((s) => [s, R(box.querySelector(s))]);
          big.forEach(([a, x], i) => big.slice(i + 1).forEach(([b, y]) => { if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1) out.push(`重なり ${a} ${b}`); }));
          const px = (s) => parseFloat(getComputedStyle(box.querySelector(s)).fontSize); if (px('.nyo-poem ol') < 16 || px('.nyo-poem p') < 13 || px('.nyo-lots') < 13) out.push('字が小さい');
          const cut = document.querySelector('.nyo-slip-in').cloneNode(true); cut.querySelectorAll('rt').forEach((x) => x.remove());
          return { out: [...new Set(out)], long, poem: [...cut.querySelectorAll('.nyo-poem li')].map((x) => x.textContent), mean: cut.querySelector('.nyo-poem p').textContent, items: [...cut.querySelectorAll('.nyo-lots li')].map((x) => [x.children[0].textContent, x.children[1].textContent]), no: document.querySelector('[data-newyear-paper-no]').dataset.newyearPaperNo };
        });
        scroll = Math.max(scroll, r.long);
        if (r.no !== String(no) || r.poem.join('/') !== p.poem.map(plain).join('/') || r.mean !== p.mean || JSON.stringify(r.items) !== JSON.stringify(p.items.map((v, i) => [ITEMS[i], v]))) r.out.push('文がデータと違う');
        if (r.out.length) ng.push(`${no}番 ${r.out.join('・')}`);
        if (DIR) await page.screenshot({ path: path.join(DIR, `${size}-${String(no).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 90 });
      }
      check(`${size} ①②④ ${nos.length}枚とも、文が全部出て、はみ出さない(紙の中の送り ${scroll}px)`, ng.length === 0, ng.slice(0, 6).join(' / '));
      check(`${size} 送らずに全部見える`, scroll <= 1, scroll);
      // ⑤ バフの表
      await page.evaluate(() => setNewyearSaved({ fortune: 'daikichi', no: 1, at: 1 })); await page.locator('[data-newyear-next]').dispatchEvent('click'); await page.locator('[data-newyear-buffs]').waitFor(); await page.waitForTimeout(150);
      const measure = () => page.evaluate(() => { const rot = RHYTHM_VIEW_ROTATION.active(), R = (e) => (rot ? RHYTHM_VIEW_ROTATION.rectOf(e) : e.getBoundingClientRect()), P = R(document.querySelector('.nyo-buffs')), rows = [...document.querySelectorAll('[data-newyear-buff]')].map(R); const els = [...document.querySelectorAll('[data-newyear-buff]')], over = els.filter((e) => e.scrollHeight > e.clientHeight + 1 || [...e.querySelectorAll('strong,span,em')].some((x) => { const a = R(x), c = R(e); return a.bottom > c.bottom + 1 || a.right > c.right + 1; }) || R(e.querySelector('em')).left < R(e.querySelector('strong')).left + 20).map((e) => e.dataset.newyearBuff), hit = rows.some((a, i) => rows.slice(i + 1).some((c) => Math.min(a.right, c.right) - Math.max(a.left, c.left) > 1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 1)); return { over, hit, seen: rows.filter((r) => r.top >= P.top - 1 && r.bottom <= P.bottom + 1 && r.left >= P.left - 1 && r.right <= P.right + 1).length, rows: rows.length }; });
      const b = await measure();
      check(`${size} ⑤バフの表は6行・字が重ならない・送らずに見える`, b.rows === 6 && !b.over.length && !b.hit && b.seen === 6, JSON.stringify(b)); if (DIR) await page.screenshot({ path: path.join(DIR, `${size}-buffs.jpg`), type: 'jpeg', quality: 90 });
      // 端末や CI で書体の行の高さがちがっても、行からはみ出さない(1.55倍・1.75倍。背の低い画面では、表の中を送ってよい)
      const tall = []; for (const lh of [1.55, 1.75]) { await page.evaluate((v) => { let s = document.getElementById('nyo-lh'); if (!s) { s = document.createElement('style'); s.id = 'nyo-lh'; document.head.appendChild(s); } s.textContent = `.nyo-buffs strong,.nyo-buffs span,.nyo-buffs em{line-height:${v}!important}`; }, lh); await page.waitForTimeout(60); const m = await measure(); if (m.over.length || m.hit) tall.push(`${lh}倍 ${m.over.join('・')}${m.hit ? ' 重なり' : ''}`); }
      check(`${size} ⑤行の高い書体でも、バフの表の字が行からはみ出さない`, tall.length === 0, tall.join(' / '));
      // 字の幅が広い書体(DejaVu Sans)で説明の行が増えても、はみ出さず6行とも見える。CI の書体に近く、手元では出ずに CI でだけ落ちるのを防ぐ(2026-12-28)
      await page.evaluate(() => { document.getElementById('nyo-lh').textContent = '.nyo,.nyo *{font-family:"DejaVu Sans",sans-serif!important}'; }); await page.waitForTimeout(80); const wide = await measure();
      check(`${size} ⑤字の幅が広い書体でも、バフの表がはみ出さず6行とも見える`, !wide.over.length && !wide.hit && wide.seen === 6, JSON.stringify(wide));
      check(`${size} 画面のエラーが無い`, errors.length === 0, errors.join(' / '));
    } catch (e) { check(`${size} 通しで動く`, false, String(e.message).slice(0, 300)); if (DIR) await page.screenshot({ path: path.join(DIR, `${size}-stop.jpg`), type: 'jpeg' }).catch(() => {}); } finally { await ctx.close(); }
  };
  const sizes = (process.env.SIZES || 'tate,yoko,s320,t553,t640,t667,t664,t740,t760,y340,y667s,y812s,y640,y620,y661,y667,y568,rot390,rot320').split(','); await Promise.all([0, 1, 2, 3].map(async (k) => { for (let i = k; i < sizes.length; i += 4) await one(sizes[i]); }));
  await browser.close(); server.closeAllConnections(); server.close();
  console.log(bad ? `NG ${bad}件` : 'お正月のおみくじの紙は全部 OK'); process.exitCode = bad ? 1 : 0;
})();
