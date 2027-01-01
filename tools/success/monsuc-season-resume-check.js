#!/usr/bin/env node
// モンサクの作り込んだ季節の行事: 遊びの途中で閉じて開き直しても、やり直しにならず続きから始まるか(2026-12-31 窓口)。本物のブラウザ・約1分。
//   node tools/success/monsuc-season-resume-check.js        SHOT_DIR=<フォルダ> … 「もう一度始める」の画面を撮る
//   12月1年目 = 灯りを1回止めるごと / 10月1年目 = 1つくりぬくごと / 2年目 = 1人見つけるごとと3秒ごと / 3年目 = 3秒ごと に、途中の育成の中(out.sea)へ残る
//   開き直したら「もう一度始める」を押すまで止まっている / 残り時間が0なら、そのまま結果 / 控えが壊れていても遊べる / 書けない時も遊びは止まらない
//   おまかせ育成でもらった記念の品が残る / 前の版の育成(控え無し)はそのまま始まる
'use strict';
const fs = require('fs'); const path = require('path'); const http = require('http'); const ROOT = path.resolve(__dirname, '..', '..');
const { chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); const { quietBootSeed, updateNoticeSeed } = require('../boot/quiet-boot-seed'); const DIR = process.env.SHOT_DIR || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
let ng = 0; const check = (n, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!ok) ng += 1; };
/* global msxLoad, msxSuc, MSX_KEYS, React, ReactDOM, MonheroSuccessScreen */
const open = async (turn) => { // turn があれば、その月の育成を作ってから開く
  window.__MSX_SEASON = true; await msxLoad(); const { SUC } = msxSuc;
  if (turn) { const team = ['Tiger', 'Undine', 'Golem', 'Pixie', 'Suezo', 'Kyubi'].map((x) => ({ kind: 'base', species: x })); let s = SUC.newRun({ id: 'resume', species: 'Mocchi', aid: 'mua', team, aidBondLv: 4, assistFit: true, rankBeta4: true, aidSkill2: true, aidSkill3: true, season2: true }); s = { ...s, turn, debutWon: true, hp: 52, stress: 38, pop: 6, astory: { ...s.astory, at: 16, ep: 1 } }; localStorage.setItem(MSX_KEYS.run, JSON.stringify({ v: 1, id: s.id, s, nick: 'もちまる', colors: [], from: { base: 'Mocchi' }, items: [], used: 0, phase: 'main', out: null, log: [], startAt: 1 })); }
  const el = document.createElement('div'); document.body.appendChild(el); ReactDOM.createRoot(el).render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4, debug: false }));
};
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); return fs.createReadStream(f).pipe(r); }).listen(0);
  await new Promise((ok) => srv.once('listening', ok)); const url = `http://localhost:${srv.address().port}/monster-hero/index.html`; const b = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const page = async () => { const cx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await cx.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); await p.route(/supabase\.co/, (r) => r.abort()); await p.addInitScript(quietBootSeed()); await p.addInitScript(updateNoticeSeed()); await p.addInitScript(() => { try { localStorage.setItem('mh_monsuc_beta_v1', JSON.stringify({ v: 1, seen: { open: 1, firstend: 1, prep: 1, team: 1, bring: 1, turn: 1, train: 1, result: 1, rest: 1, event: 1, scn: 1 } })); } catch (e) { /* 使えない */ } }); return p; };
  const start = async (p, turn) => { await p.goto(url, { waitUntil: 'load', timeout: 60000 }); await p.waitForFunction(() => typeof MonheroSuccessScreen === 'function' && typeof MASMON_CALC !== 'undefined', undefined, { timeout: 60000 }); await p.evaluate(open, turn); await p.waitForSelector('[data-msx-view="home"]', { timeout: 30000 }); };
  const click = (p, re) => p.evaluate((re) => { const e = [...document.querySelectorAll('.msx button')].find((x) => new RegExp(re).test(x.innerText || '') && !x.disabled); if (e) e.click(); return !!e; }, re);
  const run = (p) => p.evaluate(() => JSON.parse(localStorage.getItem(MSX_KEYS.run))); const sea = async (p) => { const r = await run(p); return (r.out && r.out.sea) || null; };
  const phase = (p) => p.evaluate(() => { const e = document.querySelector('[data-msx-season-phase]'); return e ? e.getAttribute('data-msx-season-phase') : ''; }); const until = (p, k, t = 25000) => p.waitForFunction((k) => { const e = document.querySelector('[data-msx-season-phase]'); return !!e && k.includes(e.getAttribute('data-msx-season-phase')); }, k, { timeout: t });
  const begin = async (p, turn) => { await start(p, turn); await click(p, '続きから'); await p.waitForTimeout(500); await click(p, '^\\s*遊ぶ'); await p.waitForTimeout(400); const c = await p.$('[data-msx-care-go]'); if (c) await c.evaluate((e) => e.click()); await until(p, ['in']); for (let i = 0; i < 30 && (await phase(p)) !== 'pick'; i++) { await p.evaluate(() => { const e = document.querySelector('.msx-xm'); if (e) e.click(); }); await p.waitForTimeout(120); } await p.click('[data-msx-season-box="b"]'); await until(p, ['play']); };
  const again = async (p) => { await start(p, 0); await click(p, '続きから'); await p.waitForSelector('[data-msx-season-show]', { timeout: 8000 }); await p.waitForTimeout(350); };
  const act = { // それぞれの遊びを1つ進める(Enter で1つ)
    xmas: async (p) => { await p.waitForFunction(() => !/\bh[012]\b/.test(document.querySelector('.msx-xm').className)); await p.waitForTimeout(250); await p.dispatchEvent('[data-msx-season-stop]', 'pointerdown'); }, hw1: async (p) => { await p.waitForSelector('[data-msx-season-trace]', { timeout: 4000 }); await p.focus('[data-msx-season-trace]'); await p.keyboard.press('Enter'); }, hw2: async (p) => { await p.focus('[data-msx-season-seek]'); await p.keyboard.press('Enter'); await p.waitForTimeout(80); } };
  const job = { xmas: [17, 'xmas'], hw1: [15, 'hw1'], hw2: [27, 'hw2'], hw3: [39, 'hw3'] };
  const one = async (k) => { const p = await page(); const [turn] = job[k]; try {
    await begin(p, turn); const q0 = await sea(p); check(`${k}: 選んだ物が残る`, q0 && q0.v === 1 && q0.c === 'b', JSON.stringify(q0));
    if (k !== 'hw3') await act[k](p); await p.waitForFunction((k) => { const q = (JSON.parse(localStorage.getItem(MSX_KEYS.run)).out || {}).sea; return q && (k === 'hw3' ? q.t >= 5900 : k === 'hw2' ? q.left <= 12000 : q.hits.length === 1); }, k, { timeout: 25000 });
    const q1 = await sea(p); const ok1 = k === 'hw2' ? q1.g.filter((v) => v[1]).length === 1 && q1.left <= 12000 : k === 'hw3' ? q1.t >= 5900 && q1.e.length === q1.x.length : q1.hits.length === 1; check(`${k}: 途中が残る`, ok1, JSON.stringify(q1).slice(0, 160));
    await again(p); const q2 = await sea(p); check(`${k}: 開き直すと、続きから「もう一度始める」で待つ`, (await phase(p)) === 'play' && !!(await p.$('[data-msx-season-again]'))); if (DIR) { fs.mkdirSync(DIR, { recursive: true }); await p.screenshot({ path: path.join(DIR, `again-${k}.png`) }); }
    const at = (p) => p.evaluate(() => [...document.querySelectorAll('.xm-glow,.sea-bar u,.hw-knife')].map((e) => e.style.transform).join('|') + document.querySelectorAll('.xm-cnt em .x,.xm-cnt em [class=""]').length); const t1 = await at(p); await p.waitForTimeout(900); check(`${k}: 押すまでは止まっている`, (await at(p)) === t1 && JSON.stringify(await sea(p)) === JSON.stringify(q2));
    if (k === 'hw2') { const G = await p.$$eval('.hw-gh.on', (e) => e.length); check('hw2: 見つけた子と隠れる所が同じ', G === 1); }
    if (k === 'hw3') { const E = await p.evaluate(() => { const q = document.querySelector('[data-msx-season-catch]').__msx.current; return [q.items.map((o) => o.end).join(''), q.n]; }); check('hw3: 受けた物・落ちた物・点が同じ(降り直さない)', E[0] === q2.e && E[1] === q2.n && /[12]/.test(q2.e), E.join(' ')); }
    await p.click('[data-msx-season-again]'); if (k === 'hw3') await p.waitForTimeout(100); else if (k === 'hw2') { for (let i = 0; i < 4; i++) await act.hw2(p); } else { await act[k](p); await p.waitForTimeout(900); await act[k](p); }
    await until(p, ['shake', 'open']); const r = await run(p); const pk = r.out && r.out.picked; const want = k === 'hw2' ? 'good' : k === 'hw1' ? 'good' : null;
    check(`${k}: 続けて最後まで行き、結果が残って途中の控えは消える`, pk && pk.c === 'b' && (!want || pk.grade === want) && !r.out.sea, JSON.stringify(pk && [pk.c, pk.grade]));
    await again(p); check(`${k}: 結果のあとに開き直しても、遊び直しにならない`, (await phase(p)) === 'keep');
  } catch (e) { check(`${k}: 最後まで通る`, false, e.message.split('\n')[0]); } check(`${k}: ページのエラーなし`, !p.errs.length, p.errs.slice(0, 2).join(' / ')); await p.context().close(); };
  const edge = async () => { const p = await page(); try {
    const put = (x) => p.evaluate((x) => { const r = JSON.parse(localStorage.getItem(MSX_KEYS.run)); r.out.sea = x; localStorage.setItem(MSX_KEYS.run, JSON.stringify(r)); }, x);
    await begin(p, 27); const q = await sea(p); const id = q.id; await put({ v: 1, id, c: 'c', k: 'tate', g: [[1, 1], [2, 0], [3, 1], [4, 1], [5, 0]], left: 0 }); await again(p); await until(p, ['shake', 'open'], 4000); const r = await run(p); check('残り時間が0なら、そのまま結果へ(3人 = 成功)', r.out.picked && r.out.picked.grade === 'good' && r.out.picked.c === 'c');
    delete r.out.picked; await p.evaluate(([r]) => localStorage.setItem(MSX_KEYS.run, JSON.stringify(r)), [r]);
    for (const bad of ['x', { v: 1, id, c: 'z' }, { v: 1, id: 'ev.other', c: 'a' }]) { await put(bad); await again(p); const n = await phase(p); check(`控えが壊れている・別の行事の物なら、はじめから(${JSON.stringify(bad)})`, ['in', 'drop'].includes(n), n); }
    await put({ v: 1, id, c: 'a', g: [[99, 1]], left: 'x' }); await again(p); check('中身だけ壊れた控えでも遊べる', !!(await p.$('[data-msx-season-again]'))); await p.click('[data-msx-season-again]');
    await p.evaluate(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === MSX_KEYS.run) throw new DOMException('full', 'QuotaExceededError'); return o.call(this, k, v); }; }); await act.hw2(p); await p.waitForTimeout(400); await act.hw2(p); await p.waitForTimeout(200); check('途中を書けない時も、遊びは止まらない(窓を出さない)', (await phase(p)) === 'play' && (await p.$$('.hw-gh.on')).length === 2 && !(await p.evaluate(() => /保存し直す/.test(document.body.innerText))));
    const p2 = await page(); await begin(p2, 39); await p2.evaluate(() => { const r = JSON.parse(localStorage.getItem(MSX_KEYS.run)); r.s.sea = undefined; localStorage.setItem(MSX_KEYS.run, JSON.stringify(r)); }); await start(p2, 0); await click(p2, '続きから'); await p2.waitForTimeout(900);
    check('芯が前の行事を出す育成では、前の行事の画面になる', !(await p2.$('[data-msx-season-show]')) && (await p2.evaluate(() => /ハロウィン/.test(document.querySelector('.msx').innerText))) && !p2.errs.length); if (DIR) await p2.screenshot({ path: path.join(DIR, 'mae-no-gyoji.png') }); await p2.context().close();
  } catch (e) { check('はしの場合', false, e.message.split('\n')[0]); } check('はしの場合: ページのエラーなし', !p.errs.length, p.errs.slice(0, 2).join(' / ')); await p.context().close(); };
  const oma = async () => { const p = await page(); try {
    await start(p, 17); await p.evaluate(() => { const r = JSON.parse(localStorage.getItem(MSX_KEYS.run)); r.s.ev = { ...(r.s.ev || { v: 1 }), mem: ['xmas1', 'hw1'] }; r.s.over = 'end'; r.phase = 'over'; r.omakase = { policy: 'bal', scenes: [], seen: false }; localStorage.setItem(MSX_KEYS.run, JSON.stringify(r)); }); await start(p, 0); await p.waitForTimeout(500);
    const m = await p.evaluate(() => JSON.parse(localStorage.getItem('mh_monsuc_memento_v1') || 'null')); check('おまかせ育成(育成のホームを通らない)でもらった品も残る', m && m.got.xmas1 === 1 && m.got.hw1 === 1, JSON.stringify(m));
  } catch (e) { check('おまかせ育成', false, e.message.split('\n')[0]); } await p.context().close(); };
  await Promise.all([one('xmas'), one('hw1'), one('hw2')]); await Promise.all([one('hw3'), edge(), oma()]);
  await b.close(); srv.close(); console.log(ng ? `NG ${ng}件` : 'OK: すべて'); process.exit(ng ? 1 : 0);
})();
