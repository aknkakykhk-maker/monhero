#!/usr/bin/env node
// 遠征を GOD で受け取る時の「勇者の証片」が、受け取る前・「おかえり!」・旅の記録に出て、増える数と同じか(2026-12-26・点検8)
//   どの大きさでも、5つ目の行で難易度やボタンが隠れない・「おかえり!」の札がボタンの裏に入らない・名前に折り返しの印「|」が出ない。GOD でない時は証片を出さない
//   node tools/run/expedition-shard-check.js     (約1分。仮のセーブと画面の開き方は expedition-autobreak-check.js の物を使う)
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module'), file = path.join(__dirname, 'expedition-autobreak-check.js');
process.env.ONLY = 'x'; process.env.PORT = process.env.PORT || '8964';
const whole = fs.readFileSync(file, 'utf8').replace(/^#!.*\n/, ''), cut = whole.indexOf('const SCENES = {'), kit = (id) => {
  const src = whole.slice(0, cut).replace("const D = 'GrandMaster'", `const D = '${id}'`).replace('const seed = `put(', "const seed = `put('mh_quick_clears_GOD', 3); put(");
  if (cut < 0 || !src.includes(`const D = '${id}'`) || !src.includes('mh_quick_clears_GOD')) throw new Error('expedition-autobreak-check.js の仮のセーブの形が変わった');
  const m = new Module(file); m.filename = file; m.paths = Module._nodeModulePaths(__dirname); m._compile(`${src}\nmodule.exports = { game, open, tap, wait, until, D };`, file); return m.exports;
};
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail && !ok ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const SIZES = [[390, 844], [320, 568], [844, 390]], shards = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('mh_owned_items')).hero_proof_shard || 0);
const size = async (p, [w, h]) => { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(450); };
// 見えているか: 画面の中にあって、上下の端がほかの物に隠れていない
const hidden = (p, qs) => p.evaluate((list) => list.flatMap((q) => { const all = [...document.querySelectorAll(q)]; return all.length ? all.filter((e) => { const r = e.getBoundingClientRect(); return r.bottom > innerHeight || r.right > innerWidth || [0.1, 0.9].some((y) => { const o = document.elementFromPoint(r.left + r.width / 2, r.top + r.height * y); return !o || !(e.contains(o) || o.contains(e)); }); }).map(() => q) : [`${q} が無い`]; }), qs);
const god = (few) => async (browser, K) => {
  const { page: p, fatal } = await K.game({}).boot(browser, false, undefined, K.D), name = few ? '周の数を減らした時' : '全部の時'; await K.open(p);
  if (few) { await p.fill('[data-expedition-count]', '20'); await p.evaluate(() => document.activeElement.blur()); await K.wait(p, '[data-expedition-break-all]'); }
  const want = few ? 20 : 200, row = await p.evaluate(() => [...document.querySelectorAll('.xpd .rw')].map((e) => e.textContent)); check(`GOD・${name}: 受け取る前に、証片の行が出る`, row.length === 5 && row[4] === `勇者の証片+${want}`, row.join());
  for (const s of SIZES) { await size(p, s); const h = await hidden(p, ['.xpd .rw', '.xpd [data-expedition-break]', '.xpd .dfr', '.xpd [data-expedition-same]', '.xpd [data-expedition-next]']); check(`GOD・${name} ${s.join('×')}: 5つの行・難易度・ボタンが隠れない`, !h.length, h.join()); }
  if (!few) {
    const a = await shards(p); await K.tap(p, '[data-expedition-same]'); await K.wait(p, '[data-expedition-return]'); await p.evaluate(() => document.querySelector('[data-expedition-return]').click()); await K.wait(p, '[data-expedition-return="end"]'); check('GOD: 出した数だけ、証片が増える', await shards(p) - a === 200, `${a} → ${await shards(p)}`);
    for (const s of SIZES) { await size(p, s); const r = await p.evaluate(() => { const b = document.querySelector('[data-expedition-return] button').getBoundingClientRect(), c = [...document.querySelectorAll('[data-expedition-return] .mh-panel')]; return { n: c.length, over: c.filter((e) => { const q = e.getBoundingClientRect(); return q.right > b.left && q.left < b.right && q.bottom > b.top && q.top < b.bottom; }).length, text: c.map((e) => e.textContent).join() }; }); check(`GOD ${s.join('×')}: 「おかえり!」の5つの札が、ボタンに隠れない・名前に「|」が出ない`, r.n === 5 && !r.over && !r.text.includes('|') && /勇者の証片\+200/.test(r.text), JSON.stringify(r)); }
    await p.evaluate(() => document.querySelector('[data-expedition-return] button').click()); await K.wait(p, '[data-expedition="record"]'); const g = await p.evaluate(() => [...document.querySelectorAll('.xpd .g4>div')].map((e) => `${e.getAttribute('aria-label')}${e.textContent}`)); check('GOD: 旅の記録にも出る', g.length === 5 && g[4] === '勇者の証片+200' && !g.join().includes('|'), g.join());
  }
  check(`GOD・${name}: エラーが出ない`, !fatal.length, fatal.join(' / ')); await p.close();
};
const plain = async (browser, K) => { const { page: p } = await K.game({}).boot(browser, false, undefined, K.D); await K.open(p); const row = await p.evaluate(() => [...document.querySelectorAll('.xpd .rw')].map((e) => e.textContent)); check('GOD でない時は、証片の行を出さない', row.length === 4 && !row.join().includes('証片'), row.join()); await p.close(); };
(async () => {
  const G = kit('GOD'), N = kit('GrandMaster'), server = await G.game({}).serve(), browser = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try { await Promise.all([god(false)(browser, G), god(true)(browser, G), plain(browser, N)]); } finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
