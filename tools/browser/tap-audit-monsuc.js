#!/usr/bin/env node
// タップの点検のモンサク版(2026-12-05)。HOME からの道筋では届かない育成の途中の画面
// (育成のホーム・トレーニング・結果)を、育成の途中の状態を作って開き、tap-audit.js と同じ点検をかける。
//   node tools/browser/tap-audit-monsuc.js            iPhone 13 / iPhone SE
// 結果: tools/out/tap-audit/monsuc/summary.md(git に入らない)
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'));
const { quietBootSeed, updateNoticeSeed } = require(path.join(ROOT, 'tools', 'boot', 'quiet-boot-seed'));
const { PAGE_TOOLS, auditScene, findings } = require('./tap-audit');
const OUT = path.join(ROOT, 'tools', 'out', 'tap-audit', 'monsuc');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };

// 途中の育成(monsuc-atsu-disciple-browser-check.js の makeRun を、印なしの みゅあ で)
const makeRun = async (aid) => {
  /* global msxLoad, msxSuc */
  await msxLoad();
  const SUC = msxSuc.SUC;
  const team = ['Tiger', 'Undine', 'Golem', 'Pixie', 'Suezo', 'Kyubi'].filter((x) => SUC.speciesList.includes(x)).map((species) => ({ kind: 'base', species }));
  let s = SUC.newRun({ id: `tap-${aid}`, species: 'Mocchi', aid, team, aidBondLv: 4, carry: ['dango'], bag: { juice: 1 } });
  let guard = 0;
  while (s.turn < 9 && !s.over && guard++ < 200) {
    const v = SUC.peek(s);
    let a;
    if (v.can.includes('cond')) a = { kind: 'cond' };
    else if (v.can.includes('retry')) a = { kind: 'retry' };
    else if (s.hp < s.hpMax * 0.45) a = { kind: 'rest' };
    else { const keys = Object.keys(v.cards).filter((k) => k.startsWith('train:')); keys.sort((x, y) => (v.cards[y].mult - v.cards[x].mult)); a = { kind: 'train', stat: v.cards[keys[0]].stat }; }
    s = SUC.act(s, a).state;
    if (SUC.peek(s).issa) s = SUC.issa(s, 'none').state;
    s = SUC.endTurn(s).state;
    let g2 = 0; while (s.battle && g2++ < 5) { const opp = SUC.opponents(s); s = SUC.settle(s, opp.map(() => true)).state; }
  }
  s = { ...s, hp: Math.round(s.hpMax * 0.92) };
  return { v: 1, id: s.id, s, nick: 'もちまる', colors: [], from: { base: 'Mocchi' }, items: ['juice'], used: 0, phase: 'main', out: null, log: [], startAt: 1 };
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await new Promise((r) => { const sv = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); sv.listen(0, () => r(sv)); });
  const port = server.address().port;
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const per = [];
  try {
    for (const dev of ['iPhone 13', 'iPhone SE']) {
      const ctx = await browser.newContext({ ...playwright.devices[dev], locale: 'ja-JP', timezoneId: 'Asia/Tokyo' });
      const page = await ctx.newPage();
      await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (r) => r.abort());
      await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed());
      await page.addInitScript(() => { try { localStorage.setItem('mh_monsuc_beta_v1', JSON.stringify({ v: 1, seen: { open: 1, firstend: 1, prep: 1, team: 1, bring: 1, turn: 1, train: 1, result: 1, rest: 1, shugyo: 1, cup: 1, match: 1, rematch: 1, event: 1 } })); } catch (e) {} });
      await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
      await page.waitForFunction(() => typeof MonheroSuccessScreen === 'function' && typeof msxLoad === 'function', undefined, { timeout: 90000 });
      const s = { page, wait: (ms) => page.waitForTimeout(ms) };
      const tapText = async (src) => { const p = await page.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('.msx button')].find((x) => r.test((x.innerText || '').replace(/\s+/g, ' ')) && !x.disabled && x.getClientRects().length); if (!b) return null; b.scrollIntoView({ block: 'center' }); const q = b.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; }, src); if (!p) return false; await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(800); return true; };
      const render = async () => {
        await page.evaluate(async ({ mk }) => {
          const make = new Function(`return (${mk})`)(); // eslint-disable-line no-new-func
          if (window.__msxRoot) { window.__msxRoot.unmount(); window.__msxRoot = null; }
          const run = await make('mua');
          localStorage.setItem(MSX_KEYS.run, JSON.stringify(run)); // eslint-disable-line no-undef
          const el = document.getElementById('msx-shot') || Object.assign(document.createElement('div'), { id: 'msx-shot' });
          document.body.appendChild(el);
          window.__msxRoot = ReactDOM.createRoot(el);
          window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4 }));
        }, { mk: makeRun.toString() });
        await page.waitForSelector('[data-msx-view="home"]', { timeout: 30000 });
        await page.waitForTimeout(500);
        return true;
      };
      const scenes = [
        { id: 'monsuc-run-home', area: 'モンサク', name: '育成のホーム(続きから)', reopen: async () => render() },
        { id: 'monsuc-run-main', area: 'モンサク', name: '育成の毎ターンの画面', reopen: async () => (await render()) && tapText('続きから') },
        { id: 'monsuc-run-train', area: 'モンサク', name: 'トレーニングを選ぶ画面', reopen: async () => (await render()) && (await tapText('続きから')) && tapText('トレーニング') },
      ];
      const done = [];
      for (const sc of scenes) {
        const ok = await sc.reopen(s).catch(() => false);
        await page.screenshot({ path: path.join(OUT, `${sc.id}-${dev.replace(/\W+/g, '-')}.png`) }).catch(() => {});
        if (!ok) { findings.push({ device: dev, scene: sc.id, name: `${sc.area} / ${sc.name}`, kind: '開けなかった(指のタップで進めない)', pri: '中', label: '-', detail: '指のタップで場面まで進めなかった' }); continue; }
        await page.evaluate(PAGE_TOOLS);
        const r = await auditScene(s, dev, sc).catch((e) => ({ error: e.message }));
        done.push({ id: sc.id, ...r });
        console.log(`  ${dev} ${sc.id} ボタン${r.buttons || 0} 押した${r.tested || 0}${r.error ? ' ERR ' + r.error : ''}`);
      }
      per.push({ device: dev, done });
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  const order = { 高: 0, 中: 1, 低: 2 };
  findings.sort((a, b) => order[a.pri] - order[b.pri]);
  const lines = ['# タップの点検(モンサクの育成の途中)', '', '| 優先 | 端末 | 画面 | 起きること | ボタン | 中身 |', '|---|---|---|---|---|---|',
    ...findings.map((f) => `| ${f.pri} | ${f.device} | ${f.name} | ${f.kind} | ${String(f.label).replace(/\|/g, '／')} | ${f.detail.replace(/\|/g, '／')} |`)];
  fs.writeFileSync(path.join(OUT, 'summary.md'), lines.join('\n') + '\n');
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ per, findings }, null, 2));
  console.log(`見つけた物 ${findings.length} → ${path.relative(ROOT, path.join(OUT, 'summary.md'))}`);
})();
