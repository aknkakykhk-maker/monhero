#!/usr/bin/env node
// モンサクの試合の新しい画面(56-monsuc-boutview.jsx・印 monsucBoutNew)を本物のブラウザで開き、止め絵を撮って、字のはみ出し・押す場所の小ささ・読めない絵を見る。
//   node tools/success/monsuc-bout-view-shoot.js <出す先> [--old] [--size tate,yoko] [--scene pick,auto] [--dsf 2]
//   --old … 今までの試合の画面を、同じ場面で撮る(前後を並べるとき)
// 手番を選ぶ所・相手の番の途中・技の一覧・オート・決着を、縦390×844・縦320×568・横844×390・横568×320 で見る。何も保存しない
'use strict';
const fs = require('fs'); const path = require('path'); const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2); const opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const OUT = args[0] && !args[0].startsWith('--') ? path.resolve(args[0]) : ''; const OLD = args.includes('--old'); const DSF = Number(opt('--dsf', 1));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const SIZES = { tate: [390, 844], w320: [320, 568], yoko: [844, 390], small: [568, 320] };
// bg = 背景の選び / click = 撮る前に押す所 / after = 押してから待つ ms
const SCENES = {
  pick: { state: 'rival', bg: 'stadium' }, sheet: { state: 'rival', bg: 'arena', click: '[data-msa-dc="manual"] .now:not([disabled])', after: 300 },
  foe: { state: 'summit', bg: 'arena', click: '.mbv-ops button:nth-child(2),.msxm-row.r2 button', after: 1500 }, auto: { state: 'champ', bg: 'arena', ctl: 'auto', wait: 7000 },
  intro: { state: 'champ', bg: 'stadium', wait: 700, now: true }, win: { state: 'strong', bg: 'stadium', ctl: 'auto', skip: true }, lose: { state: 'weak', bg: 'arena', ctl: 'auto', skip: true },
  end: { state: 'rival', bg: 'arena', ctl: 'auto', skip: true },
};
const pick = (o, k) => String(opt(k, Object.keys(o).join(','))).split(',').filter((x) => o[x]);
const serve = () => new Promise((ok) => { const s = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); s.listen(0, () => ok(s)); });

