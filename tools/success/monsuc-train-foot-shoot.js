#!/usr/bin/env node
// モンサクのトレーニングを選ぶ画面の下の列(判子の札 + 橙の板・台帳 r1205-044)を、みゅあ・きき・あつの3人ぶん撮る。2026-12-05 クラフト
//   幅 390×844 と 320×568 で、助手ごとの見た目が入(β3 の育成と同じ)の画面を開き、札を入れる前と入れたあとを撮る。
//   あわせて測る: 下の列の押す物が 44px 以上・字が枠からはみ出さない・横にはみ出さない・「ON」の字が無い・ページのエラーが出ない
//   node tools/success/monsuc-train-foot-shoot.js      SHOT_DIR=<フォルダ> で置き場(既定は一時フォルダ)
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = process.env.SHOT_DIR || path.join(require('os').tmpdir(), 'monsuc-train-foot');
let chromium;
try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので撮れません'); process.exit(0); }
const { quietBootSeed, updateNoticeSeed } = require(path.resolve(__dirname, '..', 'boot', 'quiet-boot-seed'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok || process.env.VERBOSE) console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

// 途中の育成(芯の newRun。みゅあ・ききは声援・一撃の印、あつはアレンジの印)
const makeRun = async (aid) => {
  /* global msxLoad, msxSuc */
  await msxLoad();
  const SUC = msxSuc.SUC;
  const team = ['Tiger', 'Undine', 'Golem', 'Pixie', 'Suezo', 'Kyubi'].filter((x) => SUC.speciesList.includes(x)).map((species) => ({ kind: 'base', species }));
  const s = SUC.newRun({ id: `foot-${aid}`, species: 'Mocchi', aid, team, aidBondLv: 4, carry: ['dango'], bag: { juice: 1 }, aidSkill3: aid !== 'atsu', atsuArrange3: aid === 'atsu' });
  s.turn = 8; s.hp = s.hpMax; s.stress = 20; if (s.ax3 && aid === 'mua') s.ax3.e = 6;
  return { v: 1, id: s.id, s, nick: 'もちまる', colors: [], from: { base: 'Mocchi' }, items: ['juice'], used: 0, phase: 'main', out: null, log: [], startAt: 1 };
};

(async () => {
  const server = await new Promise((r) => { const s = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => r(s)); });
  const port = server.address().port;
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  fs.mkdirSync(OUT, { recursive: true });
  try {
    for (const [w, h] of [[390, 844], [320, 568]]) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
      page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
      await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (r) => r.abort());
      await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed());
      await page.addInitScript(() => {
        const seen = {}; ['open', 'firstend', 'start', 'scn', 'prep', 'team', 'bring', 'turn', 'train', 'result', 'rest', 'shugyo', 'cup', 'rank', 'meal', 'match', 'rematch', 'event', 'awake', 'retire'].forEach((k) => { seen[k] = 1; });
        try { localStorage.setItem('mh_monsuc_beta_v1', JSON.stringify({ v: 1, seen })); localStorage.setItem('mh_monsuc_dbg_kiki_v1', '1'); localStorage.setItem('mh_monsuc_dbg_aidlook_v1', '1'); } catch (_) {}
      });
      await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
      await page.waitForFunction(() => typeof MonheroSuccessScreen === 'function' && typeof msxLoad === 'function', undefined, { timeout: 90000 });
      for (const aid of ['mua', 'kiki', 'atsu']) {
        await page.evaluate(async ({ aid, mk }) => {
          // eslint-disable-next-line no-new-func
          const make = new Function(`return (${mk})`)();
          if (window.__msxRoot) { window.__msxRoot.unmount(); window.__msxRoot = null; }
          const run = await make(aid); localStorage.setItem(MSX_KEYS.run, JSON.stringify(run)); // eslint-disable-line no-undef
          const el = document.getElementById('msx-shot') || Object.assign(document.createElement('div'), { id: 'msx-shot' });
          document.body.appendChild(el);
          window.__msxRoot = ReactDOM.createRoot(el);
          window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4, debug: true }));
        }, { aid, mk: makeRun.toString() });
        await page.waitForSelector('[data-msx-view="home"]', { timeout: 30000 });
        const clickRe = (src) => page.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('.msx button')].find((x) => r.test(x.innerText || '') && !x.disabled); if (b) b.click(); return !!b; }, src);
        await clickRe('続きから'); await page.waitForTimeout(700);
        for (let i = 0; i < 6 && !(await page.$('.msx .v-tr')); i++) { await clickRe('トレーニング'); await page.waitForTimeout(500); await clickRe('^(?:次へ|とばす|OK|閉じる)'); }
        await page.waitForTimeout(400);
        const tag = `${aid}-${w}`;
        const measure = () => page.evaluate(() => {
          const bs = [...document.querySelectorAll('.msx .v-ft button')].filter((b) => b.getBoundingClientRect().width > 0);
          const txt = [...document.querySelectorAll('.msx .v-ft .mhg-tag-text>b, .msx .v-ft .mhg-tag-text>small, .msx .v-ft .mhg-plate>span')];
          return { n: bs.length, hs: bs.map((b) => Math.round(b.getBoundingClientRect().height)), ws: bs.map((b) => Math.round(b.getBoundingClientRect().width)), clip: txt.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.innerText),
            wide: document.documentElement.scrollWidth > innerWidth + 1, on: bs.some((b) => /\bON\b/.test(b.innerText)), plate: bs.some((b) => b.classList.contains('mhg-plate')), tag: bs.some((b) => b.classList.contains('mhg-tag')), text: bs.map((b) => b.innerText.replace(/\s+/g, ' ')) };
        });
        let m = await measure();
        check(`${tag}: 判子の札と橙の板が出る`, m.plate && m.tag && m.n === 2, JSON.stringify(m.text));
        check(`${tag}: 押す物は 44px 以上`, m.hs.every((x) => x >= 44), m.hs.join(','));
        check(`${tag}: 字が枠からはみ出さない`, m.clip.length === 0, m.clip.join(' / '));
        check(`${tag}: 横にはみ出さない・「ON」の字が無い`, !m.wide && !m.on);
        await page.screenshot({ path: path.join(OUT, `foot-${tag}-1off.jpg`), quality: 82 });
        // 入れたあと(みゅあ・ききは札を押す。あつは札から3つ選んで決める)
        if (!(await page.$(aid === 'atsu' ? '[data-msx-aidx-btn="atsu"]' : `[data-msx-ax-toggle="${aid}"]`))) { check(`${tag}: 入れる札がある`, false); continue; } // 直す前の画面(みゅあ・ききは枠の丸いボタン)を撮るときはここまで
        if (aid === 'atsu') {
          await page.click('[data-msx-aidx-btn="atsu"]'); await page.waitForTimeout(300);
          for (const k of ['wise', 'hit', 'pow']) await page.click(`[data-msx-arr-stat="${k}"]`);
          await page.click('[data-msx-arr-ok]'); await page.waitForTimeout(400);
        } else {
          await page.click(`[data-msx-ax-toggle="${aid}"]`); await page.waitForTimeout(400);
        }
        m = await measure();
        const pressed = await page.evaluate(() => { const t = document.querySelector('.msx .v-ft .mhg-tag'); return t ? t.getAttribute('aria-pressed') : null; });
        check(`${tag}: 入れると判子が押される`, pressed === 'true', String(pressed));
        check(`${tag}: 入れたあとも字が枠からはみ出さない`, m.clip.length === 0, m.clip.join(' / '));
        await page.screenshot({ path: path.join(OUT, `foot-${tag}-2on.jpg`), quality: 82 });
      }
      await page.close();
    }
  } finally { await browser.close(); server.close(); }
  check('ページのエラーが出ない', errors.length === 0, errors.slice(0, 2).join(' / '));
  console.log(`止め絵 → ${OUT}`);
  console.log(failed ? `NG monsuc-train-foot-shoot: ${failed} 件` : 'OK monsuc-train-foot-shoot: 3人 × 2つの幅で、下の列は判子の札と橙の板・44px 以上・はみ出し無し');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
