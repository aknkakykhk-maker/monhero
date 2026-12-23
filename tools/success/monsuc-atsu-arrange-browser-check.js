#!/usr/bin/env node
// あつ流アレンジ(β3・r1204-008)の画面を実ブラウザで確かめる。2026-12-04 クラフト(ミハリの確認 #8713 の指摘を受けて)
//   幅 390・320 で、印のある あつ の育成のトレーニングの画面を開き、次を見る:
//   ① 助手ごとの見た目が切: 帯「🔀 あつ流アレンジ(残り3)」が出る・枠のボタンは出ない
//   ② 見た目が入: 帯は出さず、枠のゲージ(★3つ)と枠のボタン「🔀 アレンジ」が出る(二重に出ない)
//   ③ 能力を選ぶ札: 下の「やめる」「これでいく」が能力のボタンに重ならない・横にはみ出さない
//   ④ 3つ選んで決める → カットイン → 結果に「🔀アレンジ」の印・使った回数が1つ増える
//   ⑤ 印の無い育成(みゅあ)には帯も枠のボタンも出ない ⑥ ページのエラーが出ない
//   ⑦ 育成の画面(ホーム)でも残りの回数が字で見え、使い切ったら「使い切った」と出る(r1205-017)
//   node tools/success/monsuc-atsu-arrange-browser-check.js      SHOT_DIR=<フォルダ> で止め絵の置き場(既定は一時フォルダ)
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = process.env.SHOT_DIR || path.join(require('os').tmpdir(), 'monsuc-atsu-arrange');
let chromium;
try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
const { quietBootSeed, updateNoticeSeed } = require(path.resolve(__dirname, '..', 'boot', 'quiet-boot-seed'));
const beta4 = require('./beta4-copy'); const B4 = beta4.B4; // 印 monsucBeta4 が入(または MSX_B4=1)のときは、β4 で始めた育成と β4 の回数で見る
const MAX = B4 ? 4 : 3;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok || process.env.VERBOSE) console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

