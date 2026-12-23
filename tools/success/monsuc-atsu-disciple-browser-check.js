#!/usr/bin/env node
// あつの弟子(β3・r1205-018 追記1)の画面を実ブラウザで確かめる。2026-12-05 クラフト
//   幅 390・320 で、印のある あつ の育成(弟子Lv4・弟子が来ている札)のトレーニングの画面を開き、次を見る:
//   ① 弟子の札に「弟子 Lv4」の印・上がる量に弟子の分(+4%)が入る・名前と印が横にはみ出さない
//   ② その札でトレーニング → 結果に弟子Lvが上がった知らせ(Lv.4 → Lv.5)・保存の ds.lv が 5
//   ③ 弟子Lv6(一人前)は「一番弟子」の帯・友情タッグの表示 ④ 始める画面の「弟子」の行(6人の顔・おすすめの⭐)
//   ⑤ Lv5 → 6 で節目の弟子イベント(r1205-043): 選ぶ窓 → 任せてみる → 二番弟子を選ぶ → 結果・保存に ds2・技の段
//   ⑤ 印の無い育成(みゅあ)には出ない ⑥ ページのエラーが出ない ⑦ 弟子のイベントの途中で閉じても、続きから進める
//   node tools/success/monsuc-atsu-disciple-browser-check.js      SHOT_DIR=<フォルダ> で止め絵の置き場(既定は一時フォルダ)
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = process.env.SHOT_DIR || path.join(require('os').tmpdir(), 'monsuc-atsu-disciple');
let chromium;
try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
const { quietBootSeed, updateNoticeSeed } = require(path.resolve(__dirname, '..', 'boot', 'quiet-boot-seed'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok || process.env.VERBOSE) console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

// 途中の育成を決まった手で作る(monsuc-aid-look-shoot.js の makeRun に、あつ流アレンジの印を足した形)
const makeRun = async (aid, lv) => {
  /* global msxLoad, msxSuc */
  await msxLoad();
  const SUC = msxSuc.SUC;
  const team = ['Tiger', 'Undine', 'Golem', 'Pixie', 'Suezo', 'Kyubi'].filter((x) => SUC.speciesList.includes(x)).map((species) => ({ kind: 'base', species }));
  let s = SUC.newRun({ id: `arr-${aid}`, species: 'Mocchi', aid, team, aidBondLv: 4, carry: ['dango'], bag: { juice: 1 }, atsuArrange3: true });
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
  if (s.ds) { const v = SUC.peek(s); const keys = Object.keys(v.cards).filter((k) => k.startsWith('train:') && v.cards[k].members.length); keys.sort((x, y) => (v.cards[y].members.length - v.cards[x].members.length)); const c = v.cards[keys[0]]; s = { ...s, ds: { i: c.members[0], lv } }; s.__dscStat = c.stat; }
  return { v: 1, id: s.id, s, nick: 'もちまる', colors: [], from: { base: 'Mocchi' }, items: ['juice'], used: 0, phase: 'main', out: null, log: [], startAt: 1 };
};

(async () => {
  const server = await new Promise((r) => { const s = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => r(s)); });
  const port = server.address().port;
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  fs.mkdirSync(OUT, { recursive: true });
  try {
    for (const [w, h] of [[390, 844], [320, 568]]) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
      await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (r) => r.abort());
      await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed());
      await page.addInitScript(() => { try { localStorage.setItem('mh_monsuc_beta_v1', JSON.stringify({ v: 1, seen: { open: 1, firstend: 1, prep: 1, team: 1, bring: 1, turn: 1, train: 1, result: 1, rest: 1, shugyo: 1, cup: 1, match: 1, rematch: 1, event: 1, awake: 1, care: 1 } })); } catch (_) {} });
      await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
      await page.waitForFunction(() => typeof MonheroSuccessScreen === 'function' && typeof msxLoad === 'function' && typeof MsxDscBadge === 'function', undefined, { timeout: 90000 });
      const open = async (aid, lv) => {
        const stat = await page.evaluate(async ({ aid, lv, mk }) => {
          // eslint-disable-next-line no-new-func
          const make = new Function(`return (${mk})`)();
          if (window.__msxRoot) { window.__msxRoot.unmount(); window.__msxRoot = null; }
          localStorage.removeItem('mh_monsuc_dbg_aidlook_v1');
          const run = await make(aid, lv); const st = run.s.__dscStat || null; delete run.s.__dscStat;
          localStorage.setItem(MSX_KEYS.run, JSON.stringify(run)); // eslint-disable-line no-undef
          const el = document.getElementById('msx-shot') || Object.assign(document.createElement('div'), { id: 'msx-shot' });
          document.body.appendChild(el);
          window.__msxRoot = ReactDOM.createRoot(el);
          window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4, debug: true }));
          return st;
        }, { aid, lv, mk: makeRun.toString() });
        await page.waitForSelector('[data-msx-view="home"]', { timeout: 30000 });
        const clickRe = (src) => page.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('.msx button')].find((x) => r.test(x.innerText || '') && !x.disabled); if (b) b.click(); return !!b; }, src);
        await clickRe('続きから'); await page.waitForTimeout(700);
        await clickRe('^(?:💪\\s*)?トレーニング\\s'); await page.waitForTimeout(700);
        if (stat) { await page.evaluate((k) => { const el = [...document.querySelectorAll('[data-msx-train-scrub] button.v-tr')][MSX_STATS.indexOf(k)]; if (el) el.click(); }, stat); await page.waitForTimeout(400); } // eslint-disable-line no-undef
        return stat;
      };
      const badge = () => page.evaluate(() => {
        const b = document.querySelector('[data-msx-dsc-badge]'); if (!b) return null; const cm = b.closest('.v-cm'); const r = cm.getBoundingClientRect(); const br = b.getBoundingClientRect(); const tr = document.createRange(); tr.selectNodeContents(b); const tx = tr.getBoundingClientRect();
        return { text: b.innerText, card: cm.innerText.replace(/\s+/g, ' '), tag: cm.classList.contains('tag'), tagBar: /友情タッグ/.test((document.querySelector('.msx') || {}).innerText || ''),
          // 木の画面(印 monsucBeta4)は、印を札の角に付ける形で、札の左右へ少し出る。画面の中にあり、印の字がほかの札に掛からなければよい
          inside: br.right <= window.innerWidth && br.top >= 0 && (document.querySelector('.msx.kit') ? br.left >= 0 && [...document.querySelectorAll('.v-cm')].every((c) => { const q = c.getBoundingClientRect(); return c === cm || !q.width || tx.right <= q.left + 1 || tx.left >= q.right - 1 || br.bottom <= q.top + 1 || br.top >= q.bottom - 1; }) : br.left >= r.left), iw: window.innerWidth, hscroll: document.documentElement.scrollWidth > window.innerWidth + 1 };
      });
      const tag = `${w}`;
      // ① 弟子Lv4
      const stat = await open('atsu', 4);
      let b = await badge();
      if (!b) { // 札の選び方が分からないときは、6つの札を順に押して弟子の印が出る札を探す
        for (const k of ['life', 'pow', 'wise', 'hit', 'eva', 'tough']) { await page.evaluate((k) => { const el = [...document.querySelectorAll('[data-msx-train-scrub] button.v-tr')][MSX_STATS.indexOf(k)]; if (el) el.click(); }, k); await page.waitForTimeout(250); b = await badge(); if (b) break; }
      }
      check(`${tag} 弟子の札に「弟子 Lv4」の印・上がる量 +4% 以上`, !!b && /弟子 Lv4/.test(b.text) && (() => { const m = /(?:上がる量 )?\+(\d+)%/.exec(b.card); return m && Number(m[1]) >= 4; })(), JSON.stringify(b) + ` stat=${stat}`);
      check(`${tag} 弟子の印が画面からはみ出さない・横に流れない`, !!b && b.inside && !b.hscroll, JSON.stringify(b));
      await page.screenshot({ path: path.join(OUT, `train-${tag}.png`) });
      // ② トレーニングする
      await page.evaluate(() => { const g = document.querySelector('.v-ft .go'); if (g) g.click(); });
      const up = await page.waitForSelector('[data-msx-dsc-up]', { timeout: 10000 }).then(() => true).catch(() => false);
      const lv = await page.evaluate(() => { try { return JSON.parse(localStorage.getItem(MSX_KEYS.run)).s.ds.lv; } catch (_) { return null; } }); // eslint-disable-line no-undef
      const upTx = up ? await page.evaluate(() => document.querySelector('[data-msx-dsc-up]').innerText) : '';
      check(`${tag} 結果に弟子Lvの知らせ(Lv.4 → Lv.5)・保存の弟子Lvが5`, up && /Lv\.4 → Lv\.5/.test(upTx) && lv === 5, `up=${up} lv=${lv} ${upTx}`);
      if (up) await page.screenshot({ path: path.join(OUT, `result-${tag}.png`) });
      // ③ 相棒
      await open('atsu', 6); // 一番弟子は Lv6 で一人前(r1205-043)
      b = await badge();
      if (!b) { for (const k of ['life', 'pow', 'wise', 'hit', 'eva', 'tough']) { await page.evaluate((k) => { const el = [...document.querySelectorAll('[data-msx-train-scrub] button.v-tr')][MSX_STATS.indexOf(k)]; if (el) el.click(); }, k); await page.waitForTimeout(250); b = await badge(); if (b) break; } }
      check(`${tag} 弟子Lv6(一人前)は「一番弟子」の帯・友情タッグの表示`, !!b && /一番弟子/.test(b.text) && b.tag && (/タッグ/.test(b.card) || b.tagBar), JSON.stringify(b));
      await page.screenshot({ path: path.join(OUT, `partner-${tag}.png`) });
      // ⑤ 節目の弟子イベント(Lv5 → 6)→ 任せてみる → 二番弟子を迎える
      await open('atsu', 5);
      for (const k of ['life', 'pow', 'wise', 'hit', 'eva', 'tough']) { if (await badge()) break; await page.evaluate((k) => { const el = [...document.querySelectorAll('[data-msx-train-scrub] button.v-tr')][MSX_STATS.indexOf(k)]; if (el) el.click(); }, k); await page.waitForTimeout(250); } // eslint-disable-line no-undef
      await page.evaluate(() => { const g = document.querySelector('.v-ft .go'); if (g) g.click(); });
      await page.waitForSelector('[data-msx-dsc-up]', { timeout: 10000 }).catch(() => {});
      for (let k = 0; k < 10 && !(await page.$('[data-msx-dsc-ev]')); k++) {
        await page.evaluate(() => { const r = document.querySelector('[data-msx-react-how]'); if (r) { r.click(); return; } const g = document.querySelector('.v-ft .go'); if (g) g.click(); }); await page.waitForTimeout(500);
      }
      const evIn = await page.evaluate(() => { const e = document.querySelector('[data-msx-dsc-ev]'); if (!e) return null; const bs = [...document.querySelectorAll('[data-msx-dsc-pick]')].filter((b) => b.tagName === 'BUTTON');
        return { kind: e.getAttribute('data-msx-dsc-ev'), picks: bs.map((b) => b.getAttribute('data-msx-dsc-pick')), inside: bs.every((b) => { const r = b.getBoundingClientRect(); return r.bottom <= window.innerHeight + 1 && r.height >= 44; }), hscroll: document.documentElement.scrollWidth > window.innerWidth + 1 }; });
      check(`${tag} Lv6 で節目の弟子イベント・答えが3つ(任せてみる つき)・押せる大きさで画面の中`, !!evIn && evIn.kind === 'mile6' && evIn.picks.join() === 'hard,praise,trust' && evIn.inside && !evIn.hscroll, JSON.stringify(evIn));
      await page.screenshot({ path: path.join(OUT, `dsev-${tag}.png`) });
      await page.evaluate(() => { const b = document.querySelector('button[data-msx-dsc-pick="trust"]'); if (b) b.click(); }); await page.waitForTimeout(400);
      const grad = await page.evaluate(() => { const e = document.querySelector('[data-msx-dsc-next-pick]'); return e ? { faces: document.querySelectorAll('[data-msx-dsc2-face]').length, off: document.querySelectorAll('[data-msx-dsc2-face]:disabled').length, hscroll: document.documentElement.scrollWidth > window.innerWidth + 1 } : null; });
      check(`${tag} 一人前の場面: 二番弟子を選ぶ顔(一番弟子は選べない)`, !!grad && grad.faces >= 2 && grad.off === 1 && !grad.hscroll, JSON.stringify(grad));
      await page.screenshot({ path: path.join(OUT, `dsev-grad-${tag}.png`) });
      await page.evaluate(() => { const b = document.querySelector('[data-msx-dsc2-ok]'); if (b) b.click(); }); await page.waitForTimeout(500);
      const res = await page.evaluate(() => { const e = document.querySelector('[data-msx-dsc-res]'); let s = null; try { s = JSON.parse(localStorage.getItem(MSX_KEYS.run)).s; } catch (_) { s = null; } return { res: e ? e.getAttribute('data-msx-dsc-res') : null, txt: e ? e.innerText : '', ds2: s && s.ds2 ? s.ds2 : null, tk: s && s.ds ? s.ds.tk : null, ev: s ? s.dsEv || null : 'x' }; }); // eslint-disable-line no-undef
      check(`${tag} 結果: 技を覚えた・二番弟子を迎えた・保存に ds2 と技の段1`, res.res === 'trust' && /技/.test(res.txt) && /二番弟子/.test(res.txt) && res.ds2 && res.ds2.lv === 0 && res.tk === 1 && !res.ev, JSON.stringify(res));
      await page.screenshot({ path: path.join(OUT, `dsev-res-${tag}.png`) });
      await page.evaluate(() => { const b = document.querySelector('[data-msx-dsc-next]'); if (b) b.click(); }); await page.waitForTimeout(500);
      check(`${tag} 次へで弟子イベントの窓が閉じる`, !(await page.$('[data-msx-dsc-ev]')));
      // ⑦ 弟子のイベントの途中で閉じて「続きから」(2026-12-22 総点検6番: 毎ターンの画面へ戻り、何を押しても進まなくなっていた)
      //   選ぶ前・選んだあと・もう止まっている保存(phase が main なのに行動済み)・その印も無い保存の4通りで、次のターンまで行ける
      if (w === 390) for (const how of ['選ぶ前', '選んだあと', '止まった保存', '印の無い保存']) {
        const made = await page.evaluate(async ({ mk, how }) => {
          /* global MSX_KEYS */
          // eslint-disable-next-line no-new-func
          const run = await new Function(`return (${mk})`)()('atsu', 5); delete run.s.__dscStat;
          const SUC = msxSuc.SUC; let s = null; // eslint-disable-line no-undef
          for (const k of MSX_STATS) { const r = SUC.act(run.s, { kind: 'train', stat: k }); if (r.out.ok && r.state.dsEv) { s = r.state; break; } } // eslint-disable-line no-undef
          if (!s) return false;
          let out = { kind: 'train' }; let phase = 'dsev';
          if (how === '選んだあと') { const r = SUC.dscChoose(s, 'praise'); s = r.state; out = { ...out, dsPick: { ...r.out, hp0: s.hp, st0: s.stress } }; }
          if (how === '止まった保存') phase = 'main';
          if (how === '印の無い保存') { s = { ...s, dsEv: null }; phase = 'main'; out = null; }
          localStorage.setItem(MSX_KEYS.run, JSON.stringify({ ...run, s, phase, out }));
          if (window.__msxRoot) window.__msxRoot.unmount();
          window.__msxRoot = ReactDOM.createRoot(document.getElementById('msx-shot'));
          window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4, debug: true }));
          return s.turn;
        }, { mk: makeRun.toString(), how });
        await page.waitForSelector('[data-msx-view="home"]', { timeout: 30000 });
        await page.evaluate(() => { const b = [...document.querySelectorAll('.msx button')].find((x) => /続きから/.test(x.innerText || '') && !x.disabled); if (b) b.click(); });
        const turnOf = () => page.evaluate(() => JSON.parse(localStorage.getItem(MSX_KEYS.run)).s.turn);
        let turn = made; const seen = [];
        for (let k = 0; made && k < 14 && turn === made; k++) {
          await page.waitForTimeout(450);
          seen.push(await page.evaluate(() => { const b = document.querySelector('button[data-msx-dsc-pick="praise"]') || document.querySelector('[data-msx-dsc-next]') || document.querySelector('.v-ft .go'); if (b) b.click(); return b ? b.innerText.replace(/\s+/g, ' ').slice(0, 8) : '押す所なし'; }));
          turn = await turnOf();
        }
        check(`弟子のイベントの途中で閉じても、続きから次のターンへ進める(${how})`, !!made && turn === made + 1, `ターン ${made} → ${turn}・押した物 ${seen.join('/')}`);
      }
      // ④ 始める画面の行(部品だけを描く)
      const pick = await page.evaluate(async () => {
        if (window.__msxRoot) { window.__msxRoot.unmount(); window.__msxRoot = null; }
        const SUC = msxSuc.SUC; // eslint-disable-line no-undef
        const members = ['Tiger', 'Undine', 'Golem', 'Pixie', 'Suezo', 'Kyubi'].map((species) => SUC.memberOf({ kind: 'base', species }));
        const el = document.createElement('div'); el.id = 'msx-dsc-pick-shot'; el.style.cssText = 'position:fixed;left:0;top:0;right:0;z-index:999999'; document.body.appendChild(el); window.__msxRoot = ReactDOM.createRoot(el);
        const Box = () => { const [v, setV] = React.useState(null); return React.createElement('div', { className: 'msx', style: { padding: 10, background: '#0f172a' } }, React.createElement('div', { className: 'v-lmain' }, React.createElement(MsxDscPickRow, { SUC, members, species: 'Mocchi', value: v, onChange: setV }))); };
        window.__msxRoot.render(React.createElement(Box)); await new Promise((r) => setTimeout(r, 300));
        const row = document.querySelector('[data-msx-dsc-pick]'); const faces = document.querySelectorAll('[data-msx-dsc-face]').length;
        const first = row ? row.getAttribute('data-msx-dsc-pick') : null; const star = !!(row && row.textContent.includes('おすすめ')); const btn = document.querySelector('[data-msx-dsc-face="5"]'); if (btn) btn.click(); await new Promise((r) => setTimeout(r, 200));
        return { faces, star, first, after: document.querySelector('[data-msx-dsc-pick]').getAttribute('data-msx-dsc-pick'), hscroll: document.documentElement.scrollWidth > window.innerWidth + 1 };
      });
      check(`${tag} 始める画面: 弟子の行に6人の顔・おすすめ・押すと変わる`, pick.faces === 6 && pick.star && pick.after === '5' && !pick.hscroll, JSON.stringify(pick));
      await page.screenshot({ path: path.join(OUT, `pick-${tag}.png`), clip: { x: 0, y: 0, width: w, height: 200 } });
      // ⑤ みゅあ
      await open('mua', 0);
      check(`${tag} みゅあの育成: 弟子の印が出ない`, !(await page.$('[data-msx-dsc-badge]')));
      await page.close();
    }
  } finally { await browser.close(); server.close(); }
  check('ページのエラーが出ない', errors.length === 0, errors.slice(0, 3).join(' / '));
  console.log(`止め絵 → ${OUT}`);
  console.log(failed ? `NG monsuc-atsu-disciple-browser-check: ${failed} 件` : 'OK monsuc-atsu-disciple-browser-check: 弟子の帯・上がる量・Lvの知らせ・一番弟子・節目のイベントと二番弟子・始める画面の行・印の無い育成には出ない');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
