#!/usr/bin/env node
// イッサ博士の歌のお話「自動アンコール発表会 ～ネジは1本～」(r1207-033・社長「アイコンで全身はほぼ見えないから画面に出して」)の
// 全身の立ち絵(issa の storyFigure)を、回想(プロフィール → イベント回想 → 曲のお話 → イッサ博士の歌)から開いて確かめる。
//   node tools/mode/neji-story-figure-check.js            … 確かめるだけ
//   SHOT_DIR=<フォルダ> node tools/mode/neji-story-figure-check.js … 止め絵も残す
//   NO_CHECK=1 … 直す前(main)の撮影用。数えずに撮るだけ / ONLY=w320,land … 画面を絞る / ONLY_SHOTS=yahho,dra … 行を絞る
//   見ること(320×568・390×844・横 844×390): 博士の行で全身の絵が出て、上で切れず、台詞の窓・場面の説明の札と重ならない。
//   ほかの人の行では暗く残る。夜の時計塔を出たら消える。共有の合計(Supabase)は空の返事にしてある
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
let PORT = 0; // 空いているポートを使う(幅を分けて同時に回すため)
// CI では幅ごとに別の台で回す。手で打つときは全部
const parts = require('../ci/parts').pick(['w320', 'w390', 'land']);
const SHOT_DIR = process.env.SHOT_DIR ? path.resolve(process.env.SHOT_DIR) : '';
const NO_CHECK = !!process.env.NO_CHECK;
let failed = 0;
const check = (name, ok, detail = '') => { if (NO_CHECK) return; console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => { PORT = s.address().port; r(s); }); });

// [行(0 始まり), 全身の絵: 'on'(話している)/'dim'(暗く残る)/'none', 名前]
const SHOTS = [
  [9, 'on', 'yahho'],
  [10, 'dim', 'dra'],
  [13, 'on', 'souchi'],
  [29, 'on', 'sannin'],
  [37, 'none', 'plaza'],
];
const VIEWS = [['w320', 320, 568], ['w390', 390, 844], ['land', 844, 390]].filter((v) => parts.includes(v[0])).filter((v) => !process.env.ONLY || process.env.ONLY.split(',').includes(v[0]));
const TITLE = 'ネジは1本';