// 途中の育成を決まった手で作る(monsuc-aid-look-shoot.js の makeRun に、あつ流アレンジの印を足した形)
const makeRun = async (aid, b4) => {
  /* global msxLoad, msxSuc */
  await msxLoad();
  const SUC = msxSuc.SUC;
  const team = ['Tiger', 'Undine', 'Golem', 'Pixie', 'Suezo', 'Kyubi'].filter((x) => SUC.speciesList.includes(x)).map((species) => ({ kind: 'base', species }));
  let s = SUC.newRun({ id: `arr-${aid}`, species: 'Mocchi', aid, team, aidBondLv: 4, carry: ['dango'], bag: { juice: 1 }, atsuArrange3: true, ...(b4 ? { rankBeta4: true, assistFit: true, hpAssist3: true, uketsugu3: true, aidSkill3: true } : {}) });
  let guard = 0;
  while (s.turn < 13 && !s.over && guard++ < 200) {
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
  const server = await new Promise((r) => { const s = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); const on = beta4.body(f); if (on !== null) { res.end(on); return; } fs.createReadStream(f).pipe(res); }); s.listen(0, () => r(s)); });
  const port = server.address().port;
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  fs.mkdirSync(OUT, { recursive: true });
  try {
    for (const [w, h] of [[390, 844], [320, 568]]) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.SHOT_DPR) === 2 ? 2 : 1 }); // SHOT_DPR=2 … ヘルプの絵を撮るとき(monsuc-b3-help-shoot.js)
      page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
      await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (r) => r.abort());
      await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed());
      await page.addInitScript(() => { try { localStorage.setItem('mh_monsuc_beta_v1', JSON.stringify({ v: 1, seen: { open: 1, firstend: 1, prep: 1, team: 1, bring: 1, turn: 1, train: 1, result: 1, rest: 1, shugyo: 1, cup: 1, match: 1, rematch: 1, event: 1, awake: 1, care: 1 } })); } catch (_) {} });
      await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
      await page.waitForFunction(() => typeof MonheroSuccessScreen === 'function' && typeof msxLoad === 'function' && typeof MSX_AIDX_UI === 'object', undefined, { timeout: 90000 });
      const open = async (aid, look, opt = {}) => {
        await page.evaluate(async ({ aid, mk, look, arrN, callName, b4 }) => {
          // eslint-disable-next-line no-new-func
          const make = new Function(`return (${mk})`)();
          if (window.__msxRoot) { window.__msxRoot.unmount(); window.__msxRoot = null; }
          if (look) localStorage.setItem('mh_monsuc_dbg_aidlook_v1', '1'); else localStorage.removeItem('mh_monsuc_dbg_aidlook_v1');
          const run = await make(aid, b4); if (Number.isInteger(arrN)) run.s = { ...run.s, arrN }; localStorage.setItem(MSX_KEYS.run, JSON.stringify(run)); // eslint-disable-line no-undef
          const el = document.getElementById('msx-shot') || Object.assign(document.createElement('div'), { id: 'msx-shot' });
          document.body.appendChild(el);
          window.__msxRoot = ReactDOM.createRoot(el);
          window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => callName, bondLvOf: () => 4, debug: true }));
        }, { aid, mk: makeRun.toString(), look, b4: B4, arrN: opt.arrN, callName: process.env.SHOT_CALLNAME || 'けんささん' }); // SHOT_CALLNAME … 紹介の絵を撮るときの呼び名(monsuc-aid-guide-shoot.js)
        await page.waitForSelector('[data-msx-view="home"]', { timeout: 30000 });
        const clickRe = (src) => page.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('.msx button')].find((x) => r.test(x.innerText || '') && !x.disabled); if (b) b.click(); return !!b; }, src);
        await clickRe('続きから'); await page.waitForTimeout(700);
        if (opt.home) return;
        await clickRe('^(?:💪 )?トレーニング'); await page.waitForTimeout(700);
      };
      const tag = `${w}`;
      const seen = () => page.evaluate(() => {
        const vis = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return getComputedStyle(el).display !== 'none' && r.width > 0 && r.height > 0 ? r : null; };
        return { bar: !!vis(document.querySelector('[data-msx-arr-bar]')), barTx: (document.querySelector('[data-msx-arr-bar]') || {}).innerText || '', frameBtn: !!vis(document.querySelector('[data-msx-aidx-btn="atsu"]')),
          gauge: document.querySelector('[data-msx-aidx-gauge="atsu"]') ? document.querySelectorAll('[data-msx-aidx-gauge="atsu"] .lk-pips i.on').length : null, hscroll: document.documentElement.scrollWidth > window.innerWidth + 1 };
      });
      // ① 見た目が切
      await open('atsu', false);
      let m = await seen();
      if (B4) check(`${tag} β4: いつも助手ごとの見た目(帯は出ず、枠のボタンが出る)`, !m.bar && m.frameBtn, JSON.stringify(m)); // β4 で始めた育成には、見た目が切の形が無い
      else check(`${tag} 見た目が切: 帯が出る(残り3)・枠のボタンは出ない`, m.bar && /残り3/.test(m.barTx) && !m.frameBtn, JSON.stringify(m));
      // ③ 札を開く
      await page.click(B4 ? '[data-msx-aidx-btn="atsu"]' : '[data-msx-arr-open]'); await page.waitForTimeout(300);
      const lay = await page.evaluate(() => {
        const sts = [...document.querySelectorAll('[data-msx-arr-stat]')].map((b) => b.getBoundingClientRect());
        const ft = document.querySelector('.msx-arr-sheet .arr-ft'); const fr = ft ? ft.getBoundingClientRect() : null;
        const pn = document.querySelector('.msx-arr-sheet .pn').getBoundingClientRect();
        return { n: sts.length, stBottom: Math.max(...sts.map((r) => r.bottom)), ftTop: fr ? fr.top : null, ftPos: ft ? getComputedStyle(ft).position : null, pnRight: pn.right, iw: window.innerWidth, hscroll: document.documentElement.scrollWidth > window.innerWidth + 1 };
      });
      check(`${tag} 札: 能力のボタン6つ・下のボタンが能力のボタンに重ならない`, lay.n === 6 && lay.ftTop != null && lay.ftTop >= lay.stBottom - 0.5 && lay.ftPos !== 'absolute', JSON.stringify(lay));
      check(`${tag} 札: 横にはみ出さない`, !lay.hscroll && lay.pnRight <= lay.iw + 0.5, JSON.stringify(lay));
      await page.screenshot({ path: path.join(OUT, `sheet-${tag}.png`) });
      // ④ 3つ選んで決める
      for (const k of ['wise', 'hit', 'pow']) await page.click(`[data-msx-arr-stat="${k}"]`);
      await page.click('[data-msx-arr-ok]'); await page.waitForTimeout(300);
      m = await seen();
      const setTx = B4 ? await page.evaluate(() => (document.querySelector('[data-msx-aidx-btn="atsu"]') || document.body).getAttribute('aria-pressed') || '') : m.barTx;
      check(`${tag} 決めたあと: ${B4 ? '枠のボタンが押した形になる' : '帯が「アレンジ中」になる'}`, B4 ? m.frameBtn && setTx === 'true' : m.bar && /アレンジ中/.test(m.barTx), JSON.stringify({ ...m, setTx }));
      await page.evaluate(() => { const b = document.querySelector('.v-ft .go'); if (b) b.click(); });
      const cut = await page.waitForSelector('[data-msx-arr-cut]', { timeout: 3000 }).then(() => true).catch(() => false);
      check(`${tag} カットインが出る`, cut);
      if (cut) {
        // 演1(r1205-043): 声援・一撃と同じ骨組みの大きな見せ場。立ち絵・決め台詞・選んだ3つの札(はじめては 2.5 秒なので、札が押し終わった所で撮る)
        await page.waitForTimeout(1300);
        const big = await page.evaluate(() => { const c = document.querySelector('[data-msx-ax-cut="atsu"]'); if (!c) return null; const r = c.getBoundingClientRect();
          return { who: !!c.querySelector('.who img'), cards: [...c.querySelectorAll('[data-msx-ax-card]')].map((x) => x.getAttribute('data-msx-ax-card')).join(), bub: (c.querySelector('.bub') || {}).innerText || '', inside: [...c.querySelectorAll('.cd,.bub')].every((x) => { const b = x.getBoundingClientRect(); return b.left >= r.left - 1 && b.right <= r.right + 1 && b.bottom <= r.bottom + 1; }) }; });
        check(`${tag} カットインは見せ場の形(立ち絵・吹き出し・選んだ順の札3枚・はみ出さない)`, !!big && big.who && big.cards === 'wise,hit,pow' && big.bub.length > 0 && big.inside, JSON.stringify(big));
        await page.screenshot({ path: path.join(OUT, `cut-${tag}.png`) });
      }
      await page.waitForSelector('[data-msx-arr-cut]', { state: 'detached', timeout: 5000 }).catch(() => {});
      const mark = await page.waitForSelector('[data-msx-arr-mark]', { timeout: 8000 }).then(() => true).catch(() => false);
      const used = await page.evaluate(() => { try { return JSON.parse(localStorage.getItem(MSX_KEYS.run)).s.arrN; } catch (_) { return null; } }); // eslint-disable-line no-undef
      check(`${tag} 結果に「🔀アレンジ」の印・使った回数が1つ増える`, mark && used === 1, `mark=${mark} arrN=${used}`);
      // ② 見た目が入
      await open('atsu', true);
      m = await seen();
      check(`${tag} 見た目が入: 帯は出さず、枠のボタンが出る(二重に出ない)`, !m.bar && m.frameBtn, JSON.stringify(m));
      if (w === 390) check(`${tag} 見た目が入: 枠のゲージは★が${MAX}つ灯る`, m.gauge === MAX, JSON.stringify(m));
      await page.click('[data-msx-aidx-btn="atsu"]'); await page.waitForTimeout(300);
      const sheet2 = await page.$('[data-msx-arr-sheet]');
      check(`${tag} 見た目が入: 枠のボタンで札が開く`, !!sheet2);
      await page.screenshot({ path: path.join(OUT, `look-${tag}.png`) });
      // ⑦ 育成の画面(ホーム)でも残りの回数が見える・使い切ったら「使い切った」(r1205-017)
      for (const [look, arrN] of (B4 ? [[true, 1], [true, MAX]] : [[false, 1], [false, MAX], [true, 1], [true, MAX]])) {
        await open('atsu', look, { arrN, home: true });
        const hv = await page.evaluate(() => {
          const vis = (el) => { if (!el) return ''; const r = el.getBoundingClientRect(); return getComputedStyle(el).display !== 'none' && r.width > 0 && r.height > 0 && r.right <= innerWidth + 0.5 ? (el.innerText || '').replace(/\s+/g, ' ') : ''; };
          return { chip: vis(document.querySelector('[data-msx-arr-chip]')), strip: vis(document.querySelector('[data-msx-aidx-gauge="atsu"]')), mini: vis(document.querySelector('[data-msx-aidx-mini="atsu"]')) };
        });
        const want = arrN >= MAX ? /使い切った/ : look && !hv.strip ? /★/ : new RegExp(String(MAX - 1)); // 低い画面は帯の中の★(灯っている数 = 残り)
        const tx = look ? `${hv.strip} ${hv.mini}` : hv.chip;
        check(`${tag} ホーム(見た目が${look ? '入' : '切'}・使った${arrN}回): 残りが見える`, want.test(tx) && (look ? !hv.chip : true), JSON.stringify(hv));
        await page.screenshot({ path: path.join(OUT, `home-${tag}-${look ? 'look' : 'plain'}-${arrN}.png`) });
      }
      // ⑤ 印の無い育成
      await open('mua', false);
      m = await seen();
      check(`${tag} みゅあの育成: 帯も枠のボタンも出ない`, !m.bar && !m.frameBtn, JSON.stringify(m));
      await page.close();
    }
  } finally { await browser.close(); server.close(); }
  check('ページのエラーが出ない', errors.length === 0, errors.slice(0, 3).join(' / '));
  console.log(`止め絵 → ${OUT}`);
  console.log(failed ? `NG monsuc-atsu-arrange-browser-check: ${failed} 件` : 'OK monsuc-atsu-arrange-browser-check: 帯と枠は二重に出ない・札の下のボタンは重ならない・使うと回数が減る・印の無い育成には出ない');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
