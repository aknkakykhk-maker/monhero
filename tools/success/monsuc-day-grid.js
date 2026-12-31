#!/usr/bin/env node
// ふだんの出来事・助手の日々の場面を、選ぶ前と選んだ後で並べて撮る(組み立て直さずに、いまの 56-monsuc-daily.jsx と 56-monsuc-care.jsx を読み込む。ほかの部品は前に組み立てた物を使う)
//   node tools/success/monsuc-day-grid.js --out <フォルダ> [--ids ev.daily.nut,scn.mua.uq.photo] [--sp Mocchi] [--aid mua] [--cell 340x470] [--cols 8] [--rows 3] [--at 1500] [--pick 話の名前:選択,… この並びだけ] [--daily 前の版の 56-monsuc-daily.jsx]
'use strict';
const path = require('path'), fs = require('fs'), ROOT = path.resolve(__dirname, '..', '..'), { open } = require('./monsuc-perf-run'), babel = require(ROOT + '/tools/node_modules/@babel/core');
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i < 0 ? d : A[i + 1]; }, OUT = opt('--out', '/tmp/monsuc-day-grid'), [W, H] = opt('--cell', '340x470').split('x').map(Number), C = Number(opt('--cols', 8)), R = Number(opt('--rows', 3)); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const D = ROOT + '/monster-hero/data/', lines = []; for (const f of fs.readdirSync(D)) if (/^monhero-success-script-/.test(f)) for (const l of fs.readFileSync(D + f, 'utf8').split('\n')) { const m = /^\s*(\{"id":.*\}),?\s*$/.exec(l); if (m) try { lines.push(JSON.parse(m[1])); } catch (e) { /* 台本の行でない */ } }
  const src = ['56-monsuc-care.jsx', '56-monsuc-daily.jsx'].map((f) => fs.readFileSync(f.includes('daily') && opt('--daily') ? opt('--daily') : `${ROOT}/monster-hero/src/parts/${f}`, 'utf8')).join('\n');
  const code = babel.transformSync(`window.__day = (() => {\n${src}\nreturn { Stage: MsxDayStage, T: MSX_DAY }; })();`, { presets: [[ROOT + '/tools/node_modules/@babel/preset-react', { runtime: 'classic' }]], babelrc: false, configFile: false }).code;
  const t = await open({ dsf: 1, throttle: 1, w: C * (W + 4), h: R * (H + 4) }), { p } = t; await p.addScriptTag({ content: code });
  const all = await p.evaluate(() => Object.entries(window.__day.T).flatMap(([id, d]) => Object.keys(d).map((c) => [id, c]))), ids = opt('--ids') ? opt('--ids').split(',') : null, list = opt('--pick') ? opt('--pick').split(',').map((x) => x.split(':')) : all.filter(([id]) => !ids || ids.some((x) => id.startsWith(x))), aid0 = opt('--aid', 'mua');
  const text = (id, c, aid) => { const pre = c === 'q' ? `${id}.` : c === 'z' ? `${id}.res.` : `${id}.${c}.`, own = lines.filter((l) => l.id.startsWith(pre) && !l.bond && (l.who === 'narr' || l.who === aid) && (c !== 'q' || !l.id.slice(pre.length).includes('.')) && !/[b-d]$/.test(l.id)); return (own.length ? own : lines.filter((l) => l.id.startsWith(`${id}.res.`) && l.who === 'narr')).slice(0, 4).map((l) => (l.who === 'narr' ? l.t : `「${l.t}」`).replace(/\{mon\}/g, 'もちまる').replace(/\{name\}/g, 'ブリーダーさん').replace(/\{cheer\}/g, 'ゴーレム').replace(/\{cheer2\}/g, 'ピクシー').replace(/\{\w+\}/g, 'げんきのみ')); };
  for (let n = 0; n < list.length; n += C * R) {
    const part = list.slice(n, n + C * R).map(([id, c]) => { const m = /^scn\.(\w+)\.uq/.exec(id), aid = m ? m[1] : aid0; return { id, c, aid, t: text(id, c, aid) }; });
    await p.evaluate(async ({ part, W, H, C, sp }) => {
      const old = document.getElementById('dg'); if (old) { old.__r && old.__r.unmount && old.__r.unmount(); old.remove(); }
      const el = document.createElement('div'); el.id = 'dg'; el.className = 'msx'; el.style.cssText = `position:fixed;inset:0;z-index:2147483000;background:#222;display:grid;grid-template-columns:repeat(${C},${W}px);grid-auto-rows:${H}px;gap:4px;align-content:start;overflow:hidden;max-width:none;width:100vw;height:100vh`; document.body.appendChild(el);
      const E = React.createElement, team = [{ species: 'Golem', colors: [] }, { species: 'Pixie', colors: [] }, { species: 'Tiger', colors: [] }];
      const tree = part.map((x, i) => E('div', { key: i, className: 'v-scene msx-evsc', style: { position: 'relative', width: W, height: H, overflow: 'hidden', minHeight: 0, flex: 'none', margin: 0 } }, E(window.__day.Stage, { run: { s: { species: sp, aid: x.aid, turn: 18, team }, colors: [] }, id: x.id, c: x.c === 'q' ? null : x.c, view: { id: x.id, cheer: 0, cheer2: 1 }, ico: E('img', { src: 'images/success/items3d/fruit_life.webp' }) }), E('div', { className: 'v-talk' }, x.t.map((l, k) => E('div', { key: k }, l))), E('div', { style: { position: 'absolute', left: 2, top: 0, zIndex: 99, font: '700 17px sans-serif', color: '#fff', background: '#000a' } }, `${x.id.replace(/^(ev|scn)\./, '')} ${x.c}`)));
      const r = ReactDOM.createRoot ? ReactDOM.createRoot(el) : { render: (x) => ReactDOM.render(x, el) }; el.__r = r; r.render(tree); await new Promise((ok) => setTimeout(ok, 60)); await Promise.all([...el.querySelectorAll('img')].map((i) => (i.complete ? 0 : new Promise((ok) => { i.onload = i.onerror = ok; }))));
    }, { part, W, H, C, sp: opt('--sp', 'Mocchi') });
    await p.waitForTimeout(Number(opt('--at', 1500))); const bad = await p.evaluate(() => [...document.querySelectorAll('#dg img')].filter((i) => !i.naturalWidth).map((i) => i.src)); if (bad.length) console.log('読めない絵', bad);
    const f = `${OUT}/grid-${String(n / (C * R) + 1).padStart(2, '0')}.jpg`; await p.screenshot({ path: f, type: 'jpeg', quality: 88, clip: { x: 0, y: 0, width: C * (W + 4), height: Math.ceil(part.length / C) * (H + 4) } }); console.log(f, part.length);
  }
  console.log('エラー', t.errors); await t.close();
})().catch((e) => { console.error(e); process.exit(1); });
