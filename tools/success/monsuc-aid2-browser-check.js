#!/usr/bin/env node
// モンサクの新しい助手3人(ソラシド・きゅうこ・えるびん)の仕組みの画面(56-monsuc-aid2.jsx)を、印 monsucBeta4 を入れた写しで開いて確かめる。
//   node tools/success/monsuc-aid2-browser-check.js                … 確かめるだけ
//   SHOT_DIR=<フォルダ> node tools/success/monsuc-aid2-browser-check.js … 止め絵も撮る
// 芯で作った途中の育成を保存へ置き、HOME の入口から「続きから」で入る。縦 390×844・小さい縦 320×568・横 844×390。3人を同時に回す
'use strict';
const fs = require('fs'); const path = require('path'); const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..'); const SHOT_DIR = process.env.SHOT_DIR || '';
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) {
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
}
const { CORE, loadDeps, depsFor } = require('./load');
const { eventStorySeed, quietBootSeed, updateNoticeSeed } = require('../boot/quiet-boot-seed');
const SUC = require(CORE).create(depsFor(loadDeps()));
let failed = 0; const check = (n, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!ok) failed++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    if (/release-changelog-login-missions\.js$|compiled\.js$/.test(file)) { res.end(((t) => (/monsucBeta4: ?(false|!1)/.test(t) ? t.replace(/monsucBeta4: ?(false|!1)/, 'monsucBeta4: true') : t.replace(/monsucBeta3: ?(true|!0)/, 'monsucBeta3: true, monsucBeta4: true')))(fs.readFileSync(file, 'utf8'))); return; } // 印を入れた写し(本番の物は切)
    fs.createReadStream(file).pipe(res);
  });
  server.listen(0, () => resolve(server));
});
const KEYS = SUC.KEYS;
const team = ['Undine', 'Golem', 'Pixie', 'Tiger', 'Kyubi', 'Suezo'].map((species, i) => ({ kind: 'raised', species, stats: Object.fromEntries(KEYS.map((k, j) => [k, 400 + ((i + j) % 6) * 90])), lv: 20, loy: 60, pop: 40, techs: [] }));
const DUE = { sorashido: { w: [{ t: 8, k: 'pow', m: [0, 1] }], st: 6 }, kyuko: { l: { t: 7, b: 8, k: 'pow' }, p: 'junior' }, erubin: { h: [0, 1, 2, 3, 4, 5], b: 1, d: 1, u: 8 } };
const runOf = (aid, due) => {
  const s = SUC.newRun({ id: `a2shot-${aid}`, species: 'Mocchi', aid, team, aidBondLv: 5, rankBeta4: true, assistFit: true, hpAssist3: true, uketsugu3: true, aidSkill2: true });
  s.turn = 8; s.hp = s.hpMax; s.stress = 20; s.debutWon = true; if (s.astory) s.astory.ep = 1; if (due) Object.assign(s.a2, DUE[aid]);
  if (s.ev) s.ev.rolled = { start: 8, after: 8 }; else s.ev = { v: SUC.events.VERSION, rolled: { start: 8, after: 8 } };
  return { v: 1, id: s.id, s, wear: { aid, c: '' }, scn: 'hero', nick: 'モッチ', colors: [], from: { base: 'Mocchi' }, items: [], used: 0, phase: 'main', out: null, log: [], startAt: Date.now() };
};
const SEED = (run) => {
  const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  set('mh_breeder_name', '検査ブリーダー'); set('mh_breeder_icon', '🐣'); set('mh_onboarded', true); set('mh_tutorial_seen_v1', true);
  set('mh_battle_tutorial_seen_v1', true); set('mh_battle_tutorial_guide_shown_v1', true);
  set('mh_inherited_unique_level_compensation_v1', true); set('mh_inherited_unique_level_compensation_pending_v1', false);
  const seen = {}; ['open', 'firstend', 'start', 'scn', 'prep', 'team', 'bring', 'turn', 'train', 'result', 'rest', 'shugyo', 'cup', 'rank', 'meal', 'match', 'rematch', 'event', 'awake', 'retire'].forEach((k) => { seen[k] = 1; });
  set('mh_monsuc_beta_v1', { v: 1, seen });
  if (!sessionStorage.getItem('a2')) { set('mh_monsuc_run_v1', run); sessionStorage.setItem('a2', '1'); }
  window.__mhSupabaseStubbed = true;
};
const SIZES = [['tate', 390, 844], ['s320', 320, 568], ['yoko', 844, 390]]; // モンサクには横ボタン(ゲームが自分で画面を回す)が無いので、横は端末を横にした形だけ

