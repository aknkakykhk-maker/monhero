#!/usr/bin/env node
// 重さを比べる: 見本をその場の速さで動かし、画面の切り替わりの間(ms)を測る。CPU を 4 倍おそくして(力の弱いスマホのつもり)、同じ条件で「いま」と比べる
//   node tools/battle/fx-boost/measure.js   … 数字は目安(実機の Android ではない)。1場面3回の真ん中の値
'use strict';
const { openStage, setPort, ROOT } = require('./shoot'); const { serve, loadPlaywright } = require('../lib/tactics-battle-page'); const { plans, floriel } = require('./scenes');
(async () => { const P = 9600 + process.pid % 90; setPort(P); const sv = await serve(ROOT, P), br = await loadPlaywright().chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await openStage(br, 2, false), cdp = await pg.context().newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const run = (sc) => pg.evaluate(async (s) => { const o = await window.__stage.open(s), p = window.__stage.plan, d = []; let i = 0, js = []; await new Promise((r) => setTimeout(r, 250)); await new Promise((done) => { let t0 = null, last = 0; const f = (now) => { if (t0 == null) { t0 = now; last = now; } else d.push(now - last); last = now; const t = now - t0; const a = performance.now(); while (p.ev && i < p.ev.length && p.ev[i][0] <= t) p.ev[i++][1](); if (p.draw) p.draw(t - 300); js.push(performance.now() - a); if (t < o.len) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); }); const m = [...d].sort((a, b) => a - b); return { fps: 1000 * d.length / d.reduce((a, b) => a + b, 0), worst: m.at(-1), drop: d.filter((x) => x > 34).length / d.length * 100, js: Math.max(...js) }; }, sc);
  const med = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
  await run(plans[0].scenes[0]);
  if (process.argv[2] === 'floriel') { for (const j of floriel.filter((x) => /^f[ut]-(now|A|B)$/.test(x.id))) { const R = []; for (let k = 0; k < 3; k++) R.push(await run({ ...j.sc, res: 1.25 })); console.log(j.id, `${med(R.map((x) => x.fps)).toFixed(0)}fps 34ms超${med(R.map((x) => x.drop)).toFixed(0)}% 最長${med(R.map((x) => x.worst)).toFixed(0)}ms`); } await br.close(); sv.close(); return; }
  const pick = process.argv[2], res = Number(process.argv[3]) || undefined; // 例: measure.js 1 1.25 … 必殺技だけ・canvas の細かさ1.25倍
  for (const p of plans) { const L = []; for (const sc of p.scenes.filter((x, i) => pick == null || Number(pick) === i).map((x) => ({ ...x, res }))) { const R = []; for (let k = 0; k < 3; k++) R.push(await run(sc)); L.push(`${sc.skill}: ${med(R.map((x) => x.fps)).toFixed(0)}fps 34ms超${med(R.map((x) => x.drop)).toFixed(0)}% 最長${med(R.map((x) => x.worst)).toFixed(0)}ms JS最大${med(R.map((x) => x.js)).toFixed(0)}ms`); } console.log(p.title, '|', L.join(' | ')); }
  await br.close(); sv.close(); })();
