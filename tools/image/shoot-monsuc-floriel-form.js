#!/usr/bin/env node
// モンサクの大会の試合で、フロリエルが「待機中は変身前・攻撃のときだけ変身後」になっているかを撮る(2026-12-20 社長・本編は #10355)。
//   node tools/image/shoot-monsuc-floriel-form.js --out <フォルダ> [--sizes 390x844,844x390,320x568]
// 【出す物】 <染め>-idle-<大きさ>.jpg(待機・変身前)/ <染め>-attack-<大きさ>.jpg(自分の技の番・変身後)
//   dyed … 変身後をモンサクの6部位まで染めた子(変身前の色は持たない) / plain … 染めていない子
// 保存データは撮るブラウザの中だけ。試合はオートで進め、Supabase へは送らない
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', '.')), PORT = Number(argOf('--port', 8986));
const SIZES = String(argOf('--sizes', '390x844,844x390,320x568')).split(',').map((s) => s.split('x').map(Number));
fs.mkdirSync(OUT, { recursive: true });
const AFTER6 = ['custom:24:50:46@95', 'custom:169:34:97@70', 'custom:176:65:46@83', 'custom:160:23:96@73', 'custom:348:81:92@91', 'custom:37:22:100@87'];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const jpg = (f) => { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-q:v', '4', f.replace(/\.png$/, '.jpg')]); fs.unlinkSync(f); };

(async () => {
  const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
  await new Promise((r) => server.listen(PORT, r));
  const exe = '/opt/pw-browsers/chromium';
  const browser = await chromium.launch(fs.existsSync(exe) ? { executablePath: exe } : {});
  const report = [], errs = [];
  for (const [W, H] of SIZES) for (const who of ['dyed', 'plain']) {
    const tag = `${W}x${H}`;
    const page = await browser.newPage({ viewport: { width: W, height: H } });
    page.on('pageerror', (e) => errs.push(`${tag} ${who} ${String(e).slice(0, 200)}`));
    await page.route(/supabase\.co/, (r) => r.abort());
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof MonsucCupShow === 'function' && typeof MsaStage === 'function', null, { timeout: 90000 });
    await page.addScriptTag({ url: '/monster-hero/data/monhero-success-regulars.js' });
    await page.addScriptTag({ url: '/monster-hero/data/monhero-success.js' });
    await page.waitForTimeout(1000);
    await page.evaluate(([colors]) => {
      Object.keys(Audio_.fgSe).forEach((k) => { Audio_.fgSe[k] = () => {}; });
      const SUC = MONHERO_SUCCESS.create({ calc: MASMON_CALC, apt: AMG_APT, init: AMG_INIT, atkNames: HERO_ATK_NAMES, techs: ASSISTANT_MASMON_TECHS, monsters: ALL_PLAYER_MONSTERS, regulars: MONSUC_REGULARS, cupNames: MONSUC_REGULAR_CUPS });
      const s = JSON.parse(JSON.stringify(SUC.newRun({ id: 'floriel-form-shot', species: 'Floriel', aid: 'mua', rivals: [{ name: 'こんこ', species: 'Kyubi', stats: { life: 455, pow: 472, wise: 180, hit: 341, eva: 260, tough: 498 } }] })));
      s.stats = { life: 412, pow: 506, wise: 433, hit: 380, eva: 198, tough: 441 }; s.turn = 24;
      if (colors) s.colors = colors;
      s.battle = { kind: 'cup', id: 'middle:4:spring:3', sys: 'spring', star: 3, rival: { name: 'こんこ' }, round: 0 };
      const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99999'; document.body.appendChild(d);
      ReactDOM.createRoot(d).render(React.createElement(MonsucCupShow, { suc: SUC, s, me: { name: 'ハナ', ...(colors ? { colors } : {}) }, startAt: 'match', settle: () => ({}), onRematch() {}, onNext() {}, onClose() {} }));
    }, [who === 'dyed' ? AFTER6 : null]);
    await page.waitForSelector('[data-msa-stage]', { timeout: 30000 });
    await page.waitForTimeout(3500); // 試合の入り
    await page.evaluate(() => { const b = document.querySelector('[data-msa-ctl="manual"]'); if (b) b.click(); });
    const got = {};
    for (let i = 0; i < 900 && !(got.idle && got.attack); i++) {
      const st = await page.evaluate(() => {
        const plate = document.querySelector('.msa-plate.A'), fx = document.querySelector('[data-skill-fx], [data-msa-floriel]');
        const anyPlate = document.querySelector('.msa-plate'), intro = document.querySelector('[data-msa-intro]');
        return { attack: !!(plate && fx), idle: !anyPlate && !intro, end: !!document.querySelector('[data-msc-end]') };
      });
      if (st.end) break;
      if (st.attack && !got.attack) { await page.waitForTimeout(550); const f = path.join(OUT, `${who}-attack-${tag}.png`); await page.screenshot({ path: f }); jpg(f); got.attack = 1; }
      else if (st.idle && !got.idle) { const f = path.join(OUT, `${who}-idle-${tag}.png`); await page.screenshot({ path: f }); jpg(f); got.idle = 1; }
      await page.waitForTimeout(60);
    }
    report.push(`${tag} ${who}: 待機 ${got.idle ? '撮った' : 'なし'} / 攻撃 ${got.attack ? '撮った' : 'なし'}`);
    await page.close();
  }
  await browser.close(); server.close();
  console.log(report.join('\n'));
  console.log(errs.length ? `画面のエラー ${errs.length} 件\n${errs.join('\n')}` : '画面のエラー 0 件');
})();