(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { try { ({ chromium } = require('playwright')); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); } }
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
  try {
    for (const [vname, w, h] of VIEWS) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: vname !== 'tablet', deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.route(/supabase\.co|functions\/v1/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await page.addInitScript({ content: `(() => { const off = Date.parse('2026-12-07T18:00:00+09:00') - Date.now(); const RD = Date;
        class D extends RD { constructor(...a) { if (a.length === 0) super(RD.now() + off); else super(...a); } static now() { return RD.now() + off; } }
        D.parse = RD.parse; D.UTC = RD.UTC; window.Date = D; })();` });
      await page.addInitScript(() => {
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
        put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
        put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      });
      await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed());
      await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      for (let i = 0; i < 80; i++) {
        if (await page.locator('.mh-home-player').count()) break;
        await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {});
        await page.waitForTimeout(500);
      }
      const closeAll = async () => { for (let i = 0; i < 12; i++) { const c = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(受け取る|閉じる|OK|(?:分|わ)かった！?)$/.test((x.innerText || '').trim()) && !x.closest('[data-event-story]')); if (b) { b.click(); return true; } return false; }); if (!c) break; await page.waitForTimeout(400); } };
      await closeAll();
      for (const [step, fig, name] of SHOTS.filter((x) => !process.env.ONLY_SHOTS || process.env.ONLY_SHOTS.split(',').includes(x[2]))) { const title = TITLE;
        // 回想を開く(プロフィール → イベント回想 → クリスマスのまとまり → 話)
        await page.evaluate(() => document.querySelector('.mh-home-player')?.click());
        await page.waitForTimeout(900);
        // プロフィールの「思い出」の中に「イベント回想」がある(無ければそのまま押す)
        for (let k = 0; k < 2; k++) {
          const hit = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /イベント回想/.test(x.textContent || '')); if (b) { b.click(); return true; } return false; });
          if (hit) break;
          await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^思い出/.test((x.textContent || '').trim()))?.click());
          await page.waitForTimeout(600);
        }
        await page.waitForTimeout(700);
        // 曲のお話(ジャンル song)の一覧から、この話(neji_wa_ippon_story)を押す
        await page.evaluate(() => document.querySelector('[data-event-replay-genre="song"]')?.click());
        await page.waitForTimeout(400);
        const opened = await page.evaluate(() => { const b = document.querySelector('[data-event-replay-episode="neji_wa_ippon_story"]'); if (b) { b.click(); return true; } return false; });
        if (!opened && process.env.DEBUG) { console.log(await page.evaluate(() => [...document.querySelectorAll('button')].filter(b=>b.offsetParent).map(b => (b.getAttribute('data-event-replay-episode')||'')+':'+b.textContent.trim().slice(0, 20)).join(' | '))); await page.screenshot({ path: '/tmp/claude-0/s/436599228155/scratchpad/dbg.png' }); }
        if (!opened) { check(`${vname} ${name}: 回想から開ける`, false, title); continue; }
        await page.waitForTimeout(700);
        // 幕開けを飛ばし、行まで進める
        for (let i = 0; i < 1500; i++) {
          const cur = await page.evaluate(() => { const r = document.querySelector('[data-event-story]'); return r ? { step: Number(r.getAttribute('data-story-step')), opening: r.hasAttribute('data-story-opening') } : null; });
          if (!cur) break;
          if (!cur.opening && cur.step >= step) break;
          await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] [data-story-buttons] button')].find((x) => x.textContent.trim() === '次へ'); if (b) b.click(); else document.querySelector('[data-event-story] [data-story-sheet]')?.click(); });
          await page.waitForTimeout(60);
        }
        await page.waitForTimeout(1300);
        const st = await page.evaluate(() => {
          const r = document.querySelector('[data-event-story]'); if (!r) return null;
          const bgEl = r.querySelector('[data-story-bg]');
          const rect = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { t: b.top, b: b.bottom, l: b.left, r: b.right, w: b.width, h: b.height }; };
          const bgUrl = bgEl ? getComputedStyle(bgEl).getPropertyValue('--story-bg') : '';
          const figs = [...r.querySelectorAll('[data-story-figures] img')];
          const figBox = figs.map((im) => ({ ...rect(im), ok: im.complete && im.naturalWidth > 0 }));
          // 絵の中身の下端(object-contain の余白を除く)
          const figInner = figs.map((im) => { const b = im.getBoundingClientRect(); const s = Math.min(b.width / im.naturalWidth, b.height / im.naturalHeight) || 0; const ih = im.naturalHeight * s, iw = im.naturalWidth * s; return { top: b.top + (b.height - ih) / 2, bottom: b.top + (b.height + ih) / 2, left: b.left + (b.width - iw) / 2, right: b.left + (b.width + iw) / 2, h: ih }; });
          const dim = !!r.querySelector('[data-story-figures] [data-story-figure-dim]');
          const bubble = rect(r.querySelector('[data-story-guest-bubble]'));
          return { step: Number(r.getAttribute('data-story-step')), bgUrl, bg: rect(bgEl), sheet: rect(r.querySelector('[data-story-sheet]')), figs: figBox, figInner,
            face: !!r.querySelector('[data-story-speaker]'),
            faceImg: (() => { const im = r.querySelector('[data-story-speaker] img'); return im ? { src: im.getAttribute('src') || '', ok: im.complete && im.naturalWidth > 0 } : null; })(),
            row: [...r.querySelectorAll('[data-story-cast-member]')].map((x) => x.getAttribute('data-story-cast-member')), stage: !!r.querySelector('[data-story-stage]'), banner: rect(r.querySelector('[data-story-banner]')), dim, bubble };
        });
        const label = `${vname} ${name}(${step + 1}行目)`;
        if (!st) { check(`${label}: お話が開いている`, false); continue; }
        check(`${label}: 行まで進んだ`, st.step === step, String(st.step));
        check(`${label}: 窓が画面の中`, !!st.sheet && st.sheet.b <= h + 1 && st.sheet.t >= 0, JSON.stringify(st.sheet));
        if (fig === 'none') check(`${label}: 時計塔を出たら全身の絵は消える`, st.figs.length === 0);
        else {
          check(`${label}: 全身の絵が出る`, st.figs.length === 1 && st.figs[0].ok, JSON.stringify(st.figs));
          check(`${label}: ${fig === 'on' ? '話している間は明るい' : 'ほかの人の行では暗い'}`, st.dim === (fig === 'dim'));
          const fi = st.figInner[0] || { top: 0, bottom: 0, left: 0, right: 0 };
          check(`${label}: 全身の絵が上で切れない・横にはみ出さない`, fi.top >= -1 && fi.left >= -1 && fi.right <= w + 1, JSON.stringify(fi));
          const hit = (r) => r && !(fi.bottom <= r.t + 2 || fi.top >= r.b - 2 || fi.right <= r.l + 2 || fi.left >= r.r - 2);
          check(`${label}: 台詞の窓と重ならない`, !hit(st.sheet), `絵の下 ${Math.round(fi.bottom)} / 窓 ${Math.round(st.sheet.t)}`);
          check(`${label}: 場面の説明の札と重ならない`, !hit(st.banner), JSON.stringify(st.banner));
          check(`${label}: 上の段の吹き出しと重ならない`, !hit(st.bubble), JSON.stringify(st.bubble));
        }
        if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, `${vname}-${name}.png`) });
        // 閉じる(スキップ → 終わりの札を閉じる)
        for (let i = 0; i < 20; i++) {
          const gone = await page.evaluate(() => { const r = document.querySelector('[data-event-story]'); if (!r) return true; const b = [...r.querySelectorAll('button')].find((x) => /^(スキップ|閉じる|とじる)$/.test(x.textContent.trim())); if (b) b.click(); else r.click(); return false; });
          if (gone) break;
          await page.waitForTimeout(500);
        }
        await page.waitForTimeout(400);
        await page.evaluate(() => { document.querySelector('[data-event-replay-back]')?.click(); });
        await page.waitForTimeout(200);
        await page.evaluate(() => { document.querySelector('[data-event-replay-genre-back]')?.click(); });
        await page.keyboard.press('Escape').catch(() => {});
        await closeAll();
        await page.waitForTimeout(300);
      }
      check(`${vname}: ページのエラーが無い`, errors.length === 0, errors.slice(0, 2).join(' | '));
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `NG ${failed} 件` : 'OK: ネジは1本のお話の博士の全身の絵');
  process.exit(failed ? 1 : 0);
})();
