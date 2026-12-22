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
  body = body.replace(/\/紙\|札\|ページ\//g, '/紙|\\u672D|ページ/'); // 技名を見分ける字。画面の文ではない(fuda-word-check が画面の文と見分けられない)
  body = body.replace(/if \(window\.FX2\) window\.FX2\.actKit = /, 'RECIPE.$kit = '); need(!/window\./.test(body), '見本の置き場所(window.)に頼る行が残っています');
  // 属性の組み立て(見本の fx2.js の5つ)。1つずつ、始まりの行から終わりの行までを抜き出す。渡し方を体の技と同じにするのは 24-battle-fx-boost-player.jsx
  const lines = fs.readFileSync(path.join(DIR, 'fx2.js'), 'utf8').split('\n'), grab = (k) => { const i = lines.findIndex((l) => l.startsWith(`    ${k}(sc, A, E) {`)), j = lines.findIndex((l, n) => n >= i && /\}; \},\s*$/.test(l)); need(i > 0 && j >= i, `属性の組み立て ${k} が見つかりません`); return lines.slice(i, j + 1).join('\n'); }, one = (re, what) => { const l = lines.find((x) => re.test(x)); need(l, `${what} が見つかりません`); return l; };
  const F0 = grab('fire'), keepOf = (k, end) => { const i = F0.indexOf(` ${k}: `); need(i > 0, `fire の ${k}`); return F0.slice(i, F0.indexOf(end, i)); };
  const ELEMS = { water2: 'water', ice2: 'ice', light2: 'light', dark2: 'dark', fire2: 'flame' }, elem = {}, parts = {};
  for (const k in ELEMS) {
    let t = grab(k).replace('R0 = RECIPE.fire(sc, A, E)', () => `R0 = { shade: ${/shade: (.*)$/m.exec(F0)[1].replace(/,\s*$/, '')}, ${keepOf('se', '\n').trim()} ${keepOf('lit', '\n').trim()} push: 24 }`).replace(/window\.FX2\.PV|FX2\.PV/g, 'kit.PV');
    need(!/window\.|document\.|SHEET/.test(t), `${k} に本体で動かない行があります`); elem[k] = t;
    const P = new Set(); for (const m of t.matchAll(/'([a-z][bh]\d)'/g)) P.add(m[1]); for (const m of t.matchAll(/`((?:[a-z]s)|rk)\$\{/g)) for (let i = 0; i < 6; i++) if (fs.existsSync(path.join(DIR, `tex/${m[1]}${i}.webp`))) P.add(m[1] + i);
    const col = (w) => [...new Set([...t.matchAll(new RegExp(`${w}\\('(#[0-9a-f]{6})'\\)`, 'g'))].map((m) => m[1]))]; parts[ELEMS[k]] = { parts: [...P].sort(), dots: col('dot'), halos: col('halo') };
  }
  fs.writeFileSync(OUT.replace('-acts.jsx', '-elems.jsx'), `// 技の「動きの型」のうち、属性の絵が主役の組み立て(水・氷・光・闇・炎)。★手で直さない(24-battle-fx-boost-acts.jsx と同じ道具で、見本の fx2.js から取り込む)
//   台帳 r1222-007。返す物 = { 組み立ての名前: (技, その子の場所, 敵の場所) => 組み立て }。絵の組の名前は BATTLE_FX_BOOST_ELEM_SETS
const BATTLE_FX_BOOST_ELEM_SETS = Object.freeze(${JSON.stringify(ELEMS).replace(/"(\w+)":/g, ' $1: ').replace(/"/g, "'").replace('}', ' }')});
const battleFxBoostElems = (kit) => {
  const { X, spr, halo, dot, fr, env, noise, pic, glowPass } = kit, { cl, lerp, prog, out3, in3, back, rnd, TAU } = BFB, c = kit.c;
${one(/^ {2}const orbitRing = /, 'orbitRing').replace(/FX2\.PV/g, 'kit.PV')}
${one(/^ {2}const pop2 = /, 'pop2')}
  return {
${Object.values(elem).join('\n')}
  };
};
`);
  // 敵 → 味方(見本の foe.js)。割り当て表と、描くだけの入口 foeAct までを抜き出す。体を描く所だけを、画面の絵を動かす側(kit)へつなぐ
  const FS = fs.readFileSync(path.join(DIR, 'foe.js'), 'utf8'), part = (a, b, what) => { const i = FS.indexOf(a), j = FS.indexOf(b, i); need(i > 0 && j > i, `foe.js の ${what} が見つかりません`); return FS.slice(i, j); };
  let table = part('  const FOES = {', '  // 演出の長さ', '割り当て表'), foe = part('  // ===== ムー', '  FX2.planFoe = ', '組み立て');
  const fswap = (re, to, what) => { need(re.test(foe), `foe.js の ${what} が見つかりません`); foe = foe.replace(re, to); };
  fswap(/ {2}const draw9 = .*\n/, '  const draw9 = (im, x, y, h, r = 0, a = 1, sx = 1, sy = 1) => kit.foeBody(im, { x, y, s: h, r, sx, sy }, a); // 敵の体は画面の絵を CSS で動かす。残像だけ canvas\n', 'draw9');
  fswap(/ {2}const drawBody = .*\n/, '  const drawBody = (im, p, a) => kit.foeGhost(im, p, a);\n', 'drawBody'); fswap(/ {2}const lit = .*\n/, '  const lit = (im, col) => kit.litOf(im, col);\n', 'lit');
  foe = foe.replace(/FX2\.foeBody \|\| drawBody/g, 'kit.foeBody').replace(/FX2\.armCache \|\| \(FX2\.armCache = new Map\(\)\)/g, 'ARMS').replace(/^ {2}FX2\.(foeArms|foeDef|foeAct|foeByName) = /gm, '  const $1 = ').replace(/FX2\.(foeArms|foeDef|foeAct|foeByName)\(/g, '$1(');
  { const i = foe.indexOf('  // 本体へ取り込む形'); if (i > 0) foe = foe.slice(0, i); } // 見本の台とビークエへ渡す形(foeRecipe)は、モンバトでは使わない
  need(!/FX2\.|window\.|document\./.test(foe), `foe.js に本体で動かない行が残っています: ${(/.{30}(FX2\.|window\.|document\.).{40}/.exec(foe) || [])[0]}`);
  const foePics = new Set(['kh0', 'kh1', 'kb0', 'bh0', 'bh1', 'bb0', 'mh1', 'mb0', 'mb1', 'dh0', 'dh1', 'db0', 'fh0', 'fb1']);
  fs.writeFileSync(OUT.replace('-acts.jsx', '-foes.jsx'), `// 敵 → 味方の攻撃の組み立て。★手で直さない(24-battle-fx-boost-acts.jsx と同じ道具で、見本の foe.js から取り込む)
//   台帳 r1222-007。社長 2026-12-22「敵の攻撃も作り直す」「この見せ方で進める」。使う側は 24-battle-fx-boost-foe.jsx
// 敵の id → 技の種類 → [技名, 組み立て, 足す物]
const BATTLE_FX_BOOST_FOES = (() => {
\${table}  return Object.freeze(FOES);
})();
const battleFxBoostFoes = (kit, RECIPE) => {
  const { X, spr, halo, dot, noise, pic, env, cv } = kit, { cl, lerp, prog, out3, in3, back, rnd, TAU } = BFB, K9 = RECIPE.$kit, { body, put, smack, swoosh, quake, cut, spikes, dust, chips, keys, EZ } = K9, FOES = BATTLE_FX_BOOST_FOES, ARMS = new Map();
  let W = 390;

\${foe}  return { act: (sc, F, T) => { W = sc.W || 390; return foeAct(sc, F, T); }, arms: foeArms, big: BIG };
};
`.replace('\${table}', () => table).replace('\${foe}', () => foe));
  // 技の名前 → 型と、ふつう・必殺それぞれの組み立て。本体に無い組み立ては ? を付けて残す
  const { OF, useOf, recipeOf } = require(path.resolve(DIR, 'motions.js')), by = {}, made = new Set([...Object.keys(ELEMS), ...(body.match(/^ {4}[a-z]+(?=\(sc, A, E\))/gm) || []).map((x) => x.trim())]), pick = (n, u) => { const k = recipeOf(n, u); return made.has(k) ? k : `?${k}`; };
  for (const n in OF) { const k = `${OF[n]} ${pick(n, false)} ${pick(n, true)}`; (by[k] = by[k] || []).push(n + '~'.repeat(useOf(n, OF[n]))); }
  fs.writeFileSync(OUT, `// 技の「動きの型」。★手で直さない(見本から取り込む: node tools/battle/battle-fx-boost-acts-sync.js <見本のフォルダ>)
//   台帳 r1222-007。社長 2026-12-22「この強さで広げる」(見本 25-motion-acts-2.mp4)。型を足す・直すのは見本の側(バトル部 エンシュツくん)
//   kit = 絵を置く道具(24-battle-fx-boost-player.jsx)。返す物 = { 型の名前: (技, その子の場所, 敵の場所) => 組み立て }
const battleFxBoostActs = (kit) => {
  const { X, spr, halo, dot, fr, env, noise, pic, band, bolt, drawBolt, glowPass } = kit, { cl, lerp, prog, out3, in3, back, rnd, TAU } = BFB, RECIPE = {};
${body}  return RECIPE;
};
// 技の名前 → 型(型 ふつうの技の組み立て 必殺技の組み立て。? = 本体にはまだ無い)。名前の後ろの ~ は属性の絵(無し = 使わない・~ = 味付け・~~ = 使う)
const BATTLE_FX_BOOST_MOTIONS = Object.freeze(Object.fromEntries(Object.entries({
${Object.entries(by).map(([k, l]) => `  ${JSON.stringify(k)}: ${JSON.stringify(l.join('/'))},`).join('\n')}
}).flatMap(([k, s]) => { const [type, n, u] = k.split(' '); return s.split('/').map((x) => { const m = /^(.*?)(~*)$/.exec(x); return [m[1], Object.freeze({ type, n, u, use: m[2].length })]; }); })));
`);
  // 小物の絵(星・輪・歯・舌など)は、見本の描き方のまま1回だけ描いて絵にしておく
  const br = await loadPlaywright().chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), pg = await br.newPage(); await pg.setContent('<body></body>');
  await pg.addScriptTag({ path: path.join(DIR, 'fx.js') });
  await pg.evaluate(() => { const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, f = () => {}; window.FX2 = { RECIPE: {}, kit: { F: window.FBX, X: { gb1: cv(1, 1) }, cv, tint: () => cv(1, 1), spr: f, halo: f, dot: f, fr: f, env: f, noise: f, pic: f, band: f, bolt: f, drawBolt: f, glowPass: f } }; });
  await pg.addScriptTag({ content: src }); const before = await pg.evaluate(() => { window.FX2.prepActs(); return Object.keys(window.FX2.kit.X); }); need(await pg.evaluate(() => { if (!window.FX2.prepFoe) return false; window.FX2.prepFoe(); return true; }), 'prepFoe が見つかりません');
  const L = await pg.evaluate(() => { window.FX2.prepActs(); const o = {}, X = window.FX2.kit.X; for (const k in X) { if (/^gb/.test(k)) continue; if (X[k].toDataURL) o[k] = X[k].toDataURL(); else for (const j in X[k]) o[`${k}-${j}`] = X[k][j].toDataURL(); } return o; });
  await br.close(); fs.mkdirSync(ART, { recursive: true });
  const FL = {}; for (const k in L) if (!before.includes(k.split('-')[0])) { FL[k] = L[k]; delete L[k]; } // 敵だけが使う小物は別の1枚に
  for (const f of fs.readdirSync(ART)) if (f.startsWith('x-')) fs.unlinkSync(path.join(ART, f));
  // ♪ぽっけ♪の絵の部品のうち、組み立てが使う物(名前の決まり: pic(…, 'ks0') と pic(…, `is${…}`))。葉は、葉の絵の1枚
  const piv = JSON.parse(fs.readFileSync(path.join(DIR, 'tex/received.json'))), use = new Set(Object.keys(JSON.parse(fs.readFileSync(path.join(ART, 'pivots.json')))));
  for (const m of body.matchAll(/'([a-z][bhs]\d)'/g)) if (piv[m[1]]) use.add(m[1]); for (const m of body.matchAll(/`([a-z][bhs])\$\{/g)) for (const i of [0, 1, 2, 3]) if (piv[m[1] + i]) use.add(m[1] + i);
  for (const k of use) if (fs.existsSync(path.join(DIR, `tex/${k}.webp`))) fs.copyFileSync(path.join(DIR, `tex/${k}.webp`), path.join(ART, `${k}.webp`)); fs.writeFileSync(path.join(ART, 'pivots.json'), JSON.stringify(Object.fromEntries([...use].map((k) => [k, piv[k]]))));
  // 属性の絵の部品と、組ごとの一覧(battle-fx-boost-atlas.py が読む)
  const EL = ART.replace('acts-parts', 'elem-parts'); fs.mkdirSync(EL, { recursive: true }); for (const f of fs.readdirSync(EL)) fs.unlinkSync(path.join(EL, f));
  for (const n in parts) { for (const k of parts[n].parts) fs.copyFileSync(path.join(DIR, `tex/${k}.webp`), path.join(EL, `${k}.webp`)); parts[n].parts = Object.fromEntries(parts[n].parts.map((k) => [k, piv[k]])); }
  parts.foe = { parts: {}, dots: [], halos: [] }; for (const k of foePics) { fs.copyFileSync(path.join(DIR, `tex/${k}.webp`), path.join(EL, `${k}.webp`)); parts.foe.parts[k] = piv[k]; } for (const k in FL) fs.writeFileSync(path.join(EL, `x-${k}.png`), Buffer.from(FL[k].split(',')[1], 'base64')); parts.foe.own = Object.keys(FL);
  fs.writeFileSync(path.join(EL, 'sets.json'), JSON.stringify(parts, null, 1));
  if (/X\.leaf5/.test(body)) fs.copyFileSync(path.join(DIR, 'tex/leaf5.webp'), path.join(ART, 'x-leaf5.webp'));
  for (const k in L) fs.writeFileSync(path.join(ART, `x-${k}.png`), Buffer.from(L[k].split(',')[1], 'base64'));
  console.log(`属性 ${Object.keys(ELEMS).length} 個・型 ${(body.match(/^ {4}[a-z]+\(sc, A, E\)/gm) || []).length} 個・技の名前 ${Object.keys(OF).length} 種類・小物の絵 ${Object.keys(L).length} 枚`);
})().catch((e) => { console.error(e); process.exit(1); });
