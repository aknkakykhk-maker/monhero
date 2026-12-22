#!/usr/bin/env node
// 技の「動きの型」を、見本(枝 claude/battle-fx-boost-proto の tools/battle/fx-boost)から本体へ取り込む。見本が変わったら、もう一度回すだけ
//   node tools/battle/battle-fx-boost-acts-sync.js <見本の fx-boost を取り出したフォルダ(acts.js・motions.js・fx.js)>
//   出す物: monster-hero/src/parts/24-battle-fx-boost-acts.jsx(組み立て・技→型の表)と、小物の絵 tools/art-sources/battle-fx/acts-parts/x-*.png
//   このあと python3 tools/battle/battle-fx-boost-atlas.py acts で、絵を1枚にまとめる
'use strict';
const fs = require('fs'), path = require('path');
const { loadPlaywright } = require('./lib/tactics-battle-page');
const ROOT = path.resolve(__dirname, '../..'), DIR = process.argv[2], OUT = path.join(ROOT, 'monster-hero/src/parts/24-battle-fx-boost-acts.jsx'), ART = path.join(ROOT, 'tools/art-sources/battle-fx/acts-parts');
const need = (ok, why) => { if (!ok) { console.error('NG:', why); process.exit(1); } };
(async () => {
  need(DIR && fs.existsSync(path.join(DIR, 'acts.js')), '見本のフォルダを渡してください');
  const src = fs.readFileSync(path.join(DIR, 'acts.js'), 'utf8'), a = src.indexOf('  const EZ ='), b = src.indexOf('  // 絵の無い小物は');
  need(a > 0 && b > a, 'acts.js の形が変わっています');
  let body = src.slice(a, b);
  const swap = (re, to, what) => { need(re.test(body), `${what} が見つかりません`); body = body.replace(re, to); };
  swap(/ {2}const body = \(im, p, a = 1, mid = 0\) => \{.*\n/, '  const body = (im, p, a = 1, mid = 0) => kit.body(im, p, a, mid); // その子は画面の絵を CSS で動かす。残像だけ canvas\n', 'body');
  swap(/ {2}const shadow = \(x, y, w, a\) => \{.*\n/, '  const shadow = (x, y, w, a) => kit.shadow(x, y, w, a);\n', 'shadow');
  swap(/ {2}const white = new WeakMap\(\).*\n/, '', 'white'); // 白く光る姿は本体では使わない(その子は CSS で動く)
  body = body.replace(/window\.FX2\.PV/g, 'kit.PV');
  body = body.replace(/if \(window\.FX2\) window\.FX2\.actKit = /, 'RECIPE.$kit = '); need(!/window\./.test(body), '見本の置き場所(window.)に頼る行が残っています');
  // 技の名前 → 型と、ふつう・必殺それぞれの組み立て。属性の組み立て(fire2 など。見本の fx2.js にある)は本体にまだ無いので ? を付けて残す
  const { OF, useOf, recipeOf } = require(path.resolve(DIR, 'motions.js')), by = {}, made = new Set((body.match(/^ {4}[a-z]+(?=\(sc, A, E\))/gm) || []).map((x) => x.trim())), pick = (n, u) => { const k = recipeOf(n, u); return made.has(k) ? k : `?${k}`; };
  for (const n in OF) { const k = `${OF[n]} ${pick(n, false)} ${pick(n, true)}`; (by[k] = by[k] || []).push(n + '~'.repeat(useOf(n, OF[n]))); }
  fs.writeFileSync(OUT, `// 技の「動きの型」。★手で直さない(見本から取り込む: node tools/battle/battle-fx-boost-acts-sync.js <見本のフォルダ>)
//   台帳 r1222-007。社長 2026-12-22「この強さで広げる」(見本 25-motion-acts-2.mp4)。型を足す・直すのは見本の側(バトル部 エンシュツくん)
//   kit = 絵を置く道具(24-battle-fx-boost-player.jsx)。返す物 = { 型の名前: (技, その子の場所, 敵の場所) => 組み立て }
const battleFxBoostActs = (kit) => {
  const { X, spr, halo, dot, fr, env, noise, pic, band, bolt, drawBolt, glowPass } = kit, { cl, lerp, prog, out3, in3, back, rnd, TAU } = BFB, RECIPE = {};
${body}  return RECIPE;
};
// 技の名前 → 型(型 ふつうの技の組み立て 必殺技の組み立て。? = 属性の組み立てで、本体にはまだ無い)。名前の後ろの ~ は属性の絵(無し = 使わない・~ = 味付け・~~ = 使う)
const BATTLE_FX_BOOST_MOTIONS = Object.freeze(Object.fromEntries(Object.entries({
${Object.entries(by).map(([k, l]) => `  ${JSON.stringify(k)}: ${JSON.stringify(l.join('/'))},`).join('\n')}
}).flatMap(([k, s]) => { const [type, n, u] = k.split(' '); return s.split('/').map((x) => { const m = /^(.*?)(~*)$/.exec(x); return [m[1], Object.freeze({ type, n, u, use: m[2].length })]; }); })));
`);
  // 小物の絵(星・輪・歯・舌など)は、見本の描き方のまま1回だけ描いて絵にしておく
  const br = await loadPlaywright().chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), pg = await br.newPage(); await pg.setContent('<body></body>');
  await pg.addScriptTag({ path: path.join(DIR, 'fx.js') });
  await pg.evaluate(() => { const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, f = () => {}; window.FX2 = { RECIPE: {}, kit: { F: window.FBX, X: { gb1: cv(1, 1) }, cv, tint: () => cv(1, 1), spr: f, halo: f, dot: f, fr: f, env: f, noise: f, pic: f, band: f, bolt: f, drawBolt: f, glowPass: f } }; });
  await pg.addScriptTag({ content: src });
  const L = await pg.evaluate(() => { window.FX2.prepActs(); const o = {}, X = window.FX2.kit.X; for (const k in X) { if (/^gb/.test(k)) continue; if (X[k].toDataURL) o[k] = X[k].toDataURL(); else for (const j in X[k]) o[`${k}-${j}`] = X[k][j].toDataURL(); } return o; });
  await br.close(); fs.mkdirSync(ART, { recursive: true });
  for (const f of fs.readdirSync(ART)) if (f.startsWith('x-')) fs.unlinkSync(path.join(ART, f));
  // ♪ぽっけ♪の絵の部品のうち、組み立てが使う物(名前の決まり: pic(…, 'ks0') と pic(…, `is${…}`))。葉は、葉の絵の1枚
  const piv = JSON.parse(fs.readFileSync(path.join(DIR, 'tex/received.json'))), use = new Set(Object.keys(JSON.parse(fs.readFileSync(path.join(ART, 'pivots.json')))));
  for (const m of body.matchAll(/'([a-z][bhs]\d)'/g)) if (piv[m[1]]) use.add(m[1]); for (const m of body.matchAll(/`([a-z][bhs])\$\{/g)) for (const i of [0, 1, 2, 3]) if (piv[m[1] + i]) use.add(m[1] + i);
  for (const k of use) if (fs.existsSync(path.join(DIR, `tex/${k}.webp`))) fs.copyFileSync(path.join(DIR, `tex/${k}.webp`), path.join(ART, `${k}.webp`)); fs.writeFileSync(path.join(ART, 'pivots.json'), JSON.stringify(Object.fromEntries([...use].map((k) => [k, piv[k]]))));
  if (/X\.leaf5/.test(body)) fs.copyFileSync(path.join(DIR, 'tex/leaf5.webp'), path.join(ART, 'x-leaf5.webp'));
  for (const k in L) fs.writeFileSync(path.join(ART, `x-${k}.png`), Buffer.from(L[k].split(',')[1], 'base64'));
  console.log(`型 ${(body.match(/^ {4}[a-z]+\(sc, A, E\)/gm) || []).length} 個・技の名前 ${Object.keys(OF).length} 種類・小物の絵 ${Object.keys(L).length} 枚`);
})().catch((e) => { console.error(e); process.exit(1); });
