#!/usr/bin/env node
// モンヒロサクセスの育成の画面で、モンスターの頭から足までがいつも見えるか(2026-12-23 r1223-143。助手のセリフが2行で帯も出ると、頭が体力・ストレスの段の下に入り、「前のターン」の字が顔に重なっていた)
//   node tools/success/monsuc-home-mon-fit-check.js        SHOT_DIR=<フォルダ> で止め絵も撮る。印 monsucBeta4 が切のあいだは MSX_B4=1 で入れた形を見る
// 見る物: 縦390(高さ4つ)・375・320と横2つ × 助手 × セリフ1行・2行・3行 × 背の高い子・低い子で、
//   頭が上の段の字より下(跳んだ時も)・足がセリフより上・場の中に入っている・小さくなりすぎない・下のボタンの字がボタンの中に入っている
'use strict';
const path = require('path'), http = require('http'), fs = require('fs');
const R = path.resolve(__dirname, '..', '..'), OUT = process.env.SHOT_DIR || '';
let chromium; try { ({ chromium } = require(path.join(R, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
const { quietBootSeed, updateNoticeSeed } = require('../boot/quiet-boot-seed'); const beta4 = require('./beta4-copy'); const B4 = beta4.B4; const { homeTop } = require('./monsuc-home-top');
/* global msxLoad, msxSuc, MSX_KEYS */
const makeRun = async (aid, lv) => {
  /* global msxLoad, msxSuc */
  await msxLoad();
  const SUC = msxSuc.SUC;
  const team = ['Tiger', 'Undine', 'Golem', 'Pixie', 'Suezo', 'Kyubi'].filter((x) => SUC.speciesList.includes(x)).map((species) => ({ kind: 'base', species }));
  let s = SUC.newRun({ id: `arr-${aid}`, species: window.__SP || 'Mocchi', aid, team, aidBondLv: 4, carry: ['dango'], bag: { juice: 1 }, ...(window.__B4 ? { rankBeta4: true, aidSkill2: true, assistFit: true, hpAssist3: true, uketsugu3: true, muaHalf: true, aidSkill3: true, atsuArrange3: true, rivalOne: true, wish: true } : { rankBeta3: true, assistFit: true, hpAssist3: true, uketsugu3: true, muaHalf: true, aidSkill3: true, atsuArrange3: true }) });
  let guard = 0;
  while (s.turn < (window.__TURN || 3) && !s.over && guard++ < 200) {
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
  if (s.ds) { const v = SUC.peek(s); const keys = Object.keys(v.cards).filter((k) => k.startsWith('train:') && v.cards[k].members.length); keys.sort((x, y) => (v.cards[y].members.length - v.cards[x].members.length)); const c = v.cards[keys[0]]; s = { ...s, ds: { i: c.members[0], lv } }; s.__dscStat = c.stat; }
  return { v: 1, id: s.id, s, nick: 'もちまる', colors: [], from: { base: window.__SP || 'Mocchi' }, items: ['juice'], used: 0, phase: 'main', out: null, log: [], startAt: 1 };
};

const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const SIZES = [[390, 844], [390, 750], [390, 693], [390, 664], [375, 812], [375, 667], [320, 568], [844, 390], [667, 375]];
const TXT = { 1: '今日もがんばろ！', 2: '体力がかなり少ないみたいです💦 無理をせずに、そろそろ休ませてあげましょうね', 3: '体力がかなり少ないみたいです💦 無理をせずに、そろそろ休ませてあげましょうね。大会まではまだ時間があるから、あわてなくて大丈夫ですよ' };
const CASES = [...(B4 ? ['mua', 'atsu', 'kiki', 'sorashido', 'kyuko', 'erubin'] : ['mua', 'atsu', 'kiki']).map((a) => [a, 'Mocchi', [2, 3]]), [B4 ? 'kyuko' : 'mua', 'Mocchi', [1]], ...['Ark', 'Monol', 'Golem'].map((s) => [B4 ? 'erubin' : 'kiki', s, [2, 3]])];
(async () => {
  const server = http.createServer((q, r) => { const f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); const on = beta4.body(f); if (on !== null) return r.end(on); return fs.createReadStream(f).pipe(r); });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}); let n = 0; const ng = [], errs = [];
  // ゲームを丸ごと開くので、同時に開くのは3枚まで(9枚一度だと、混んだ台でメモリが足りなくなる)
  const left = SIZES.slice();
  try { await Promise.all([0, 1, 2].map(async () => { while (left.length) { const [w, h] = left.shift();
    const page = await browser.newPage({ viewport: { width: w, height: h } }); page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
    await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed());
    await page.addInitScript((b4) => { window.__B4 = b4; localStorage.setItem('mh_monsuc_beta_v1', JSON.stringify({ v: 1, seen: Object.fromEntries(['open', 'firstend', 'start', 'scn', 'prep', 'team', 'bring', 'turn', 'train', 'result', 'rest', 'shugyo', 'cup', 'rank', 'meal', 'match', 'rematch', 'event', 'awake', 'retire', 'care'].map((k) => [k, 1])) })); }, B4);
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`); await page.waitForFunction(() => typeof MonheroSuccessScreen === 'function' && typeof msxLoad === 'function', null, { timeout: 90000 }); // eslint-disable-line no-undef
    for (const [aid, sp, lines] of CASES) {
      await page.evaluate(async ({ aid, mk, sp }) => { window.__SP = sp; const make = new Function(`return (${mk})`)(); if (window.__r) window.__r.unmount(); const run = await make(aid, 4); delete run.s.__dscStat; localStorage.setItem(MSX_KEYS.run, JSON.stringify(run)); const el = document.getElementById('mon-fit') || Object.assign(document.createElement('div'), { id: 'mon-fit' }); document.body.appendChild(el); window.__r = ReactDOM.createRoot(el); window.__r.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4, debug: true })); }, { aid, sp, mk: makeRun.toString() }); // eslint-disable-line no-new-func, no-undef
      await page.waitForSelector('[data-msx-view="home"]', { timeout: 30000 }); await page.evaluate(() => { const b = [...document.querySelectorAll('.msx button')].find((x) => /続きから/.test(x.innerText)); if (b) b.click(); });
      await page.waitForSelector('.v-scene.home .mon', { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(400);
      for (const ln of lines) {
        await page.evaluate((t) => { const u = document.querySelector('.v-sayrow .bub'); if (!u) return; const k = document.createTreeWalker(u, NodeFilter.SHOW_TEXT), L = []; let x; while ((x = k.nextNode())) L.push(x); L.forEach((e, i) => { e.nodeValue = i ? '' : t; }); }, TXT[ln]);
        // セリフの高さが画面へ伝わる(MsxSay の ResizeObserver)まで待つ。決まった時間だけだと、混んだ台で足もとが動く前に測ってしまう
        await page.waitForFunction(() => { const e = document.querySelector('.v-sayrow'), m = e && e.closest('.msx'); return !!m && Math.abs((parseFloat(m.style.getPropertyValue('--msx-sayh')) || 0) - e.offsetHeight) < 1; }, null, { timeout: 10000 }).catch(() => {}); await page.waitForTimeout(150);
        const m = await page.evaluate(() => {
          // 立っている時の形を測る(跳ねる・歩くの途中をたまたま測らないよう、測る間だけ止める)
          const st = document.createElement('style'); st.textContent = '.v-scene.home .msx-roam,.v-scene.home .msx-roam *{animation:none!important;transition:none!important}'; document.head.appendChild(st); try {
          const q = (s) => { const e = document.querySelector(s); return e ? e.getBoundingClientRect() : null; }; const mon = q('.v-scene.home .mon'), say = q('.v-sayrow .bub'), sc = q('.v-scene.home'); if (!mon || !say || !sc) return null;
          const band = Math.max(0, ...[...document.querySelectorAll('.v-band *')].filter((e) => !e.children.length && e.textContent.trim()).map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.left < mon.right && r.right > mon.left).map((r) => r.bottom));
          const cut = [...document.querySelectorAll('.v-act .v-p')].filter((b) => { const g = document.createRange(); g.selectNodeContents(b); return [...g.getClientRects()].some((r) => r.width && r.bottom > b.getBoundingClientRect().bottom + 1); }).map((b) => b.innerText.replace(/\s+/g, ' ').slice(0, 10));
          return { top: Math.round(mon.top), bottom: Math.round(mon.bottom), h: Math.round(mon.height), band: Math.round(band), say: Math.round(say.top), above: say.top < mon.top, sc: [Math.round(sc.top), Math.round(sc.bottom)], cut };
          } finally { st.remove(); }
        });
        const up = B4 ? await page.evaluate(homeTop) : null;
        const at = `${w}×${h} ${aid} ${sp} セリフ${ln}行`; n++;
        if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, `${w}x${h}-${aid}-${sp}-${ln}.png`) }); }
        if (!m) { ng.push(`${at}: 場が出ていない`); continue; }
        if (m.top < m.band) ng.push(`${at}: 頭が上の段の字に掛かる(頭 ${m.top}・字の下 ${m.band})`);
        if (!m.above && m.bottom > m.say + 1) ng.push(`${at}: 足がセリフに隠れる(足 ${m.bottom}・セリフ ${m.say})`);
        if (m.top < m.sc[0] || m.bottom > m.sc[1] + 1) ng.push(`${at}: 場の外へ出る`);
        if (up && up.gap < 0) ng.push(`${at}: ${up.by}と、頭が上の段に入る(${up.gap}px)`);
        if (m.h < 56) ng.push(`${at}: 小さすぎる(${m.h}px)`);
        if (m.cut.length) ng.push(`${at}: ボタンの字が切れる(${m.cut.join('・')})`);
      }
    }
    await page.close();
  } })); } finally { await browser.close(); server.close(); }
  ng.slice(0, 30).forEach((x) => console.log('NG:', x)); errs.slice(0, 3).forEach((x) => console.log('NG: ページのエラー', x));
  console.log(ng.length || errs.length ? `NG ${ng.length + errs.length} 件(${n}通り)` : `OK: 育成の画面のモンスターが頭から足まで見える(${n}通り・${B4 ? '新しい見た目' : '今の見た目'})`);
  process.exit(ng.length || errs.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