/* global React, ReactDOM, MonsucCupShow, MONHERO_SUCCESS, MASMON_CALC, AMG_APT, AMG_INIT, ASSISTANT_MASMON_TECHS, MONSTER_TYPE_OF, ALL_PLAYER_MONSTERS, MONSUC_REGULARS, MONSUC_REGULAR_CUPS */
const mount = ({ sc, old }) => {
  window.__MSX_BOUT = !old;
  const SUC = MONHERO_SUCCESS.create({ calc: MASMON_CALC, apt: AMG_APT, init: AMG_INIT, techs: ASSISTANT_MASMON_TECHS, types: typeof MONSTER_TYPE_OF !== 'undefined' ? MONSTER_TYPE_OF : undefined, monsters: ALL_PLAYER_MONSTERS, regulars: MONSUC_REGULARS, cupNames: MONSUC_REGULAR_CUPS });
  let s = SUC.newRun({ id: `bv-${sc.state}`, species: sc.state === 'champ' ? 'KenshiMocchi' : 'Mocchi', aid: 'mua', items: {}, rivals: [{ name: 'こんこ', species: 'Kyubi', breeder: 'あつ', stats: { life: 455, pow: 472, wise: 180, hit: 341, eva: 260, tough: 498 } }] });
  s = JSON.parse(JSON.stringify(s)); s.stats = { life: 412, pow: 506, wise: 233, hit: 380, eva: 198, tough: 441 }; s.lv = 12; s.turn = 24; s.pop = 45;
  if (sc.state === 'rival') s.battle = { kind: 'cup', id: 'middle:4:spring:3', sys: 'spring', star: 3, rival: { name: 'こんこ' }, round: 0 };
  if (sc.state === 'champ') s.battle = { kind: 'cup', id: 'middle:4:str:2', sys: 'str', star: 2, rival: null, round: 0 };
  if (sc.state === 'summit') { s.turn = 44; s.special = true; s.battle = { kind: 'summit', round: 0 }; s.stats = { life: 812, pow: 906, wise: 433, hit: 780, eva: 598, tough: 841 }; }
  if (sc.state === 'strong' || sc.state === 'weak') { s.battle = { kind: 'cup', id: 'middle:4:str:2', sys: 'str', star: 2, rival: null, round: 0 }; const k = sc.state === 'strong' ? 900 : 60; s.stats = { life: k, pow: k, wise: k, hit: k, eva: k, tough: k }; }
  localStorage.setItem('mh_monsuc_arena_ctl_run_v1', JSON.stringify({ id: s.id, ctl: sc.ctl || 'manual' })); localStorage.setItem('mh_monsuc_arena_bg_v1', sc.bg);
  const div = document.createElement('div'); document.body.appendChild(div);
  ReactDOM.createRoot(div).render(React.createElement(MonsucCupShow, { suc: SUC, s, me: { name: sc.state === 'champ' ? 'けんしもちまる' : 'もちまる', colors: sc.state === 'champ' ? null : ['custom:210:70:85', 'custom:120:60:70', null] }, startAt: 'match', opp: { loy: 60, pop: 38 }, title: '春の大会', previewOut: { prize: 0, tickets: 0, rows: [] }, settle: () => ({}), onRematch() {}, onNext() {}, onClose() {} }));
};
// 字のはみ出し・字の重なり(札の中)・小さい押す場所・読めない絵
const measure = () => {
  const out = new Set(); const R = document.querySelector('[data-msc-root]'); if (!R) return ['試合の画面が出ていない'];
  const W = innerWidth; const H = innerHeight; const t = (e) => e.textContent.trim().slice(0, 16);
  R.querySelectorAll('img').forEach((im) => { if (im.complete && !im.naturalWidth) out.add(`読めない絵 ${im.getAttribute('src')}`); });
  const box = (e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
  const lines = (e) => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()]; }; // 折れた字は1行ずつ比べる
  R.querySelectorAll('.mbv-desk button').forEach((b) => {
    const r = b.getBoundingClientRect(); if (!r.width) return; if (r.height < 38 || r.width < 38) out.add(`小さい押す場所「${t(b)}」 ${Math.round(r.width)}×${Math.round(r.height)}`);
    if (r.right > W + 1 || r.left < -1 || r.bottom > H + 1) out.add(`画面の外「${t(b)}」`);
    const L = [...b.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).concat([...b.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) ? [b] : []);
    const B = L.map((e) => [e, box(e)]);
    B.forEach(([e, q]) => { if (q.height && q.bottom > r.bottom + 1) out.add(`ボタンの下へ出る字「${t(e)}」 ${Math.round(q.bottom - r.bottom)}px`); if (q.width && (q.left < r.left - 1 || q.right > r.right + 1)) out.add(`ボタンの外の字「${t(e)}」 ${Math.round(Math.max(r.left - q.left, q.right - r.right))}px`); });
    B.forEach(([e], i) => B.slice(i + 1).forEach(([f]) => { if (e.contains(f) || f.contains(e)) return; for (const a of lines(e)) for (const c of lines(f)) { const w = Math.min(a.right, c.right) - Math.max(a.left, c.left); const h = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top); if (w > 1.5 && h > 7) out.add(`字の重なり「${t(e)}」と「${t(f)}」 ${Math.round(w)}×${Math.round(h)}px`); } }));
  });
  R.querySelectorAll('.mbv-say,.mbv-plate,.mbv-hud .nm').forEach((e) => { const q = e.getBoundingClientRect(); if (q.left < -1 || q.right > W + 1 || e.scrollWidth > e.clientWidth + 1) out.add(`場の字がはみ出す「${t(e)}」`); });
  const d = R.querySelector('.mbv-desk'); if (d && d.scrollHeight > d.clientHeight + 1) out.add(`下の段が収まらない ${d.scrollHeight - d.clientHeight}px`);
  return [...out];
};
(async () => {
  const { chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); const srv = await serve(); const port = srv.address().port; if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); let ng = 0;
  const one = async (z, k) => {
    const sc = SCENES[k]; const pg = await br.newPage({ viewport: { width: SIZES[z][0], height: SIZES[z][1] }, deviceScaleFactor: DSF }); const bad = []; pg.on('pageerror', (e) => bad.push(`実行時エラー ${String(e).slice(0, 200)}`));
    await pg.route(/supabase\.co|googleapis|gstatic/, (r) => r.abort());
    await pg.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => typeof MonsucCupShow === 'function' && typeof React !== 'undefined', null, { timeout: 60000 });
    for (const f of ['monhero-success-regulars', 'monhero-success']) await pg.addScriptTag({ url: `/monster-hero/data/${f}.js` });
    await pg.waitForTimeout(1200); await pg.evaluate(mount, { sc, old: OLD });
    if (sc.now) await pg.waitForTimeout(sc.wait); else if (sc.ctl !== 'auto') { await pg.waitForFunction(() => document.querySelector('[data-msxm="act"]:not(.busy)'), null, { timeout: 25000 }).catch(() => bad.push('手番が来ない')); await pg.waitForTimeout(900); } else await pg.waitForTimeout(sc.wait || 3500);
    if (sc.click) { const ok = await pg.evaluate((q) => { const b = document.querySelector(q); if (b) b.click(); return !!b; }, sc.click); if (!ok) bad.push('押す所が無い'); await pg.waitForTimeout(sc.after); }
    if (sc.skip) { await pg.evaluate(() => { const b = document.querySelector('[data-msc-skip]'); if (b) b.click(); }); await pg.waitForFunction(() => document.querySelector('[data-msc-end],[data-msa-judge]'), null, { timeout: 15000 }).catch(() => bad.push('決着が出ない')); await pg.waitForTimeout(700); }
    if (!OLD) bad.push(...await pg.evaluate(measure)); if (OUT) await pg.screenshot({ path: path.join(OUT, `${z}-${k}.png`) });
    await pg.close(); ng += bad.length; console.log(`${bad.length ? 'NG' : 'OK'}: ${z} / ${k}${bad.map((x) => `\n    ${x}`).join('')}`);
  };
  const jobs = []; for (const z of pick(SIZES, '--size')) for (const k of pick(SCENES, '--scene')) jobs.push([z, k]);
  await Promise.all([0, 1, 2].map(async () => { while (jobs.length) { const j = jobs.shift(); await one(...j).catch((e) => { ng++; console.log(`NG: ${j.join(' / ')} ${String(e).slice(0, 200)}`); }); } }));
  await br.close(); srv.close(); console.log(ng ? `NG ${ng}件` : '全部OK'); process.exit(ng ? 1 : 0);
})();
