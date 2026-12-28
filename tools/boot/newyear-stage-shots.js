#!/usr/bin/env node
// お正月のお話の立ち絵を、行を選んで撮り、「透けていないか」を画素で確かめる(2026-12-28・社長「話していない助手が透けて見える」)。
//   node tools/boot/newyear-stage-shots.js [--dir <置き場>] [--size yoko,tate,s320] [--lines 1,5,40] [--scale 2] [--all]
// 見方: 同じ場面を、背景を赤・緑に替えて撮り比べる。立ち絵の中身(まわりを除いた所)の色が背景で変われば、透けている
//   人が替わった直後(0・60・120ミリ秒)も同じに見る。--all は全部の行で、顔が画面の外・台詞の板の下に入っていないかも見る
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require('./quiet-boot-seed'), { passBoot } = require('./pass-boot');
const ROOT = path.resolve(__dirname, '..', '..'), args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const DIR = opt('--dir', ''), LINES = opt('--lines', '3,9,24,40,55').split(',').map(Number), ALL = args.includes('--all');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml' };
const SIZES = { tate: [390, 844], yoko: [844, 390], s320: [320, 568], t553: [375, 553], t664: [390, 664], y340: [844, 340], y568: [568, 320] };
let bad = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || detail === '' ? '' : ` — ${detail}`}`); if (!ok) bad++; };
(async () => {
  const { chromium } = require('playwright');
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  if (DIR) fs.mkdirSync(DIR, { recursive: true });
  const one = async (size) => {
    const [w, h] = SIZES[size], ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: Number(opt('--scale', 1)), serviceWorkers: 'block' });
    await ctx.route((u) => u.hostname !== 'localhost', (r) => r.abort());
    await ctx.addInitScript(() => {
      const off = Date.parse('2027-01-01T09:00:00+09:00') - Date.now(), RD = Date;
      window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } };
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua'); put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Mocchi']);
      ['mh_onboarded', 'mh_intro_done', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_first_battle_done_v1', 'mh_rhythm_tutorial_seen_v1'].forEach((k) => put(k, true));
    });
    await ctx.addInitScript(seeds.eventStorySeed({ except: ['newyear_2027'] })); await ctx.addInitScript(seeds.oneTimeNoticeSeed()); await ctx.addInitScript(seeds.updateNoticeSeed());
    const page = await ctx.newPage();
    try {
      await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'commit' }); await passBoot(page, { timeout: 90000 });
      await page.locator('[data-event-story="newyear_2027"]').waitFor({ timeout: 40000 }); await page.waitForTimeout(900);
      const step = () => page.evaluate(() => { const b = document.querySelector('[data-event-story] [data-newyear-line]'); if (b) b.click(); });
      const probe = async () => {
        // 立ち絵の上に重なっている物の濃さ(親も含めて opacity が 1 でない物が無いか)と、背景を替えた2枚の差
        const op = await page.evaluate(() => [...document.querySelectorAll('.nyo-stand img')].map((e) => { let o = 1; for (let x = e; x; x = x.parentElement) o *= Number(getComputedStyle(x).opacity); return [e.dataset.newyearStand, o, getComputedStyle(e).filter]; }));
        return op;
      };
      const seen = new Set(), ng = [], faces = [];
      const last = ALL ? 90 : Math.max(...LINES);
      for (let i = 0; i <= last && await page.locator('[data-event-story="newyear_2027"]').count(); i++) {
        if (ALL || LINES.includes(i)) {
          const quick = await probe(); for (const [who, o] of quick) if (o < 1) ng.push(`${i}行目 ${who} 替わった直後の濃さ ${o}`);
          await page.waitForTimeout(ALL ? 40 : 450);
          if (LINES.includes(i)) {
            if (DIR) await page.screenshot({ path: path.join(DIR, `${size}-line${String(i).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 90 });
            const px = async (c) => { await page.evaluate((col) => { let s = document.getElementById('nyo-probe'); if (!s) { s = document.createElement('style'); s.id = 'nyo-probe'; document.head.appendChild(s); } s.textContent = `.nyo-bg{background:${col}!important}.nyo-bg::after{display:none}.nyo-stand img{animation:none!important;transition:none!important}`; }, c); await page.waitForTimeout(80); return (await page.screenshot({ type: 'png', scale: 'css' })).toString('base64'); };
            const a = await px('#f00'), b = await px('#0f0'), c0 = await px('#00f'); await page.evaluate(() => { document.getElementById('nyo-probe').textContent = ''; });
            // 背景で色が変わる度合い(0=透けない・1=何も無い)を立ち絵の胸もとで測る
            const r = await page.evaluate(async ([A, B, C]) => { const load = async (s) => { const im = new Image(); im.src = `data:image/png;base64,${s}`; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); return x; }; const p = [await load(A), await load(B), await load(C)], out = [];
              for (const e of document.querySelectorAll('.nyo-stand img')) { const q = e.getBoundingClientRect(), S = document.querySelector('.nyo-stand').getBoundingClientRect(); let n = 0, sum = 0, max = 0; for (let y = Math.max(q.top, S.top) + 4; y < Math.min(q.bottom, S.bottom, innerHeight); y += 3) for (let x = Math.max(0, q.left + q.width * .4); x < Math.min(innerWidth, q.left + q.width * .6); x += 3) { const [u, v] = p.map((k) => k.getImageData(x, y, 1, 1).data); const t = Math.max(Math.abs(u[0] - v[0]), Math.abs(u[1] - v[1])) / 255; if (t < .9) { n++; sum += t; max = Math.max(max, t); } } out.push([e.dataset.newyearStand, e.className, n ? Math.round(sum / n * 1000) / 1000 : -1]); } return out; }, [a, b, c0]);
            console.log(`${size} ${i}行目`, JSON.stringify(quick), '透け', JSON.stringify(r)); for (const [who, cls, t] of r) if (t > .03) ng.push(`${i}行目 ${who}${cls ? '(話している)' : ''} 透け ${t}`);
          }
          if (ALL) { const cut = await page.evaluate(() => { const b = document.querySelector('[data-newyear-line]'), r = b.getBoundingClientRect(), p = b.querySelector('p').getBoundingClientRect(); return r.bottom > innerHeight + 1 || r.top < innerHeight * .3 || p.top < r.top - 1 || p.bottom > r.bottom + 1 || p.right > r.right + 1; }); if (cut) ng.push(`${i}行目 台詞の箱が切れる・大きすぎる`);
            const f = await page.evaluate(() => { const B = document.querySelector('.nyo-say').getBoundingClientRect(), S = document.querySelector('.nyo-stand'); if (!S) return []; return [...S.querySelectorAll('img')].map((e) => { const r = e.getBoundingClientRect(), who = e.dataset.newyearStand, ex = e.src.replace(/.*_([a-z]+)\.\w+$/, '$1'); if (who === 'dra') return [who, ex, r.top + r.height * .52, r.left + r.width / 2, B.top]; const m = ASSISTANT_FIGURE_MARKS.newyear[who], q = { ...m, ...((m.by || {})[ex] || {}) }; return [who, ex, r.top + r.height * q.eye / q.h, r.left + r.width * q.cx / q.w, B.top]; }); });
            for (const [who, ex, y, x, top] of f) { faces.push([i, who, ex, Math.round(x), Math.round(y)]); if (y < 20 || y > top - 26 || x < 20 || x > w - 20) ng.push(`${i}行目 ${who} ${ex} 顔が外 ${Math.round(x)},${Math.round(y)}`); } }
        }
        await step(); await page.waitForTimeout(ALL ? 30 : 60);
      }
      check(`${size} 立ち絵が透けない・顔が隠れない`, ng.length === 0, ng.slice(0, 8).join(' / '));
      if (ALL) { const by = {}; for (const [, who, ex, , y] of faces) (by[who] = by[who] || {})[ex] = y; console.log(size, '目の高さ', JSON.stringify(by)); }
    } catch (e) { check(`${size} 動く`, false, String(e.message).slice(0, 300)); } finally { await ctx.close(); }
  };
  await Promise.all(opt('--size', 'yoko,tate').split(',').map(one));
  await browser.close(); server.closeAllConnections(); server.close(); process.exitCode = bad ? 1 : 0;
})();
