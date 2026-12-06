#!/usr/bin/env node
// r1206-017 技の評価(S− S S+)と技の型の止め絵(前・後 / 幅 390・320)
//   node tools/success/monsuc-tech-habit-shoot.js <出力先> [前の版を置いたフォルダ]
//   フォルダを渡すとそこ(git worktree などで置いた前の版)を配って撮る。無ければこのリポジトリ
//   撮るもの: ① モンサクの試合の技の札(案A・2列×2段)② 技の一覧の窓 ③ マスモンボックスの詳細の技の欄(モッチーの「もっさま」)
//   字のはみ出し(札・一覧の行)も数えて NG を出す
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const OUT = path.resolve(process.argv[2] || 'shots');
const ROOT = path.resolve(process.argv[3] || path.join(__dirname, '..', '..'));
const TOOLS = path.join(__dirname, '..');
let chromium, sharp;
try { ({ chromium } = require(path.join(TOOLS, 'node_modules', 'playwright'))); sharp = require(path.join(TOOLS, 'node_modules', 'sharp')); } catch (e) { console.log('SKIP: playwright か sharp が無い'); process.exit(0); }
const { quietBootSeed, updateNoticeSeed } = require(path.join(TOOLS, 'boot', 'quiet-boot-seed'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const PORT = 8000 + Math.floor(Math.random() * 900);
let failed = 0;
const check = (name, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${d ? ` — ${d}` : ''}`); if (!ok) failed++; };
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await new Promise((r) => { const s = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  const save = async (buf, name) => { await sharp(buf).webp({ quality: 82 }).toFile(path.join(OUT, `${name}.webp`)); };
  try {
    for (const W of [390, 320]) {
      const page = await browser.newPage({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2 });
      page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
      await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed());
      await page.addInitScript(() => { try {
        localStorage.setItem('mh_unlocked_monsters', JSON.stringify(['Mocchi']));
        localStorage.setItem('mh_monsuc_beta_v1', JSON.stringify({ v: 1, seen: { open: 1, firstend: 1, prep: 1, turn: 1, train: 1, result: 1, rest: 1, shugyo: 1, cup: 1, match: 1, rematch: 1, event: 1, awake: 1, retire: 1 } }));
        localStorage.setItem('mh_monsuc_box_v1', JSON.stringify({ v: 1, cap: 100, memory: [], mons: [{ id: 'shot0', species: 'Mocchi', nick: 'モチ', lv: 30, gen: 1, rank: 'A', power: 4100, gt: 1,
          st: { life: 700, pow: 800, wise: 700, hit: 600, eva: 500, tough: 600 }, techs: ['sk-0411', 'sk-0412', 'sk-0416', 'sk-0414', 'sk-0413'], mast: [], loy: 80, pop: 40, endAt: Date.now(), coach: 'mua', scn: 'hero' }] }));
      } catch (e) {} });
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
      await page.waitForFunction(() => typeof MsaDistCards === 'function' && typeof ASSISTANT_MASMON_TECHS === 'object' && typeof MonheroSuccessScreen === 'function', undefined, { timeout: 90000 });
      // ①② 技の札と一覧: モッチーの技(技表の数字そのまま。命中は技表の補正から出した目安)
      await page.evaluate(() => {
        const pick = ['sk-0411', 'sk-0412', 'sk-0416', 'sk-0414', 'sk-0413'];
        const list = ASSISTANT_MASMON_TECHS.species.Mocchi.filter((t) => pick.includes(t.id)).map((t) => ({ id: t.id, name: t.name, kind: t.kind, dist: t.dist, guts: t.guts,
          hit: 60, ...(t.moveTo != null ? { moveTo: t.moveTo } : {}), base: { power: t.power, hit: t.hit, gd: t.gd, crit: t.crit, ...(t.habit ? { habit: t.habit } : {}) } }));
        const el = Object.assign(document.createElement('div'), { id: 'shot-cards' }); el.style.cssText = 'position:fixed;inset:0;z-index:9000;background:#141029;padding:10px;overflow:auto';
        document.body.appendChild(el);
        const rep = [list.find((t) => t.dist.includes(0))?.id, 'sk-0412', 'sk-0411', 'sk-0414'];
        ReactDOM.createRoot(el).render(React.createElement('div', { style: { color: '#fff', fontWeight: 700 } },
          React.createElement('div', { style: { fontSize: 12, margin: '0 0 6px' } }, 'モンサクの試合の技のカード'),
          React.createElement(MsaDistCards, { list, rep, dist: 1, guts: 99, look: 'a', dataSide: 'A' })));
        window.__shotList = list;
      });
      await page.waitForTimeout(900);
      const over = await page.evaluate(() => [...document.querySelectorAll('#shot-cards [data-msa-dc-card]')].filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => c.textContent.slice(0, 12)));
      check(`${W}: 技のカードから字がはみ出さない`, over.length === 0, over.join(' / '));
      await save(await page.locator('#shot-cards').screenshot(), `cards-${W}`);
      await page.evaluate(() => { const el = Object.assign(document.createElement('div'), { id: 'shot-sheet' }); document.body.appendChild(el); ReactDOM.createRoot(el).render(React.createElement(MsaTechSheet, { title: '技の一覧', list: window.__shotList, d: null, dist: 1, onClose: () => {} })); });
      await page.waitForTimeout(600);
      const over2 = await page.evaluate(() => [...document.querySelectorAll('[data-msa-sheet-row]')].filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => c.textContent.slice(0, 12)));
      check(`${W}: 技の一覧の行から字がはみ出さない`, over2.length === 0, over2.join(' / '));
      await save(await page.locator('[data-msa-sheet]').screenshot(), `sheet-${W}`);
      await page.evaluate(() => { document.getElementById('shot-cards').remove(); document.querySelectorAll('[data-msa-sheet]').forEach((x) => x.remove()); });
      // ③ マスモンボックスの詳細の技の欄
      await page.evaluate(() => { const el = Object.assign(document.createElement('div'), { id: 'msx-shot' }); document.body.appendChild(el); ReactDOM.createRoot(el).render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4, startView: 'box' })); });
      const click = async (sel) => { try { await page.waitForSelector(sel, { timeout: 30000 }); } catch (e) { return false; } await page.click(sel); await page.waitForTimeout(400); return true; };
      const s1 = await click('[data-msx-mm-open-list]'); const s2 = s1 && await click('[data-msx-r3-boxmon="shot0"]'); const s3 = s2 && await click('[data-msx-detail] [data-msx-tech="sk-0412"]');
      const ok = s1 && s2 && s3;
      check(`${W}: 詳細でもっさまを開ける`, ok, JSON.stringify({ s1, s2, s3 }));
      if (ok) {
        await page.evaluate(() => { const td = document.querySelector('.msx-md-td'); if (td) td.scrollIntoView({ block: 'start' }); });
        await page.waitForTimeout(300);
        const tdOver = await page.evaluate(() => { const td = document.querySelector('.msx-md-td'); if (!td) return ['欄が無い']; const w = td.getBoundingClientRect(); return [...td.querySelectorAll('.msx-md-kv')].filter((r) => r.getBoundingClientRect().right > w.right + 1 || r.scrollWidth > r.clientWidth + 1).map((r) => r.textContent.slice(0, 10)); });
        check(`${W}: 技の詳しい欄の字がはみ出さない`, tdOver.length === 0, tdOver.join(' / '));
        await save(await page.screenshot(), `detail-${W}`);
      }
      await page.close();
    }
    check('ページのエラーが出ない', errors.length === 0, errors.slice(0, 2).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed} 件 NG` : 'すべてOK');
  process.exit(failed ? 1 : 0);
})();
