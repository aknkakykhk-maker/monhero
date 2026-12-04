#!/usr/bin/env node
// モンサクの助手ごとの育成画面の見た目(案B「額縁ごと替える」・β3 の試し・台帳 r1204-008 追記7・r1204-022 追記1)を実ブラウザで撮って確かめる。2026-12-04 クラフト
//   みゅあ・あつ・ききの育成ホームとトレーニングの画面を、切替 切(いま)/入(案B)で撮り、次を見る:
//   ① 切のときは何も変わらない(.lk も名札も帯も無い) ② 入のときは地・名札・独自の仕組みの帯(登録があるとき)・切り札のボタンが出る
//   ③ 横にはみ出さない・切り札のボタンは 44px 以上・帯の字は 10px 以上 ④ 低い画面(320×568)は帯を出さず、上の帯の中の小さいゲージが右にはみ出さない
//   ⑤ 中身の登録(MSX_AIDX_UI)が無い助手は帯もボタンも出さない ⑥ ページのエラーが出ない
//   独自の仕組みの中身はほかの会話が作るので、ここでは見本の中身を登録して撮る(数は見本の値)
//   node tools/success/monsuc-aid-look-shoot.js        SHOT_DIR=<フォルダ> で置き場(既定は一時フォルダ)
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = process.env.SHOT_DIR || path.join(require('os').tmpdir(), 'monsuc-aid-look'); // 止め絵は重いのでリポジトリに置かない
let chromium;
try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので撮れません'); process.exit(0); }
const { quietBootSeed, updateNoticeSeed } = require(path.resolve(__dirname, '..', 'boot', 'quiet-boot-seed'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok || process.env.VERBOSE) console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

// 途中の育成を決まった手で作る(success-shoot.js の makeRun を、助手を選べる形にした写し)
const makeRun = async (aid, hpTo = null) => {
  /* global msxLoad, msxSuc */
  await msxLoad();
  const SUC = msxSuc.SUC;
  const team = ['Tiger', 'Undine', 'Golem', 'Pixie', 'Suezo', 'Kyubi'].filter((x) => SUC.speciesList.includes(x)).map((species) => ({ kind: 'base', species }));
  let s = SUC.newRun({ id: `look-${aid}`, species: 'Mocchi', aid, team, aidBondLv: 4, carry: ['dango'], bag: { juice: 1 } });
  let guard = 0;
  while (s.turn < 13 && !s.over && guard++ < 200) {
    const v = SUC.peek(s);
    let a;
    if (v.can.includes('cond')) a = { kind: 'cond' };
    else if (v.can.includes('retry')) a = { kind: 'retry' };
    else if (s.hp < s.hpMax * 0.45) a = { kind: 'rest' };
    else {
      const keys = Object.keys(v.cards).filter((k) => k.startsWith('light:') || k.startsWith('train:'));
      keys.sort((x, y) => (v.cards[y].mult - v.cards[x].mult));
      a = { kind: v.cards[keys[0]].kind, stat: v.cards[keys[0]].stat };
    }
    s = SUC.act(s, a).state;
    if (SUC.peek(s).issa) s = SUC.issa(s, 'none').state;
    s = SUC.endTurn(s).state;
    let g2 = 0; while (s.battle && g2++ < 5) { const opp = SUC.opponents(s); s = SUC.settle(s, opp.map(() => true)).state; }
  }
  s = { ...s, hp: Number.isFinite(hpTo) ? hpTo : Math.round(s.hpMax * 0.92) }; // ききの線(体力90)の上で撮る。hpTo で線の下も
  return { v: 1, id: s.id, s, nick: 'もちまる', colors: [], from: { base: 'Mocchi' }, items: ['juice'], used: 0, phase: 'main', out: null, log: [], startAt: 1 };
};
// 見本の中身(ほかの会話が作る物の形だけ真似る)
const registerSample = (which) => {
  /* global MSX_AIDX_UI */
  for (const k of Object.keys(MSX_AIDX_UI)) delete MSX_AIDX_UI[k];
  if (!which) return;
  MSX_AIDX_UI.mua = { gauge: () => ({ kind: 'pips', n: 4, max: 5, label: 'エール', note: 'あと1で声援' }), button: () => ({ label: '✨ 声援', disabled: true }) };
  MSX_AIDX_UI.atsu = { gauge: () => ({ kind: 'tickets', n: 2, max: 3, label: 'アレンジ', note: 'のこり2回' }), button: () => ({ label: '🔀 組替え' }) };
  MSX_AIDX_UI.kiki = { gauge: (s) => ({ kind: 'bar', n: s.hp, max: s.hpMax, label: '入魂', line: Math.min(1, 90 / s.hpMax), ready: s.hp >= 90, note: s.hp >= 90 ? 'いけまつ' : 'あと' + (90 - s.hp) }), button: (s) => ({ label: '🔥 入魂', disabled: s.hp < 90 }) };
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
  let n = 0;
  try {
    for (const [w, h, tag] of [[390, 844, ''], [320, 568, '-s320']]) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
      await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (r) => r.abort());
      await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed());
      await page.addInitScript(() => { try { localStorage.setItem('mh_monsuc_beta_v1', JSON.stringify({ v: 1, seen: { open: 1, firstend: 1, prep: 1, team: 1, bring: 1, turn: 1, train: 1, result: 1, rest: 1, shugyo: 1, cup: 1, match: 1, rematch: 1, event: 1, awake: 1, retire: 1, scn: 1 } })); } catch (e) {} });
      await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
      await page.waitForFunction(() => typeof MonheroSuccessScreen === 'function' && typeof msxLoad === 'function' && typeof MSX_AIDX_UI === 'object', undefined, { timeout: 90000 });
      // [名前, 切替, 見本の中身, デバッグの入口]
      const modes = [['now', false, true, true], ['B', true, true, true], ['Bnoui', true, false, true], ['Bnodbg', true, true, false], ['Bwait', true, true, true]];
      for (const aid of ['mua', 'atsu', 'kiki']) {
        for (const screen of ['home', 'train']) {
          for (const [mode, on, ui, dbg] of modes) {
            if ((mode === 'Bnoui' || mode === 'Bnodbg') && (tag || screen !== 'train')) continue;
            if (mode === 'Bwait' && (tag || aid !== 'kiki' || screen !== 'home')) continue; // 線の下(灯る前)はききのホームだけ // 中身なし・入口が違うは縦のトレーニングだけで見る
            await page.evaluate(async ({ aid, mk, rs, on, ui, dbg, hpTo }) => {
              // eslint-disable-next-line no-new-func
              const make = new Function(`return (${mk})`)(); const reg = new Function(`return (${rs})`)();
              if (window.__msxRoot) { window.__msxRoot.unmount(); window.__msxRoot = null; }
              if (on) localStorage.setItem('mh_monsuc_dbg_aidlook_v1', '1'); else localStorage.removeItem('mh_monsuc_dbg_aidlook_v1');
              reg(ui);
              const run = await make(aid, hpTo); localStorage.setItem(MSX_KEYS.run, JSON.stringify(run)); // eslint-disable-line no-undef
              const el = document.getElementById('msx-shot') || Object.assign(document.createElement('div'), { id: 'msx-shot' });
              document.body.appendChild(el);
              window.__msxRoot = ReactDOM.createRoot(el);
              window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4, debug: dbg }));
            }, { aid, mk: makeRun.toString(), rs: registerSample.toString(), on, ui, dbg, hpTo: mode === 'Bwait' ? 60 : null });
            await page.waitForSelector('[data-msx-view="home"]', { timeout: 30000 });
            const clickRe = (src) => page.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('.msx button')].find((x) => r.test(x.innerText || '') && !x.disabled); if (b) b.click(); return !!b; }, src);
            await clickRe('続きから'); await page.waitForTimeout(700);
            if (screen === 'train') { await clickRe('^💪 トレーニング'); await page.waitForTimeout(700); }
            const m = await page.evaluate(() => {
              const vis = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return cs.display !== 'none' && r.width > 0 && r.height > 0 ? r : null; };
              const root = document.querySelector('.msx');
              const strip = vis(document.querySelector('.lk-strip')); const mini = vis(document.querySelector('.lk-mini')); const sp = vis(document.querySelector('.lk-sp'));
              const bb = document.querySelector('.lk-strip .lk-bar b'); const barPct = bb ? Math.round(parseFloat(bb.style.width)) : null;
              const name = vis(document.querySelector('.lk-name')); const gs = document.querySelector('[data-msx-aidx-gauge]'); const ready = gs ? gs.getAttribute('data-msx-aidx-ready') : null; const note = gs && gs.querySelector('.lk-n') ? gs.querySelector('.lk-n').innerText : ''; const go = vis(document.querySelector('.v-ft button.go'));
              const fonts = [...document.querySelectorAll('.lk-strip span, .lk-mini, .lk-name, .lk-sp')].filter((x) => vis(x)).map((x) => parseFloat(getComputedStyle(x).fontSize));
              return { lk: !!(root && root.classList.contains('lk')), hscroll: document.documentElement.scrollWidth > window.innerWidth + 1, iw: window.innerWidth,
                strip: strip ? Math.round(strip.height) : 0, mini: mini ? Math.round(mini.right) : 0, sp: sp ? Math.round(Math.min(sp.width, sp.height)) : 0, name: !!name,
                goW: go ? Math.round(go.width) : 0, ready, note, barPct, minFont: fonts.length ? Math.min(...fonts) : null };
            });
            const nm = `${aid}-${screen}-${mode}${tag}`;
            check(`${nm}: 横にはみ出さない`, !m.hscroll);
            if (mode === 'now' || mode === 'Bnodbg') check(`${nm}: 見た目は今のまま(切・デバッグの入口でない)`, !m.lk && !m.name && !m.strip && !m.mini && !m.sp, JSON.stringify(m));
            if (mode === 'B') {
              check(`${nm}: 助手の見た目が出る・名札は縦だけ(低い画面は場面が小さいので隠す)`, m.lk && (tag ? !m.name : m.name), JSON.stringify(m));
              if (tag) check(`${nm}: 低い画面は帯を出さず、帯の中のゲージが右にはみ出さない`, !m.strip && m.mini > 0 && m.mini <= m.iw - 4, JSON.stringify(m));
              else check(`${nm}: 上の帯の下にゲージの帯`, m.strip >= 30 && !m.mini, JSON.stringify(m));
              if (screen === 'train') check(`${nm}: 切り札のボタンが 44px 以上・主なボタンも押せる幅`, m.sp >= 44 && m.goW >= 120, JSON.stringify(m));
              check(`${nm}: 字は 10px 以上`, m.minFont == null || m.minFont >= 10, String(m.minFont));
            }
            if (mode === 'B' && aid === 'kiki' && !tag) check(`${nm}: ききは体力90以上でしるしが灯り「いけまつ」`, m.ready === 'true' && m.note === 'いけまつ', JSON.stringify(m));
            if (mode === 'Bwait') check(`${nm}: ききは体力90未満でしるしが灰色・あと何か・棒は体力の割合(60/最大)`, m.ready === 'false' && /^あと\d+$/.test(m.note) && m.barPct > 0 && m.barPct < 70, JSON.stringify(m));
            if (mode === 'Bnoui') check(`${nm}: 中身の登録が無ければ帯もボタンも出さない(名札は出る)`, m.lk && m.name && !m.strip && !m.sp, JSON.stringify(m));
            if (mode === 'now' || mode === 'B' || mode === 'Bwait') { await page.screenshot({ path: path.join(OUT, `${nm}.png`) }); n++; }
          }
        }
      }
      await page.close();
    }
  } finally { await browser.close(); server.close(); }
  check('ページのエラーが出ない', errors.length === 0, errors.slice(0, 3).join(' / '));
  console.log(`撮った止め絵: ${n} 枚 → ${OUT}`);
  console.log(failed ? `NG monsuc-aid-look-shoot: ${failed} 件` : 'OK monsuc-aid-look-shoot: 切は今のまま・入は名札と帯とボタン・はみ出しなし・押せる物は44px以上・字は10px以上');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