// メインの場面: 歩く(28秒で1周)× 跳ねる × しぐさ の、いちばん上がる時刻を全部当てて、絵の箱の上の端を測る(背の高い絵は箱いっぱいに出るので、箱で見れば全種類ぶん)
const homeTop = () => {
  const sc = document.querySelector('.v-scene.home'); const live = sc && sc.querySelector('.msx-roam .msxfx-live'); const act = live && live.querySelector('.msxfx-act'); if (!act) return null;
  const land = !!document.querySelector('.msx.land'); const cls0 = live.className; const act0 = act.className;
  const line = land ? sc.getBoundingClientRect().top + (parseFloat(getComputedStyle(sc).borderTopWidth) || 0)
    : Math.max(...[...document.querySelectorAll('.v-band .v-ga,.v-band .v-b3')].map((e) => e.getBoundingClientRect()).filter((r) => r.height > 0).map((r) => r.bottom));
  let gap = 1e9; let by = '';
  for (const [name, py, a, at] of [['大きく跳ねる', 'msxfx-py-fast', '', 0], ['跳ねながら小さく跳ぶ', 'msxfx-py-fast', 'msxfx-a-hop', 0.5], ['喜んで跳ぶ', 'msxfx-py-hold', 'msxfx-a-jump', 0.4], ['驚く', 'msxfx-py-hold', 'msxfx-a-jolt', 0.4]]) {
    live.className = `${cls0.replace(/msxfx-py-\w+/g, '')} msxfx-pyoko ${py}`; act.className = `msxfx-act ${a}`; void act.offsetWidth;
    const an = document.getAnimations().filter((x) => x.effect && sc.contains(x.effect.target)); an.forEach((x) => x.pause());
    const T = (x) => x.effect.getComputedTiming().duration; const set = (re, k) => an.filter((x) => re.test(x.animationName || '')).forEach((x) => { x.currentTime = T(x) * k; });
    set(/^msxfx-bob/, 0.5); set(/^(msxfx|msxKh)(-hop|-jump|-jolt|Hop|Jump|Jolt)/, at);
    for (const p of [0.1, 0.89]) { set(/pyoko$/i, p); for (let i = 0; i < 112; i++) { set(/^msx-?(roam|KitRoam)/, i / 112); const v = act.getBoundingClientRect().top - line; if (v < gap) { gap = v; by = name; } } }
    an.forEach((x) => { try { x.play(); } catch (e) {} });
  }
  live.className = cls0; act.className = act0;
  return { gap: Math.round(gap), by, h: Math.round(live.offsetHeight) };
};

