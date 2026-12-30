#!/usr/bin/env node
// モンサクの助手の服(2026-12-22 社長: 家の着替えは反映しない・着替えるのは季節の出来事の場面だけ)を実ブラウザで確かめる。
//   ① 家で着替えていても、準備・育成・お話・試合の絵の口(msxFace・msxBody・msxArcFullBody・mscFace)は、全部の表情でいつもの服
//   ② 10月のハロウィンと12月のクリスマスの出来事だけ、絵のある助手は全部の表情が季節の服(途中で服が変わらない・絵のファイルがある)。無い助手はいつもの服
//   ③ 出来事の画面: 開いた時も選んだあとも季節の服。「次へ」で育成に戻ると、いつもの服  ④ 年の瀬は着替えない
//   ⑤ 前の版の育成の記録 wear は消えない・モンサクの外(家)の着替えは変わらない
// 使い方: node tools/success/monsuc-wear-browser-check.js(SHOT_DIR=<フォルダ> で止め絵)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs'); const path = require('path'); const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..'); const SHOT_DIR = process.env.SHOT_DIR || '';
let chromium; try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
const { CORE, loadDeps, depsFor } = require('./load'); const { eventStorySeed, quietBootSeed, updateNoticeSeed } = require('../boot/quiet-boot-seed');
const SUC = require(CORE).create(depsFor(loadDeps())); const EV = SUC.events;
const beta4 = require('./beta4-copy'); // MSX_B4=1 … 印 monsucBeta4 を入れた写しで見る
let failed = 0; const check = (n, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!ok) failed++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((resolve) => { const s = http.createServer((req, res) => { const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); const on = beta4.body(f); if (on !== null) { res.end(on); return; } fs.createReadStream(f).pipe(res); }); s.listen(0, () => resolve(s)); });
const AIDS = ['mua', 'atsu', 'kiki', 'momosuke', 'dra', 'kyuko', 'sorashido', 'erubin'];
const WORN = { mua: 'mua_santa_2026', atsu: 'atsu_santa_2026', kiki: 'kiki_halloween_2026', kyuko: 'kyuko_winter_v1' };
// 出来事の途中の育成。芯の events.open が作るのと同じ形(pend)から、画面が出す view を作る
const runOf = (aid, evId) => {
  const s = SUC.newRun({ id: `wear-${aid}`, species: 'Mocchi', aid, team: [], aidBondLv: 5, rankBeta3: true, assistFit: true, hpAssist3: true, uketsugu3: true });
  const y = Number(evId.slice(-1)) || 3; s.turn = [0, 17, 29, 41][y] - (/oct/.test(evId) ? 2 : /jan/.test(evId) ? -1 : 0); /* 10月か12月か1月 */ s.debutWon = true; if (s.astory) s.astory.ep = 1; s.ev = { v: EV.VERSION, rolled: {}, seen: [], seasons: {}, pend: { id: evId, slot: 'start', turn: s.turn } };
  const r = EV.open(s, 'start'); if (!r.out.ev || r.out.ev.id !== evId) throw new Error(`出来事を開けない ${evId}`);
  return { v: 1, id: s.id, s: r.state, wear: { aid, c: WORN[aid] || '' }, scn: 'hero', nick: 'もちまる', colors: [], from: { base: 'Mocchi' }, items: [], used: 0, phase: 'event', out: { ev: r.out.ev }, log: [], startAt: Date.now() };
};
const SEED = ([run, worn]) => {
  const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  set('mh_breeder_name', 'ブリーダー'); set('mh_breeder_icon', '🐣'); set('mh_onboarded', true); set('mh_tutorial_seen_v1', true); set('mh_battle_tutorial_seen_v1', true); set('mh_battle_tutorial_guide_shown_v1', true);
  set('mh_inherited_unique_level_compensation_v1', true); set('mh_inherited_unique_level_compensation_pending_v1', false);
  const seen = {}; ['open', 'firstend', 'start', 'scn', 'prep', 'team', 'bring', 'turn', 'train', 'result', 'rest', 'shugyo', 'cup', 'rank', 'meal', 'match', 'rematch', 'event', 'awake', 'retire'].forEach((k) => { seen[k] = 1; }); set('mh_monsuc_beta_v1', { v: 1, seen });
  if (!sessionStorage.getItem('w')) { set('mh_monsuc_run_v1', run); set('mh_assistant_costume_owned_v1', Object.values(worn)); set('mh_assistant_costume_worn_v1', worn); sessionStorage.setItem('w', '1'); }
  window.__mhSupabaseStubbed = true;
};
const CASES = [['mua', 'ev.season.oct1', 'halloween'], ['kiki', 'ev.season.poct2', 'halloween'], ['atsu', 'ev.season.oct1', 'normal'], ['mua', 'ev.season.xmas1', 'santa'], ['atsu', 'ev.season.xmas2', 'santa'], ['kiki', 'ev.season.pdec2', 'santa'], ['mua', 'ev.season.dec1', ''], ['kiki', 'ev.season.jan1', 'newyear'], ['erubin', 'ev.season.jan2', 'newyear']];

