#!/usr/bin/env node
// 休む・遊ぶ・通院の場面を、モンスターや助手ごとに1枚へ並べて撮る(組み立て直さずに、いまの 56-monsuc-care.jsx を読み込む。ほかの部品は前に組み立てた物を使う)
//   node tools/success/monsuc-care-grid.js --out <png> --kind rest|play|clinic [--rest poor|normal|great] [--at 1500] [--turn 18] [--sp all|Mocchi,Golem] [--aid mua,kiki] [--cell 260x258] [--cols 8] [--nocure]
'use strict';
const path = require('path'), fs = require('fs'); const ROOT = path.resolve(__dirname, '..', '..'); const { open } = require('./monsuc-perf-run'); const babel = require(ROOT + '/tools/node_modules/@babel/core');
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i < 0 ? d : A[i + 1]; };
const jobs = opt('--jobs') ? JSON.parse(fs.readFileSync(opt('--jobs'), 'utf8')) : [{ out: opt('--out', '/tmp/care.png'), kind: opt('--kind', 'rest'), rest: opt('--rest', 'normal'), at: opt('--at', '1500'), turn: opt('--turn', '18'), sp: opt('--sp', 'all'), aid: opt('--aid', 'mua'), cell: opt('--cell', '260x258'), cols: opt('--cols', '8'), nocure: A.includes('--nocure') }];
(async () => {
  const src = fs.readFileSync(ROOT + '/monster-hero/src/parts/56-monsuc-care.jsx', 'utf8');
  const code = babel.transformSync(`window.__care = (() => {\n${src}\nreturn MsxCareScene; })();`, { presets: [[ROOT + '/tools/node_modules/@babel/preset-react', { runtime: 'classic' }]], babelrc: false, configFile: false }).code;
  const t = await open({ dsf: 1, throttle: 1, w: 1700, h: 1100 }); const { p } = t; await p.addScriptTag({ content: code });
  for (const j of jobs) {
    const n = await p.evaluate(async (j) => {
      const old = document.getElementById('cg'); if (old) { old.__r && old.__r.unmount && old.__r.unmount(); old.remove(); }
      const sps = j.sp === 'all' ? Object.keys(ALL_PLAYER_MONSTERS) : j.sp.split(','), aids = j.aid.split(','), [w, h] = j.cell.split('x').map(Number), list = []; aids.forEach((a) => sps.forEach((sp) => list.push([a, sp])));
      const el = document.createElement('div'); el.id = 'cg'; el.className = 'msx'; el.style.cssText = `position:fixed;inset:0;z-index:2147483000;background:#222;display:grid;grid-template-columns:repeat(${j.cols},${w}px);grid-auto-rows:${h}px;gap:4px;align-content:start;overflow:hidden;max-width:none;width:100vw;height:100vh`; document.body.appendChild(el);
      const pre = [...new Set(list.map((x) => x[1]))].map((sp) => new Promise((ok) => { const i = new Image(); i.onload = i.onerror = ok; i.src = ALL_PLAYER_MONSTERS[sp].imgUrl; })); await Promise.all(pre);
      const E = React.createElement, o = { kind: j.kind, rest: j.rest, cured: j.nocure ? [] : ['sabori'] };
      const tree = list.map(([a, sp], i) => E('div', { key: i, className: 'v-scene', style: { position: 'relative', width: w, height: h, overflow: 'hidden', minHeight: 0, flex: 'none' } }, E(window.__care, { run: { s: { species: sp, aid: a, turn: Number(j.turn) }, colors: [] }, o }), E('div', { key: 'n', style: { position: 'absolute', left: 2, bottom: 0, zIndex: 99, font: '700 11px sans-serif', color: '#fff', background: '#000a' } }, `${sp}`)));
      const r = ReactDOM.createRoot ? ReactDOM.createRoot(el) : { render: (x) => ReactDOM.render(x, el) }; el.__r = r; r.render(tree); return list.length;
    }, j);
    let last = 0; for (const at of String(j.at).split(',').map(Number)) { await p.waitForTimeout(at - last); last = at; const [w, h] = j.cell.split('x').map(Number), rows = Math.ceil(n / j.cols); await p.screenshot({ path: j.out.replace(/(\.\w+)$/, String(j.at).includes(',') ? `-${at}$1` : '$1'), clip: { x: 0, y: 0, width: Math.min(1700, j.cols * (w + 4)), height: Math.min(1100, rows * (h + 4)) }, ...(/jpg$/.test(j.out) ? { type: 'jpeg', quality: 88 } : {}) }); }
  }
  console.log('errors', t.errors); await t.close();
})().catch((e) => { console.error(e); process.exit(1); });
