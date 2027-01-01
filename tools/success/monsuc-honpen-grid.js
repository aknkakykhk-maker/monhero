#!/usr/bin/env node
// 助手のお話の全部のカットを、台本の行ごとに並べて撮る(組み立て直さずに、いまの 56-monsuc-honpen-eps.jsx と 56-monsuc-honpen.jsx を読み込む。ほかの部品は前に組み立てた物を使う)
//   node tools/success/monsuc-honpen-grid.js --out <フォルダ> [--ids scn.kiki.ep1,scn.mua] [--sp Mocchi] [--bond 5] [--cell 345x560] [--cols 8] [--rows 2] [--at 2200] [--res 結果のカットも] [--keys q.narr1,good.kiki1] [--bare 吹き出しとボタンと名札を消す(お知らせの絵に使う)]
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), ROOT = path.resolve(__dirname, '..', '..'), { open } = require('./monsuc-perf-run'), babel = require(ROOT + '/tools/node_modules/@babel/core');
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i < 0 ? d : A[i + 1]; }, OUT = opt('--out', '/tmp/monsuc-honpen-grid'), [W, H] = opt('--cell', '345x560').split('x').map(Number), C = Number(opt('--cols', 8)), R = Number(opt('--rows', 2)), BOND = Number(opt('--bond', 5)); fs.mkdirSync(OUT, { recursive: true });
const sb = vm.createContext({}); sb.globalThis = sb; for (const f of fs.readdirSync(ROOT + '/monster-hero/data')) if (/^monhero-success-script/.test(f)) vm.runInContext(fs.readFileSync(`${ROOT}/monster-hero/data/${f}`, 'utf8'), sb); const E = sb.MONHERO_SUCCESS_SCRIPT_ENGINE;
const cells = (id) => { const aid = id.split('.')[1], c = { aid, name: 'ブリーダーちん', mon: 'もちまる', bond: BOND }, m = E.event(id, c), out = [], add = (part, L) => { L.forEach((_, i) => out.push({ id, aid, part, i, L })); if (A.includes('--res')) out.push({ id, aid, part, i: L.length, L }); }; add('q', m.lines); for (const k of ['a', 'b', 'good', 'bitter']) { const v = E.event(`${id}.${k}`, c), L = [...v.lines, ...v.after, ...m.after]; if (v.lines.length || (id.endsWith('.sp') && k === 'a')) add(k, L); } return out.filter((x) => !(x.part === 'q' && x.i === x.L.length)); };
(async () => {
  const read = (f) => fs.readFileSync(`${ROOT}/monster-hero/src/parts/${f}`, 'utf8'), src = [read('56-monsuc-honpen-eps.jsx'), read('56-monsuc-honpen.jsx').replace('useState(q && !calm ? -1 : 0)', 'useState(arguments[0].at0)')].join('\n');
  const code = babel.transformSync(`window.__ho = (() => {\n${src}\nreturn { H: MsxHonpen, T: MSX_HO }; })();`, { presets: [[ROOT + '/tools/node_modules/@babel/preset-react', { runtime: 'classic' }]], babelrc: false, configFile: false }).code;
  const t = await open({ dsf: 1, throttle: 1, w: C * (W + 4), h: R * (H + 4) }), { p } = t; await p.addScriptTag({ content: code }); if (A.includes('--bare')) await p.addStyleTag({ content: '#dg .ho-say,#dg button,#dg .v-scene>div:last-child{display:none!important}' });
  const ids = opt('--ids') ? opt('--ids').split(',') : null, keys = opt('--keys') ? opt('--keys').split(',') : null, all = (await p.evaluate(() => Object.keys(window.__ho.T))).filter((id) => !ids || ids.some((x) => id.startsWith(x))).flatMap(cells).filter((x) => !keys || keys.includes(`${x.part}.${x.i === x.L.length ? 'res' : x.L[x.i].id.split('.').pop().replace(/(\d)[b-d]$/, '$1')}`));
  for (let n = 0; n < all.length; n += C * R) {
    const part = JSON.parse(JSON.stringify(all.slice(n, n + C * R)));
    await p.evaluate(async ({ part, W, H, C, sp }) => {
      const old = document.getElementById('dg'); if (old) { old.__r.unmount(); old.remove(); }
      const el = document.createElement('div'); el.id = 'dg'; el.className = (document.querySelector('.msx.v3') || {}).className || 'msx'; el.style.cssText = `position:fixed;inset:0;z-index:2147483000;background:#222;display:grid;grid-template-columns:repeat(${C},${W}px);grid-auto-rows:${H}px;gap:4px;align-content:start;overflow:hidden;max-width:none;width:100vw;height:100vh`; document.body.appendChild(el); const h = React.createElement;
      const name = { mua: 'みゅあ', atsu: 'あつ', kiki: 'きき', sorashido: 'ソラシド', kyuko: 'きゅうこ', erubin: 'えるびん' };
      el.__r = ReactDOM.createRoot(el); el.__r.render(part.map((x, k) => h('div', { key: k, className: 'v-scene msx-evsc', style: { position: 'relative', width: W, height: H, overflow: 'hidden', minHeight: 0, flex: 'none', margin: 0 } }, h(window.__ho.H, { run: { nick: 'もちまる', colors: [], s: { species: sp, aid: x.aid, turn: 18, team: [] } }, scene: x.id, part: x.part, ep: 1, lines: x.L, at0: x.i, nameOf: () => name[x.aid], onEnd: () => {} }), h('div', { style: { position: 'absolute', left: 2, top: 2, zIndex: 99, font: '700 15px sans-serif', color: '#fff', background: '#000a' } }, `${x.id.slice(4)} ${x.part} ${x.i === x.L.length ? 'res' : x.L[x.i].id.split('.').pop()}`))));
      await new Promise((ok) => setTimeout(ok, 60)); await Promise.all([...el.querySelectorAll('img')].map((i) => (i.complete ? 0 : new Promise((ok) => { i.onload = i.onerror = ok; }))));
    }, { part, W, H, C, sp: opt('--sp', 'Mocchi') });
    await p.waitForTimeout(Number(opt('--at', 2200))); const bad = await p.evaluate(() => [...document.querySelectorAll('#dg img')].filter((i) => !i.naturalWidth).map((i) => i.src)); if (bad.length) console.log('読めない絵', bad);
    const f = `${OUT}/grid-${String(n / (C * R) + 1).padStart(2, '0')}.jpg`; await p.screenshot({ path: f, type: 'jpeg', quality: A.includes('--bare') ? 99 : 88, clip: { x: 0, y: 0, width: C * (W + 4), height: Math.ceil(part.length / C) * (H + 4) } }); console.log(f, part.length);
  }
  console.log('カット', all.length, 'エラー', t.errors); await t.close(); process.exit(t.errors.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
