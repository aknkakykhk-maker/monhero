#!/usr/bin/env node
// レイドボスの技の絵(71-screen-battle.jsx の RAID_FX_SKILLS)を、技ごとに「溜め → 放つ → 当たる → 残り」の4つの時刻で止めて撮り、1枚に並べる。
//   ゲームのページを開き、戦闘と同じ並び(上に敵の丸枠・下に味方の枠3つ)の上で、本物の TacticsEnemyStageFx を動かす。
//   時刻は document.getAnimations() を止めて合わせる(実際の時間を待たない)。音は鳴らさない
//
//   node tools/battle/raid-fx-shots.js [santa] [--w 390,320] [--tag v2]   (--tag を付けると <敵>-<幅>-<tag>.jpg に書く。前の止め絵を上書きしない)
//   出力: docs/progress/raid-fx/<敵>-<幅>.jpg。最後の行に OK/NG(実行時エラー・絵が1枚も出ない技があれば NG)
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'docs/progress/raid-fx');
const PORT = 8971;
const args = process.argv.slice(2);
const motion = args.find((a, i) => !a.startsWith('--') && !['--w', '--tag'].includes(args[i - 1])) || 'santa';
const tag = (() => { const i = args.indexOf('--tag'); return i >= 0 && args[i + 1] ? `-${args[i + 1]}` : ''; })();
const widths = (() => { const i = args.indexOf('--w'); return (i >= 0 ? args[i + 1] : '390,320').split(',').map(Number).filter(Boolean); })();
const SKILLS = { santa: ['normal', 'sweep', 'rush', 'pierce', 'special', 'allout', 'roar', 'charge'] };
const ENEMY_ID = { santa: 'Santa', jack: 'Jack', pumpkin: 'Pumpkin' };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が無い'); process.exit(0); }
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let ng = 0;
  try {
    fs.mkdirSync(OUT, { recursive: true });
    for (const w of widths) {
      const h = w === 320 ? 568 : 844;
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => typeof TacticsEnemyStageFx === 'function' && typeof RAID_FX_SKILLS === 'object', null, { timeout: 60000 });
      // 戦闘と同じ並びの台を作る(上に敵・下に味方の枠3つ)。ゲームの画面の上に重ねる
      await page.evaluate((bossImg) => {
        const stage = document.createElement('div');
        stage.id = 'rfx-stage';
        stage.style.cssText = 'position:fixed;inset:0;z-index:60000;background:radial-gradient(circle at 50% 30%,#2a1b4a,#0b0a1a 70%);';
        stage.innerHTML = `<div data-enemy-ring data-moo-stage style="position:absolute;left:50%;top:30%;width:min(52vw,220px);height:min(52vw,220px);transform:translate(-50%,-50%);border-radius:50%;border:4px solid #a855f7;background:#0008 url('${bossImg}') center/contain no-repeat"></div>
          <div data-tactics-look style="position:absolute;left:0;right:0;bottom:12%;display:flex;justify-content:center;gap:8px">
          ${[0, 1, 2].map((i) => `<div data-slot-index="${i}" style="width:28vw;max-width:120px;aspect-ratio:3/4;border-radius:12px;border:2px solid #fbbf24;background:#1e293b"></div>`).join('')}</div>`;
        document.body.appendChild(stage);
        window.__rfxRoot = ReactDOM.createRoot(document.createElement('div'));
      }, await page.evaluate(() => (typeof RAID_XMAS_BOSS_IMG !== 'undefined' ? RAID_XMAS_BOSS_IMG : '')));
      const rows = [];
      for (const skill of SKILLS[motion] || []) {
        const info = await page.evaluate(([motion, enemyId, skill]) => {
          const ms = tacticsEnemyMotionMs(enemyId, skill, 900) || 900;
          const hit = tacticsEnemyHitFrac(enemyId, skill);
          window.__rfxRoot.render(React.createElement(TacticsEnemyStageFx, { fx: { kind: 'moo', skill, targets: [1], ms }, motion, isMoo: true, enemyId, skillLabel: (RAID_XMAS_SKILL_NAMES || {})[skill] || skill }));
          return { ms, hit };
        }, [motion, ENEMY_ID[motion], skill]);
        await page.waitForTimeout(400);
        await page.evaluate(() => document.getAnimations().forEach((a) => a.pause()));
        const times = [Math.max(0.12, info.hit - 0.3), Math.max(0.02, info.hit - 0.1), info.hit + 0.06, info.hit + 0.22].map((f) => Math.round(info.ms * f));
        const cells = [];
        let seen = 0;
        for (const t of times) {
          const n = await page.evaluate((t) => {
            document.getAnimations().forEach((a) => { try { a.currentTime = t; } catch (e) {} });
            return [...document.querySelectorAll('[data-rfx]')].filter((el) => Number(getComputedStyle(el).opacity) > 0.05).length;
          }, t);
          seen += n;
          await page.waitForTimeout(60);
          cells.push({ t, b64: (await page.screenshot({ type: 'jpeg', quality: 72 })).toString('base64') });
        }
        if (!seen) { ng++; console.log(`NG: ${w}px ${skill} で絵が1枚も見えない`); }
        rows.push({ skill, cells });
        await page.evaluate(() => window.__rfxRoot.render(null));
        await page.waitForTimeout(80);
      }
      if (errors.length) { ng++; console.log(`NG: 実行時エラー ${errors.slice(0, 3).join(' / ')}`); }
      // 1枚に並べる(行 = 技、列 = 時刻)
      const cw = Math.min(200, w / 2);
      const sheet = await ctx.newPage();
      await sheet.setViewportSize({ width: Math.round(cw * 4 + 90), height: 400 });
      await sheet.setContent(`<body style="margin:0;background:#0b1020;color:#e2e8f0;font-family:sans-serif">${rows.map((r) => `<div style="display:flex;align-items:center;border-top:1px solid #334155"><div style="width:84px;padding:4px;font-size:13px;font-weight:700">${r.skill}</div>${r.cells.map((c, k) => `<div style="width:${cw}px;text-align:center"><img src="data:image/jpeg;base64,${c.b64}" style="width:${cw - 4}px;display:block;margin:2px auto"><div style="font-size:11px;color:#94a3b8">${['溜め', '放つ', '当たる', '残り'][k]} ${c.t}ms</div></div>`).join('')}</div>`).join('')}</body>`);
      await sheet.waitForTimeout(300);
      const file = path.join(OUT, `${motion}-${w}${tag}.jpg`);
      await sheet.screenshot({ path: file, fullPage: true, type: 'jpeg', quality: 70 });
      console.log(`止め絵: ${path.relative(ROOT, file)}`);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(ng ? `NG ${ng} 件` : 'OK');
  process.exit(ng ? 1 : 0);
})();