(async () => {
  const server = await serve(); const port = server.address().port; const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const one = async ([aid, evId, want], first) => {
    const tag = `${aid} ${evId.slice(10)}`; const errors = []; const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOT_DIR ? 2 : 1 }); const page = await ctx.newPage(); page.on('pageerror', (e) => errors.push(String((e && e.message) || e)));
    const shot = async (n) => { if (SHOT_DIR) { fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.waitForTimeout(400); await page.screenshot({ path: path.join(SHOT_DIR, `wear-${aid}-${evId.slice(10)}-${n}.png`) }); } };
    try {
      await page.addInitScript(SEED, [runOf(aid, evId), WORN]); await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed()); await page.addInitScript(eventStorySeed());
      await page.route(/^https?:\/\/(?!localhost)/, (r) => (/\/rest\/v1\//.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort()));
      await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 }); await passTitle(page, { timeout: 30000 }); await page.locator('[data-home-monhero-success]').waitFor({ timeout: 30000 });
      for (let i = 0; i < 6; i++) { const b = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first(); if (await b.count() === 0 || !(await b.isVisible().catch(() => false))) break; await b.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250); }
      if (first) {
        const T = await page.evaluate((aids) => { // 絵の口を全部の表情で
          const EX = ['normal', 'happy', 'wink', 'surprise', 'troubled', 'angry', 'crying', 'excited', 'sleep']; const out = [];
          const outside = aids.map((a) => msxFace(a, 'happy')); // モンサクの外
          for (const season of ['', 'halloween', 'santa', 'newyear']) { msxWearSet({ season }); for (const a of aids) for (const ex of EX) out.push({ season, a, ex, src: [msxFace(a, ex), msxBody(a, ex), typeof msxArcFullBody === 'function' ? msxArcFullBody(a, ex) : '', typeof mscFace === 'function' ? mscFace(a, ex) : ''].filter(Boolean) }); }
          msxWearSet(null); return { out, outside, worn: JSON.parse(localStorage.getItem('mh_assistant_costume_worn_v1')) };
        }, AIDS);
        const SEASON = /\/(?:stand-)?(halloween|santa|newyear|winter|twintail|card-master|sekiyuou|hosei|fullbody[^/]*\/[^/]*_(?:halloween|santa|winter))\b/; const has = { halloween: ['mua', 'kiki', 'momosuke'], santa: AIDS, newyear: AIDS }; const bad = []; const miss = new Set();
        for (const r of T.out) for (const u of r.src) { const m = SEASON.exec(u); const w = r.season && has[r.season].includes(r.a) ? r.season : ''; if (w ? !u.includes(w) : !!m) bad.push(`${r.season || 'いつも'} ${r.a} ${r.ex}: ${u}`); if (/^images\//.test(u) && !fs.existsSync(path.join(ROOT, 'monster-hero', u.split('?')[0]))) miss.add(u); }
        check('絵の口: いつもはいつもの服・季節だけ季節の服(8人×9表情×4)', bad.length === 0, bad.slice(0, 6).join(' / ')); check('絵の口: 出す絵のファイルがある', miss.size === 0, [...miss].slice(0, 4).join(' / '));
        check('モンサクの外では、家の着替えのまま', T.outside[0].includes('santa') && T.outside[2].includes('halloween'), T.outside.slice(0, 3).join(' '));
      }
      await page.locator('[data-home-monhero-success]').dispatchEvent('click'); await page.waitForSelector('.msx[data-msx-view="home"]', { timeout: 30000 }); await page.waitForTimeout(300);
      await page.evaluate(() => { const b = [...document.querySelectorAll('.msx button')].find((x) => /続き/.test(x.innerText)); if (b) b.click(); }); await page.waitForSelector('.v-talk', { timeout: 10000 }); await page.waitForTimeout(300);
      const imgs = () => page.evaluate(() => ({ wear: (document.querySelector('[data-msx-ev-season]') || { dataset: {} }).dataset.msxEvWear || '', src: [...document.querySelectorAll('.msx img')].map((i) => i.getAttribute('src')).filter((u) => /images\/assistant\//.test(u || '')), broken: [...document.querySelectorAll('.msx img')].filter((i) => i.complete && !i.naturalWidth).length }));
      const okOf = (r) => (want === '' ? !r.wear && r.src.every((u) => !/santa|halloween|newyear/.test(u)) : want === 'normal' ? r.wear === 'normal' && r.src.every((u) => !/santa|halloween|newyear/.test(u)) : r.wear.includes(want) && r.src.length > 0 && r.src.every((u) => u.includes(want)));
      const talk = []; // 本文の前の会話(56-monsuc-seasontalk.jsx): 全部の行で同じ服
      for (let i = 0; i < 6 && await page.$('[data-msx-season-talk]'); i++) {
        const t = await page.evaluate(() => ({ t: document.querySelector('.v-talk').innerText, skip: !!document.querySelector('[data-msx-season-skip]'), over: [...document.querySelectorAll('.v-talk,.msx .v-ft button')].some((e) => { if (e.scrollWidth > e.clientWidth + 1) return true; if (!e.matches('button')) return e.scrollHeight > e.clientHeight + 1; const q = e.getBoundingClientRect(); const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()].some((r) => r.width > 0 && (r.top < q.top + 2 || r.bottom > q.bottom - 2 || r.left < q.left || r.right > q.right)); }) /* ボタンは、描いた字の枠がボタンの見た目の枠に収まるかで見る(木のボタンは縁が太く、縁の内側だけの高さと比べると、収まっていても超える) */, src: [...document.querySelectorAll('.v-scene img')].map((x) => x.getAttribute('src')).filter((u) => /images\/assistant\//.test(u || '')) }));
        talk.push(t); if (i === 0) await shot('t'); await page.evaluate(() => document.querySelector('[data-msx-season-next]').click()); await page.waitForTimeout(250);
      }
      check(`${tag}: 本文の前の会話 ${want === '' || want === 'newyear' ? 'なし' : want === 'normal' ? '1行' : '2〜4行'}`, want === '' || want === 'newyear' ? talk.length === 0 : want === 'normal' ? talk.length === 1 : talk.length >= 2 && talk.length <= 4 && talk[0].skip, talk.map((x) => x.t.replace(/\s+/g, ' ')).join(' / '));
      check(`${tag}: 会話の間も同じ服・字がはみ出さない`, talk.every((x) => !x.over && x.src.length === 1 && (want === 'normal' ? !/santa|halloween|newyear/.test(x.src[0]) : x.src[0].includes(want))), JSON.stringify(talk.map((x) => [x.over, x.src])));
      const a = await imgs(); check(`${tag}: 出来事の服 ${want || '着替えない'}`, okOf(a) && a.broken === 0, JSON.stringify(a)); await shot('1');
      await page.evaluate(() => { const b = document.querySelector('.v-opts .v-opt:not([disabled])') || document.querySelector('.msx .v-ft button.go'); if (b) b.click(); }); await page.waitForTimeout(400);
      const b = await imgs(); check(`${tag}: 選んだあとも同じ服`, okOf(b), JSON.stringify(b)); await shot('2');
      for (let i = 0; i < 12 && !(await page.$('.v-scene.home')); i++) { await page.evaluate(() => { const x = [...document.querySelectorAll('.msx .v-ft button.go')].pop(); if (x) x.click(); }); await page.waitForTimeout(300); }
      const c = await imgs(); check(`${tag}: 育成に戻るといつもの服`, c.src.length > 0 && c.src.every((u) => !/santa|halloween|winter|newyear/.test(u)), c.src.slice(0, 3).join(' ')); await shot('3');
      const run = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_monsuc_run_v1'))); check(`${tag}: 前の版の記録 wear は残る`, !!run && !!run.wear && run.wear.c === (WORN_OF[aid] || ''), JSON.stringify(run && run.wear));
    } catch (e) { check(`${tag}: 最後まで進む`, false, String(e.message).slice(0, 200)); }
    check(`${tag}: ページのエラーが出ない`, errors.length === 0, errors.slice(0, 2).join(' / ')); await ctx.close();
  };
  const WORN_OF = WORN; const jobs = CASES.map((c, i) => [c, i === 0]); const work = async () => { while (jobs.length) { const [c, f] = jobs.shift(); await one(c, f); } };
  try { await Promise.all([work(), work(), work()]); } finally { await browser.close(); server.close(); }
  console.log(failed ? `NG monsuc-wear-browser-check: ${failed} 件` : 'OK monsuc-wear-browser-check: すべて'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