const one = async (browser, port, aid, due) => {
  const tag = `${aid}-${due ? 'due' : 'new'}`; const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOT_DIR ? 2 : 1 }); const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String((e && e.message) || e)));
  await page.addInitScript(SEED, runOf(aid, due)); await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed()); await page.addInitScript(eventStorySeed());
  await page.route(/^https?:\/\/(?!localhost)/, (r) => (/\/rest\/v1\//.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort()));
  const click = (sel) => page.evaluate((s) => { const b = document.querySelector(s); if (b && !b.disabled) { b.click(); return true; } return false; }, sel);
  const clickText = (re) => page.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('.msx button')].filter((x) => !x.matches('[data-msx-a2-bar]')).find((x) => r.test(x.innerText) && !x.disabled); if (b) b.click(); return !!b; }, re.source);
  const text = (sel) => page.evaluate((s) => (document.querySelector(s) || {}).innerText || '', sel);
  // 3つの大きさで、横にはみ出さない・窓の足のボタンが見える・字が切れない を見て撮る
  const look = async (name) => {
    for (const [z, w, h] of SIZES) {
      await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(250);
      const bad = await page.evaluate(() => {
        const out = []; const W = window.innerWidth; const H = window.innerHeight;
        if (document.documentElement.scrollWidth > W + 1) out.push('横にはみ出す');
        const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
        document.querySelectorAll('.msx-a2 .a2-ft button,.msx .v-ft button,.msx-a2-bar').forEach((e) => { if (!vis(e)) return; const r = e.getBoundingClientRect(); if (e.closest('.v-ft') && document.querySelector('.msx-a2')) return;
          if (r.left < -1 || r.right > W + 1 || r.bottom > H + 1 || r.top < -1) out.push(`枠の外 ${e.innerText.slice(0, 12)}`); if (Math.min(r.width, r.height) < 43.5) out.push(`低い ${e.innerText.slice(0, 12)} ${Math.round(r.height)}`); });
        document.querySelectorAll('.msx-a2 button,.msx-a2 .hd,.msx-a2-bar .t').forEach((e) => { const g = document.createRange(); g.selectNodeContents(e); if (vis(e) && !e.querySelector('.n') && (g.getBoundingClientRect().width > e.getBoundingClientRect().width + 1 || g.getBoundingClientRect().height > e.getBoundingClientRect().height + 1)) out.push(`字が切れる ${e.innerText.slice(0, 14)}`); });
        return out;
      });
      if (name === '1-home') { const g = await page.evaluate(homeTop); check(`${tag} メインで、背の高いモンスターがいちばん上がっても、上の字と棒にかからない ${z}`, !!g && g.gap >= 0, g ? `すき間 ${g.gap}px(${g.by}・モンスターの高さ ${g.h}px)` : 'モンスターが無い'); }
      check(`${tag} ${name} ${z}`, bad.length === 0, bad.slice(0, 4).join(' / '));
      if (SHOT_DIR) { fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, `${tag}-${name}-${z}.png`) }); }
    }
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(150);
  };
  try {
    await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 }); await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
    await page.locator('[data-home-monhero-success]').waitFor({ timeout: 30000 });
    for (let i = 0; i < 6; i++) { const b = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first(); if (await b.count() === 0 || !(await b.isVisible().catch(() => false))) break; await b.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250); }
    await page.locator('[data-home-monhero-success]').dispatchEvent('click'); await page.waitForSelector('.msx[data-msx-view="home"]', { timeout: 30000 }); await page.waitForTimeout(300);
    check(`${tag}: 続きから入れる`, await clickText(/続き/));
    for (let i = 0; i < 20 && !(await page.$('[data-msx-a2-bar]')); i++) { await page.waitForTimeout(250); await clickText(/^(?:次へ|とばす|OK|閉じる)/); }
    check(`${tag}: 帯が出る`, !!(await page.$(`[data-msx-a2-bar="${aid}"]`)), await text('[data-msx-a2-bar]'));
    await look('1-home');
    if (!due) {
      await click('[data-msx-a2-bar]'); await page.waitForTimeout(200); await look('2-sheet');
      if (aid === 'sorashido') {
        check(`${tag}: 選ぶまで書けない`, !(await click('[data-msx-a2-write]')));
        await click('[data-msx-a2-mon="0"]'); await page.waitForTimeout(60); await click('[data-msx-a2-day="10"]'); await page.waitForTimeout(60); await click('[data-msx-a2-stat="pow"]'); await page.waitForTimeout(60);
        await click('[data-msx-a2-mon="3"]'); await page.waitForTimeout(60); await click('[data-msx-a2-day="10"]'); await page.waitForTimeout(100); await look('3-picked');
        check(`${tag}: 3体目は選べない`, await page.evaluate(() => document.querySelector('[data-msx-a2-mon="4"]').disabled));
        await click('[data-msx-a2-write]'); await page.waitForTimeout(200); check(`${tag}: 予定が帯に出る`, /2ターン後/.test(await text('[data-msx-a2-bar]')), await text('[data-msx-a2-bar]'));
      } else if (aid === 'kyuko') {
        await click('[data-msx-a2-look]'); await page.waitForTimeout(200); await click('[data-msx-a2-cell="9-pow"]'); await page.waitForTimeout(100); await look('3-board');
        await click('[data-msx-a2-bet]'); await page.waitForTimeout(100); await click('[data-msx-a2-close]'); await page.waitForTimeout(100); check(`${tag}: 勝負の日が帯に出る`, /次のターン/.test(await text('[data-msx-a2-bar]')), await text('[data-msx-a2-bar]'));
      } else {
        await click('[data-msx-a2-help]'); await page.waitForTimeout(200); check(`${tag}: 助けて上がった物が出る`, /親密度 \+10/.test(await text('[data-msx-a2-helped]')), await text('[data-msx-a2-helped]')); await look('3-helped');
        await click('[data-msx-a2-close]'); await page.waitForTimeout(100); check(`${tag}: ついてくることが帯に出る`, /来てくれる/.test(await text('[data-msx-a2-bar]')));
      }
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_monsuc_run_v1') || '{}')); const a2 = saved && saved.s && saved.s.a2;
      check(`${tag}: 途中の育成に保存される`, !!a2 && (aid === 'sorashido' ? (a2.w || []).length === 1 : aid === 'kyuko' ? a2.l && a2.l.b === 9 : a2.u === 8), JSON.stringify(a2));
    }
    await clickText(/トレーニング/); await page.waitForTimeout(400);
    check(`${tag}: トレーニングの下の列に札`, !!(await page.$(`[data-msx-aidx-btn="${aid}"]`)));
    if (due) {
      await page.evaluate(() => { const b = [...document.querySelectorAll('.msx .v-tr')].find((x) => /ちから/.test(x.innerText)); if (b) b.click(); }); await page.waitForTimeout(200); await look('4-train');
      await page.evaluate(() => { const b = [...document.querySelectorAll('.msx .v-ft button')].filter((x) => !x.matches('[data-msx-aidx-btn]') && !x.disabled).pop(); if (b) b.click(); });
      await page.waitForSelector('[data-msx-a2-cut]', { timeout: 4000 }).catch(() => {}); check(`${tag}: カットインが出る`, !!(await page.$('[data-msx-a2-cut]')), (await text('[data-msx-a2-cut]')).replace(/\n/g, ' '));
      if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, `${tag}-5-cut-tate.png`) });
      await click('[data-msx-a2-cut]'); await page.waitForTimeout(200); check(`${tag}: 押すととばせる`, !(await page.$('[data-msx-a2-cut]')));
      await click('[data-msx-act]'); await page.waitForTimeout(500); check(`${tag}: 結果に札`, !!(await page.$('[data-msx-a2-res]')), await text('[data-msx-a2-res]')); await look('6-result');
    } else { await click(`[data-msx-aidx-btn="${aid}"]`); await page.waitForTimeout(150); check(`${tag}: 札から窓が開く`, !!(await page.$('[data-msx-a2-sheet]'))); }
  } catch (e) { check(`${tag}: 最後まで進む`, false, String(e.message).slice(0, 200)); if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, `${tag}-err.png`) }).catch(() => {}); }
  check(`${tag}: ページのエラーが出ない`, errors.length === 0, errors.slice(0, 2).join(' / ')); await ctx.close();
};

(async () => {
  const server = await serve(); const port = server.address().port;
  let browser; try { browser = await chromium.launch(); } catch (e) { browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); }
  const only = process.env.ONLY; const jobs = ['sorashido', 'kyuko', 'erubin'].flatMap((a) => [[a, false], [a, true]]).filter(([a]) => !only || a === only);
  const work = async () => { while (jobs.length) { const [a, d] = jobs.shift(); await one(browser, port, a, d); } };
  try { await Promise.all([work(), work(), work()]); } finally { await browser.close(); server.close(); }
  console.log(failed ? `NG monsuc-aid2-browser-check: ${failed} 件` : 'OK monsuc-aid2-browser-check: すべて'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
